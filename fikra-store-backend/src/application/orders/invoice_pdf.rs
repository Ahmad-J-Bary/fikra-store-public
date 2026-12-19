//! Store the customer invoice PDF so the share link opens the file itself.

use crate::domain::digits_only;
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::identity::UserRow;
use crate::infrastructure::db::orders::OrderDto;
use crate::state::AppState;
use base64::Engine as _;
use uuid::Uuid;

use super::message::owner_stored_invoice_message;
use super::whatsapp::owner_number;

const MAX_PDF_BYTES: usize = 8 * 1024 * 1024;

fn valid_token(token: &str) -> bool {
    token.len() >= 32 && token.chars().all(|ch| ch.is_ascii_alphanumeric())
}

fn decode_pdf(encoded: &str) -> Result<Vec<u8>, AppError> {
    let encoded = encoded.trim();
    let encoded = encoded
        .rsplit_once(',')
        .map(|(_, data)| data)
        .unwrap_or(encoded);
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(encoded)
        .map_err(|_| AppError::validation_error("Invoice PDF is not valid base64"))?;
    if bytes.len() > MAX_PDF_BYTES {
        return Err(AppError::validation_error("Invoice PDF is too large"));
    }
    if !bytes.starts_with(b"%PDF") {
        return Err(AppError::validation_error("Invoice file must be a PDF"));
    }
    Ok(bytes)
}

/// Save the invoice PDF for an order the signed-in customer owns.
pub async fn store_invoice_pdf(
    state: &AppState,
    user: &UserRow,
    no: &str,
    pdf_base64: &str,
) -> Result<OrderDto, AppError> {
    let pool = state.db()?;
    let mut order = db::orders::load_order(pool, no)
        .await?
        .ok_or_else(|| AppError::not_found("Order not found"))?;
    let owns_order = order
        .customer_id
        .as_deref()
        .is_some_and(|id| id == user.id.to_string())
        || digits_only(&order.customer_phone) == digits_only(&user.phone);
    if user.role != "admin" && !owns_order {
        return Err(AppError::not_found("Order not found"));
    }

    let bytes = decode_pdf(pdf_base64)?;
    let token = match order.invoice_pdf_token.as_deref() {
        Some(token) if valid_token(token) => token.to_string(),
        _ => {
            let token = format!("{}{}", Uuid::new_v4().simple(), Uuid::new_v4().simple());
            db::orders::set_invoice_pdf_token(pool, no, &token).await?;
            token
        }
    };

    let dir = state.storage.media_dir().join("invoices");
    tokio::fs::create_dir_all(&dir)
        .await
        .map_err(|err| AppError::Internal(format!("Could not create invoice folder: {err}")))?;
    let path = dir.join(format!("{token}.pdf"));
    tokio::fs::write(&path, bytes)
        .await
        .map_err(|err| AppError::Internal(format!("Could not store invoice PDF: {err}")))?;
    db::orders::mark_invoice_pdf_ready(pool, no).await?;

    order.invoice_pdf_token = Some(token.clone());
    order.invoice_pdf_ready = true;

    // The share link opens the stored file, so the owner notice waits until that file exists.
    let invoice_url = format!(
        "{}/media/invoices/{}.pdf",
        state.config.public_store_url.trim_end_matches('/'),
        token
    );
    let text = owner_stored_invoice_message(&order, &invoice_url);
    if state.whatsapp.is_configured()
        && let Ok(Some(to)) = owner_number(state, pool).await
    {
        let sender = state.whatsapp.clone();
        let notify_no = no.to_string();
        tokio::spawn(async move {
            match sender.send_text(&to, &text).await {
                Ok(()) => tracing::info!("WhatsApp order message sent for {notify_no}"),
                Err(err) => tracing::warn!("WhatsApp order message failed for {notify_no}: {err}"),
            }
        });
    }

    Ok(order)
}
