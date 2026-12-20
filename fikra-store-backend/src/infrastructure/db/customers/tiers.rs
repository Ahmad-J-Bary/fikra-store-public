//! Price tiers for a phone number and for a customer account.

use super::rows::{CustomerDto, CustomerRow, PhoneTier};
use crate::domain::digits_only;
use crate::infrastructure::db::DbPool;
use sqlx::{Postgres, Transaction};
use uuid::Uuid;

pub async fn list_tiers(pool: &DbPool) -> Result<Vec<PhoneTier>, sqlx::Error> {
    sqlx::query_as::<_, PhoneTier>("SELECT phone, tier FROM customer_tiers ORDER BY phone")
        .fetch_all(pool)
        .await
}

/// Set the customer type for one phone number, and keep accounts and
/// pending merchant applications in step.
pub async fn set_phone_tier(
    pool: &DbPool,
    phone: &str,
    tier: &str,
) -> Result<PhoneTier, sqlx::Error> {
    let mut tx = pool.begin().await?;
    let digits = upsert_phone_tier(&mut tx, phone, tier).await?;
    sqlx::query(
        "UPDATE users SET price_tier = $1
         WHERE role = 'customer'
           AND regexp_replace(phone, '[^0-9]', '', 'g') = $2",
    )
    .bind(tier)
    .bind(&digits)
    .execute(&mut *tx)
    .await?;
    approve_pending_application(&mut tx, &digits, tier).await?;
    sync_customer_tier(&mut tx, &digits, tier).await?;
    tx.commit().await?;
    Ok(PhoneTier {
        phone: digits,
        tier: tier.to_string(),
    })
}

/// Copy the phone's saved tier onto this customer. Used after register and login
/// so an account created after approval sees the approved tier immediately.
pub async fn apply_phone_tier(pool: &DbPool, user_id: Uuid) -> Result<(), sqlx::Error> {
    let row: Option<(String, String, String)> =
        sqlx::query_as("SELECT role, phone, price_tier FROM users WHERE id = $1")
            .bind(user_id)
            .fetch_optional(pool)
            .await?;
    let Some((role, phone, current)) = row else {
        return Ok(());
    };
    if role != "customer" {
        return Ok(());
    }
    let digits = digits_only(&phone);
    if digits.is_empty() {
        return Ok(());
    }
    let tier: Option<(String,)> = sqlx::query_as(
        "SELECT tier FROM customer_tiers
         WHERE regexp_replace(phone, '[^0-9]', '', 'g') = $1
         ORDER BY updated_at DESC
         LIMIT 1",
    )
    .bind(&digits)
    .fetch_optional(pool)
    .await?;
    let Some((tier,)) = tier else {
        return Ok(());
    };
    if tier != current {
        sqlx::query("UPDATE users SET price_tier = $1 WHERE id = $2 AND role = 'customer'")
            .bind(&tier)
            .bind(user_id)
            .execute(pool)
            .await?;
    }
    Ok(())
}

/// Keep one customer_tiers row per digit form and store the phone as digits.
async fn upsert_phone_tier(
    tx: &mut Transaction<'_, Postgres>,
    phone: &str,
    tier: &str,
) -> Result<String, sqlx::Error> {
    let digits = digits_only(phone);
    if digits.is_empty() {
        return Err(sqlx::Error::Protocol("Phone is required".to_string()));
    }
    sqlx::query(
        "DELETE FROM customer_tiers a
         USING customer_tiers b
         WHERE regexp_replace(a.phone, '[^0-9]', '', 'g') = $1
           AND regexp_replace(b.phone, '[^0-9]', '', 'g') = $1
           AND a.ctid <> b.ctid
           AND (
             a.updated_at < b.updated_at
             OR (a.updated_at = b.updated_at AND a.ctid < b.ctid)
           )",
    )
    .bind(&digits)
    .execute(&mut **tx)
    .await?;
    let updated = sqlx::query(
        "UPDATE customer_tiers
         SET phone = $1, tier = $2, updated_at = now()
         WHERE regexp_replace(phone, '[^0-9]', '', 'g') = $1",
    )
    .bind(&digits)
    .bind(tier)
    .execute(&mut **tx)
    .await?
    .rows_affected();
    if updated == 0 {
        sqlx::query(
            "INSERT INTO customer_tiers (phone, tier, updated_at) VALUES ($1, $2, now())
             ON CONFLICT (phone) DO UPDATE SET tier = EXCLUDED.tier, updated_at = now()",
        )
        .bind(&digits)
        .bind(tier)
        .execute(&mut **tx)
        .await?;
    }
    Ok(digits)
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

/// Customer type for one phone number. An unknown phone gets retail.
pub async fn tier_for_phone(pool: &DbPool, phone: &str) -> Result<String, sqlx::Error> {
    let phone = phone.trim();
    if phone.is_empty() {
        return Ok("retail".to_string());
    }
    // Spaces, dashes and the plus sign do not change the number, so compare the digits only.
    const SAME_PHONE: &str =
        "regexp_replace(phone, '[^0-9]', '', 'g') = regexp_replace($1, '[^0-9]', '', 'g')";
    let row: Option<(String,)> = sqlx::query_as(&format!(
        "SELECT tier FROM customer_tiers WHERE {SAME_PHONE} ORDER BY updated_at DESC LIMIT 1"
    ))
    .bind(phone)
    .fetch_optional(pool)
    .await?;
    let tier = match row {
        Some((tier,)) => Some(tier),
        None => sqlx::query_as::<_, (String,)>(&format!(
            "SELECT price_tier FROM users
                 WHERE {SAME_PHONE} AND role = 'customer' AND is_active = TRUE
                 ORDER BY created_at DESC LIMIT 1"
        ))
        .bind(phone)
        .fetch_optional(pool)
        .await?
        .map(|(tier,)| tier),
    };
    Ok(tier.unwrap_or_else(|| "retail".to_string()))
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
    let digits = upsert_phone_tier(&mut tx, &row.phone, tier).await?;
    approve_pending_application(&mut tx, &digits, tier).await?;
    sync_customer_tier(&mut tx, &digits, tier).await?;
    tx.commit().await?;
    Ok(Some(CustomerDto::from(row)))
}
