use crate::domain::digits_only;
use crate::infrastructure::db::notifications;
use crate::infrastructure::db::DbPool;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::{FromRow, Postgres, Transaction};
use uuid::Uuid;

#[derive(FromRow, Serialize, Deserialize)]
pub struct PhoneTier {
    pub phone: String,
    pub tier: String,
}

const APPLICATION_COLUMNS: &str = "id, phone, full_name, store_name, business_type, city, expected_quantity, whatsapp, note, status, rejection_reason, created_at, updated_at";

#[derive(FromRow)]
pub struct MerchantApplicationRow {
    pub id: Uuid,
    pub phone: String,
    pub full_name: String,
    pub store_name: String,
    pub business_type: String,
    pub city: String,
    pub expected_quantity: String,
    pub whatsapp: String,
    pub note: String,
    pub status: String,
    pub rejection_reason: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MerchantApplicationDto {
    pub id: String,
    pub phone: String,
    pub full_name: String,
    pub store_name: String,
    pub business_type: String,
    pub city: String,
    pub expected_quantity: String,
    pub whatsapp: String,
    pub note: String,
    pub status: String,
    pub rejection_reason: String,
    pub created_at: String,
    pub updated_at: String,
    pub price_tier: String,
}

impl MerchantApplicationRow {
    pub fn into_dto(self, price_tier: String) -> MerchantApplicationDto {
        MerchantApplicationDto {
            id: self.id.to_string(),
            phone: self.phone,
            full_name: self.full_name,
            store_name: self.store_name,
            business_type: self.business_type,
            city: self.city,
            expected_quantity: self.expected_quantity,
            whatsapp: self.whatsapp,
            note: self.note,
            status: self.status,
            rejection_reason: self.rejection_reason,
            created_at: self.created_at.to_rfc3339(),
            updated_at: self.updated_at.to_rfc3339(),
            price_tier,
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MerchantApplicationState {
    pub application: Option<MerchantApplicationDto>,
    pub price_tier: String,
}

#[derive(FromRow)]
pub struct CustomerRow {
    pub id: Uuid,
    pub email: String,
    pub full_name: String,
    pub phone: String,
    pub role: String,
    pub price_tier: String,
    pub is_active: bool,
    pub created_at: DateTime<Utc>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CustomerDto {
    pub id: String,
    pub email: String,
    pub full_name: String,
    pub phone: String,
    pub role: String,
    pub price_tier: String,
    pub is_active: bool,
    pub created_at: String,
}

impl From<CustomerRow> for CustomerDto {
    fn from(row: CustomerRow) -> Self {
        Self {
            id: row.id.to_string(),
            email: row.email,
            full_name: row.full_name,
            phone: row.phone,
            role: row.role,
            price_tier: row.price_tier,
            is_active: row.is_active,
            created_at: row.created_at.to_rfc3339(),
        }
    }
}

/// Input for a storefront merchant application.
pub struct NewApplication<'a> {
    pub phone: &'a str,
    pub full_name: &'a str,
    pub store_name: &'a str,
    pub business_type: &'a str,
    pub city: &'a str,
    pub expected_quantity: &'a str,
    pub whatsapp: &'a str,
    pub note: &'a str,
}

pub async fn list_tiers(pool: &DbPool) -> Result<Vec<PhoneTier>, sqlx::Error> {
    sqlx::query_as::<_, PhoneTier>("SELECT phone, tier FROM customer_tiers ORDER BY phone")
        .fetch_all(pool)
        .await
}

/// Set the customer type for one phone number, and keep accounts and
/// pending merchant applications in step.
pub async fn set_phone_tier(pool: &DbPool, phone: &str, tier: &str) -> Result<PhoneTier, sqlx::Error> {
    let mut tx = pool.begin().await?;
    sqlx::query(
        "INSERT INTO customer_tiers (phone, tier, updated_at) VALUES ($1, $2, now())
         ON CONFLICT (phone) DO UPDATE SET tier = EXCLUDED.tier, updated_at = now()",
    )
    .bind(phone)
    .bind(tier)
    .execute(&mut *tx)
    .await?;
    sqlx::query(
        "UPDATE users SET price_tier = $1
         WHERE role = 'customer'
           AND regexp_replace(phone, '[^0-9]', '', 'g') = regexp_replace($2, '[^0-9]', '', 'g')",
    )
    .bind(tier)
    .bind(phone)
    .execute(&mut *tx)
    .await?;
    approve_pending_application(&mut tx, phone, tier).await?;
    sync_customer_tier(&mut tx, phone, tier).await?;
    tx.commit().await?;
    Ok(PhoneTier {
        phone: phone.to_string(),
        tier: tier.to_string(),
    })
}

/// A merchant application becomes approved when the admin raises the customer
/// type to half-wholesale or wholesale.
async fn approve_pending_application(
    tx: &mut Transaction<'_, Postgres>,
    phone: &str,
    tier: &str,
) -> Result<(), sqlx::Error> {
    if tier != "half" && tier != "wholesale" {
        return Ok(());
    }
    sqlx::query(
        "UPDATE merchant_applications
         SET status = 'approved', rejection_reason = '', updated_at = now()
         WHERE phone = $1 AND status = 'pending'",
    )
    .bind(digits_only(phone))
    .execute(&mut **tx)
    .await?;
    Ok(())
}

/// After approval the phone must also exist in the customers table, even
/// when the customer never placed an order.
async fn sync_customer_tier(
    tx: &mut Transaction<'_, Postgres>,
    phone: &str,
    tier: &str,
) -> Result<(), sqlx::Error> {
    if tier != "half" && tier != "wholesale" {
        return Ok(());
    }
    let digits = digits_only(phone);
    if digits.is_empty() {
        return Ok(());
    }
    let application: Option<(String, String)> = sqlx::query_as(
        "SELECT full_name, store_name FROM merchant_applications
         WHERE phone = $1 AND status = 'approved' LIMIT 1",
    )
    .bind(&digits)
    .fetch_optional(&mut **tx)
    .await?;
    let Some((full_name, store_name)) = application else {
        return Ok(());
    };
    let updated = sqlx::query(
        "UPDATE users SET price_tier = $2
         WHERE role = 'customer'
           AND regexp_replace(phone, '[^0-9]', '', 'g') = $1",
    )
    .bind(&digits)
    .bind(tier)
    .execute(&mut **tx)
    .await?
    .rows_affected();
    if updated > 0 {
        return Ok(());
    }
    // Refuse a phone that already belongs to another role, so approval cannot
    // take over an admin or marketer account.
    let other_role: Option<Uuid> = sqlx::query_scalar(
        "SELECT id FROM users
         WHERE role <> 'customer'
           AND regexp_replace(phone, '[^0-9]', '', 'g') = $1
         LIMIT 1",
    )
    .bind(&digits)
    .fetch_optional(&mut **tx)
    .await?;
    if other_role.is_some() {
        return Err(sqlx::Error::Protocol(
            "This phone already belongs to another account type".to_string(),
        ));
    }
    let name = if full_name.trim().is_empty() {
        store_name.trim()
    } else {
        full_name.trim()
    };
    let email = format!("{digits}@merchant.fikra.local");
    sqlx::query(
        "INSERT INTO users (id, email, password_hash, full_name, phone, role, price_tier)
         VALUES (md5($1)::uuid, $2, '!no-login', $3, $1, 'customer', $4)
         ON CONFLICT (email) DO UPDATE SET
           price_tier = EXCLUDED.price_tier, phone = EXCLUDED.phone,
           full_name = CASE WHEN users.full_name = '' THEN EXCLUDED.full_name ELSE users.full_name END",
    )
    .bind(&digits)
    .bind(&email)
    .bind(name)
    .bind(tier)
    .execute(&mut **tx)
    .await?;
    Ok(())
}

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

pub async fn fetch_application(pool: &DbPool, id: Uuid) -> Result<Option<MerchantApplicationRow>, sqlx::Error> {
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

/// Customer type for one phone number. An unknown phone gets retail.
pub async fn tier_for_phone(pool: &DbPool, phone: &str) -> Result<String, sqlx::Error> {
    let phone = phone.trim();
    if phone.is_empty() {
        return Ok("retail".to_string());
    }
    // Spaces, dashes and the plus sign do not change the number, so compare the digits only.
    const SAME_PHONE: &str = "regexp_replace(phone, '[^0-9]', '', 'g') = regexp_replace($1, '[^0-9]', '', 'g')";
    let row: Option<(String,)> = sqlx::query_as(&format!(
        "SELECT tier FROM customer_tiers WHERE {SAME_PHONE} ORDER BY updated_at DESC LIMIT 1"
    ))
    .bind(phone)
    .fetch_optional(pool)
    .await?;
    let tier = match row {
        Some((tier,)) => Some(tier),
        None => {
            sqlx::query_as::<_, (String,)>(&format!(
                "SELECT price_tier FROM users
                 WHERE {SAME_PHONE} AND role = 'customer' AND is_active = TRUE
                 ORDER BY created_at DESC LIMIT 1"
            ))
            .bind(phone)
            .fetch_optional(pool)
            .await?
            .map(|(tier,)| tier)
        }
    };
    Ok(tier.unwrap_or_else(|| "retail".to_string()))
}

pub async fn list_customers(pool: &DbPool) -> Result<Vec<CustomerDto>, sqlx::Error> {
    let rows = sqlx::query_as::<_, CustomerRow>(
        "SELECT id, email, full_name, phone, role, price_tier, is_active, created_at
         FROM users WHERE role = 'customer' ORDER BY created_at DESC",
    )
    .fetch_all(pool)
    .await?;
    Ok(rows.into_iter().map(CustomerDto::from).collect())
}

/// Set the tier of one user account and its phone.
pub async fn set_user_tier(
    pool: &DbPool,
    id: Uuid,
    tier: &str,
) -> Result<Option<CustomerDto>, sqlx::Error> {
    let mut tx = pool.begin().await?;
    sqlx::query("UPDATE users SET price_tier = $1 WHERE id = $2")
        .bind(tier)
        .bind(id)
        .execute(&mut *tx)
        .await?;
    let row = sqlx::query_as::<_, CustomerRow>(
        "SELECT id, email, full_name, phone, role, price_tier, is_active, created_at
         FROM users WHERE id = $1 LIMIT 1",
    )
    .bind(id)
    .fetch_optional(&mut *tx)
    .await?;
    let Some(row) = row else {
        return Ok(None);
    };
    sqlx::query(
        "INSERT INTO customer_tiers (phone, tier, updated_at) VALUES ($1, $2, now())
         ON CONFLICT (phone) DO UPDATE SET tier = EXCLUDED.tier, updated_at = now()",
    )
    .bind(&row.phone)
    .bind(tier)
    .execute(&mut *tx)
    .await?;
    approve_pending_application(&mut tx, &row.phone, tier).await?;
    sync_customer_tier(&mut tx, &row.phone, tier).await?;
    tx.commit().await?;
    Ok(Some(CustomerDto::from(row)))
}

pub async fn update_profile(
    pool: &DbPool,
    id: Uuid,
    full_name: Option<&str>,
    phone: Option<&str>,
) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE users SET full_name = COALESCE($1, full_name), phone = COALESCE($2, phone) WHERE id = $3")
        .bind(full_name)
        .bind(phone)
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}
