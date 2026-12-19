//! WhatsApp delivery of the order notice and its PDF.

use crate::domain::digits_only;
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::identity::UserRow;
use crate::state::AppState;
use base64::Engine as _;

use super::types::{WhatsAppPdfRequest, WhatsAppPdfResult};

/// The owner number: the environment wins, then the store WhatsApp number from the settings.
pub(crate) async fn owner_number(
    state: &AppState,
    pool: &db::DbPool,
) -> Result<Option<String>, AppError> {
    let from_env = crate::domain::settings::normalize_phone(&state.config.whatsapp.owner_number);
    if from_env.len() >= 8 {
        return Ok(Some(from_env));
    }
    let saved = db::settings::saved_whatsapp(pool).await?;
    Ok(saved
        .map(|raw| crate::domain::settings::normalize_phone(&raw))
        .filter(|number| number.len() >= 8))
}

/// Send the order PDF to the store owner on WhatsApp.
pub async fn send_order_pdf(
    state: &AppState,
    user: &UserRow,
    no: &str,
    body: WhatsAppPdfRequest,
) -> Result<WhatsAppPdfResult, AppError> {
    let pool = state.db()?;
    let order = db::orders::load_order(pool, no)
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
    let customer_name = order.customer_name;
    let customer_phone = order.customer_phone;
    let total_usd = order.total_usd;

    let encoded = body.pdf_base64.trim();
    // Accept a full data URL as well as the bare base64 text.
    let encoded = encoded
        .split_once(',')
        .map(|(_, data)| data)
        .unwrap_or(encoded);
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(encoded)
        .map_err(|_| AppError::validation_error("The PDF file is not valid"))?;
    if bytes.len() < 5 || &bytes[..4] != b"%PDF" {
        return Err(AppError::validation_error("The uploaded file is not a PDF"));
    }
    if bytes.len() > 12 * 1024 * 1024 {
        return Err(AppError::validation_error("The PDF file is too large"));
    }
    if !state.whatsapp.is_configured() {
        return Ok(WhatsAppPdfResult {
            sent: false,
            configured: false,
            error: None,
        });
    }
    let to = owner_number(state, pool)
        .await?
        .ok_or_else(|| AppError::validation_error("No store WhatsApp number is set"))?;

    let clean_name = body
        .file_name
        .as_deref()
        .map(str::trim)
        .filter(|name| !name.is_empty())
        .map(|name| name.replace(['/', '\\'], "_"))
        .map(|name| {
            if name.to_ascii_lowercase().ends_with(".pdf") {
                name
            } else {
                format!("{name}.pdf")
            }
        })
        .unwrap_or_else(|| format!("order-{no}.pdf"));
    let fallback_caption =
        format!("فاتورة الطلب {no}\n{customer_name} — {customer_phone}\nالإجمالي: ${total_usd:.2}");
    // The confirmation message travels as the caption of the attached PDF.
    let caption = body
        .message
        .as_deref()
        .map(str::trim)
        .filter(|text| !text.is_empty())
        .map(|text| text.chars().take(1000).collect::<String>())
        .unwrap_or(fallback_caption);

    match state
        .whatsapp
        .send_document(&to, bytes, &clean_name, &caption)
        .await
    {
        Ok(()) => Ok(WhatsAppPdfResult {
            sent: true,
            configured: true,
            error: None,
        }),
        Err(err) => {
            tracing::warn!("WhatsApp order PDF failed for {no}: {err}");
            Ok(WhatsAppPdfResult {
                sent: false,
                configured: true,
                error: Some(err),
            })
        }
    }
}
