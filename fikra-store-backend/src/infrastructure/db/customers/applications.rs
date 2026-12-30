//! Merchant applications submitted from the storefront.

use super::rows::{APPLICATION_COLUMNS, MerchantApplicationRow, NewApplication};
use crate::infrastructure::db::DbPool;
use crate::infrastructure::db::notifications;
use uuid::Uuid;

pub async fn find_application_by_phone(
    pool: &DbPool,
    phone: &str,
) -> Result<Option<MerchantApplicationRow>, sqlx::Error> {
    sqlx::query_as::<_, MerchantApplicationRow>(&format!(
        "SELECT {APPLICATION_COLUMNS} FROM merchant_applications WHERE phone = $1 LIMIT 1"
    ))
    .bind(phone)
    .fetch_optional(pool)
    .await
}

/// Save a pending application and tell the admin. Returns the saved row id.
pub async fn upsert_application(
    pool: &DbPool,
    body: &NewApplication<'_>,
) -> Result<Uuid, sqlx::Error> {
    let existing: Option<Uuid> =
        sqlx::query_scalar("SELECT id FROM merchant_applications WHERE phone = $1")
            .bind(body.phone)
            .fetch_optional(pool)
            .await?;
    let id = existing.unwrap_or_else(Uuid::new_v4);
    let mut tx = pool.begin().await?;
    sqlx::query(
        "INSERT INTO merchant_applications
            (id, phone, full_name, store_name, business_type, city, expected_quantity, whatsapp, note, status, rejection_reason, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'pending','',now(),now())
         ON CONFLICT (phone) DO UPDATE SET
            full_name = EXCLUDED.full_name, store_name = EXCLUDED.store_name,
            business_type = EXCLUDED.business_type, city = EXCLUDED.city,
            expected_quantity = EXCLUDED.expected_quantity, whatsapp = EXCLUDED.whatsapp,
            note = EXCLUDED.note, status = 'pending', rejection_reason = '', updated_at = now()",
    )
    .bind(id)
    .bind(body.phone)
    .bind(body.full_name)
    .bind(body.store_name)
    .bind(body.business_type)
    .bind(body.city)
    .bind(body.expected_quantity)
    .bind(body.whatsapp)
    .bind(body.note)
    .execute(&mut *tx)
    .await?;
    let who = if body.full_name.is_empty() {
        body.phone
    } else {
        body.full_name
    };
    let summary = format!("{who} — {}", body.store_name);
    notifications::push(
        &mut tx,
        "merchant",
        "طلب انضمام كتاجر",
        "Merchant application",
        &summary,
        &summary,
        "",
    )
    .await?;
    tx.commit().await?;
    Ok(id)
}

pub async fn fetch_application(
    pool: &DbPool,
    id: Uuid,
) -> Result<Option<MerchantApplicationRow>, sqlx::Error> {
    sqlx::query_as::<_, MerchantApplicationRow>(&format!(
        "SELECT {APPLICATION_COLUMNS} FROM merchant_applications WHERE id = $1"
    ))
    .bind(id)
    .fetch_optional(pool)
    .await
}

pub async fn list_applications(pool: &DbPool) -> Result<Vec<MerchantApplicationRow>, sqlx::Error> {
    sqlx::query_as::<_, MerchantApplicationRow>(&format!(
        "SELECT {APPLICATION_COLUMNS} FROM merchant_applications
         ORDER BY (status = 'pending') DESC, updated_at DESC"
    ))
    .fetch_all(pool)
    .await
}

/// Merchant-tier customers edit the store name on an approved or pending row.
pub async fn update_application_store_name(
    pool: &DbPool,
    phone: &str,
    full_name: &str,
    store_name: &str,
) -> Result<(), sqlx::Error> {
    use crate::domain::digits_only;
    let digits = digits_only(phone);
    let updated = sqlx::query(
        "UPDATE merchant_applications
         SET store_name = $2, updated_at = now()
         WHERE phone = $1 AND status IN ('approved', 'pending')",
    )
    .bind(&digits)
    .bind(store_name)
    .execute(pool)
    .await?
    .rows_affected();
    if updated > 0 {
        return Ok(());
    }
    let id = Uuid::new_v4();
    sqlx::query(
        "INSERT INTO merchant_applications
            (id, phone, full_name, store_name, business_type, city, expected_quantity, whatsapp, note, status, rejection_reason, created_at, updated_at)
         VALUES ($1,$2,$3,$4,'','','','','','approved','',now(),now())",
    )
    .bind(id)
    .bind(&digits)
    .bind(full_name)
    .bind(store_name)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn reject_application(
    pool: &DbPool,
    id: Uuid,
    reason: &str,
) -> Result<Option<MerchantApplicationRow>, sqlx::Error> {
    let affected = sqlx::query(
        "UPDATE merchant_applications
         SET status = 'rejected', rejection_reason = $1, updated_at = now()
         WHERE id = $2",
    )
    .bind(reason.trim())
    .bind(id)
    .execute(pool)
    .await?
    .rows_affected();
    if affected == 0 {
        return Ok(None);
    }
    fetch_application(pool, id).await
}
