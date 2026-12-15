use crate::auth::{current_admin, current_user, UserRow};
use crate::errors::AppError;
use crate::state::AppState;
use axum::extract::{Path, Query, State};
use axum::http::HeaderMap;
use axum::routing::{get, post};
use axum::{Json, Router};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::{FromRow, Postgres, Transaction};
use uuid::Uuid;

#[derive(Deserialize)]
pub struct UpdateProfileRequest {
    pub full_name: Option<String>,
    pub phone: Option<String>,
}

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/profile", get(profile))
        .route("/profile", post(update_profile))
        .route("/tier", get(tier_by_phone))
        .route(
            "/merchant-application",
            get(my_merchant_application).post(apply_merchant),
        )
}

/// Admin screens that list customers and set their wholesale price tier.
pub fn admin_router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_customers))
        .route("/:id/tier", post(set_tier))
        .route("/tiers", get(list_tiers))
        .route("/tiers", post(set_phone_tier))
        .route("/applications", get(list_applications))
        .route("/applications/:id/reject", post(reject_application))
}

#[derive(FromRow, Serialize, Deserialize)]
pub struct PhoneTier {
    pub phone: String,
    pub tier: String,
}

const APPLICATION_COLUMNS: &str = "id, phone, full_name, store_name, business_type, city, expected_quantity, whatsapp, note, status, rejection_reason, created_at, updated_at";

#[derive(FromRow)]
struct MerchantApplicationRow {
    id: Uuid,
    phone: String,
    full_name: String,
    store_name: String,
    business_type: String,
    city: String,
    expected_quantity: String,
    whatsapp: String,
    note: String,
    status: String,
    rejection_reason: String,
    created_at: DateTime<Utc>,
    updated_at: DateTime<Utc>,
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
    fn into_dto(self, price_tier: String) -> MerchantApplicationDto {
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

#[derive(Deserialize)]
pub struct MerchantApplicationRequest {
    pub phone: String,
    #[serde(default)]
    pub full_name: String,
    pub store_name: String,
    pub business_type: String,
    pub city: String,
    pub expected_quantity: String,
    #[serde(default)]
    pub whatsapp: String,
    #[serde(default)]
    pub note: String,
}

#[derive(Deserialize, Default)]
pub struct RejectApplicationRequest {
    #[serde(default)]
    pub reason: String,
}

fn digits_only(raw: &str) -> String {
    raw.chars().filter(|c| c.is_ascii_digit()).collect()
}

/// Every phone the admin gave a type. The customer screens show these.
async fn list_tiers(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<PhoneTier>>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let rows = sqlx::query_as::<_, PhoneTier>("SELECT phone, tier FROM customer_tiers ORDER BY phone")
        .fetch_all(pool)
        .await?;
    Ok(Json(rows))
}

/// Set the customer type for one phone number. Orders carry no account, so the
/// phone is the key the storefront reads after the customer signs in.
async fn set_phone_tier(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<PhoneTier>,
) -> Result<Json<PhoneTier>, AppError> {
    current_admin(&state, &headers).await?;
    const ALLOWED: [&str; 3] = ["retail", "half", "wholesale"];
    if !ALLOWED.contains(&body.tier.as_str()) {
        return Err(AppError::validation_error("Unknown price tier"));
    }
    let phone = body.phone.trim();
    if phone.is_empty() {
        return Err(AppError::validation_error("Phone is required"));
    }
    let pool = state.db()?;
    let mut tx = pool.begin().await?;
    sqlx::query(
        "INSERT INTO customer_tiers (phone, tier, updated_at) VALUES ($1, $2, now())
         ON CONFLICT (phone) DO UPDATE SET tier = EXCLUDED.tier, updated_at = now()",
    )
    .bind(phone)
    .bind(&body.tier)
    .execute(&mut *tx)
    .await?;
    // Keep a registered account in step with the phone number.
    sqlx::query(
        "UPDATE users SET price_tier = $1
         WHERE role = 'customer'
           AND regexp_replace(phone, '[^0-9]', '', 'g') = regexp_replace($2, '[^0-9]', '', 'g')",
    )
    .bind(&body.tier)
    .bind(phone)
    .execute(&mut *tx)
    .await?;
    approve_pending_application(&mut tx, phone, &body.tier).await?;
    sync_customer_tier(&mut tx, phone, &body.tier).await?;
    tx.commit().await?;
    Ok(Json(PhoneTier { phone: phone.to_string(), tier: body.tier }))
}

/// A merchant application becomes approved when the admin raises the customer
/// type to half-wholesale or wholesale.
async fn approve_pending_application(
    tx: &mut Transaction<'_, Postgres>,
    phone: &str,
    tier: &str,
) -> Result<(), AppError> {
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
/// when the customer never placed an order. Create the phone-keyed record
/// from the approved application, or move an existing customer to the new
/// tier. The storefront sign-in is local (OTP), so this record has no
/// usable password login.
async fn sync_customer_tier(
    tx: &mut Transaction<'_, Postgres>,
    phone: &str,
    tier: &str,
) -> Result<(), AppError> {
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
    // No customer record yet. Refuse a phone that already belongs to another
    // role, so approval cannot take over an admin or marketer account.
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
        return Err(AppError::validation_error(
            "This phone already belongs to another account type",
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

/// The signed-in customer's own application and current customer type.
async fn my_merchant_application(
    State(state): State<AppState>,
    Query(query): Query<PhoneQuery>,
) -> Result<Json<MerchantApplicationState>, AppError> {
    let phone = digits_only(&query.phone);
    let price_tier = tier_for_phone(&state, &query.phone).await?;
    if phone.is_empty() {
        return Ok(Json(MerchantApplicationState {
            application: None,
            price_tier,
        }));
    }
    let pool = state.db()?;
    let row = sqlx::query_as::<_, MerchantApplicationRow>(&format!(
        "SELECT {APPLICATION_COLUMNS} FROM merchant_applications WHERE phone = $1 LIMIT 1"
    ))
    .bind(&phone)
    .fetch_optional(pool)
    .await?;
    Ok(Json(MerchantApplicationState {
        application: row.map(|row| row.into_dto(price_tier.clone())),
        price_tier,
    }))
}

/// Save a pending application from the storefront, and tell the admin.
async fn apply_merchant(
    State(state): State<AppState>,
    Json(body): Json<MerchantApplicationRequest>,
) -> Result<Json<MerchantApplicationState>, AppError> {
    let phone = digits_only(&body.phone);
    if !(8..=15).contains(&phone.len()) {
        return Err(AppError::validation_error("Phone number is not valid"));
    }
    let store_name = body.store_name.trim();
    if store_name.is_empty() {
        return Err(AppError::validation_error("Store name is required"));
    }
    let business_type = body.business_type.trim();
    if business_type.is_empty() {
        return Err(AppError::validation_error("Business type is required"));
    }
    let city = body.city.trim();
    if city.is_empty() {
        return Err(AppError::validation_error("City is required"));
    }
    let expected_quantity = body.expected_quantity.trim();
    if expected_quantity.is_empty() {
        return Err(AppError::validation_error(
            "Expected quantity is required",
        ));
    }
    let full_name = body.full_name.trim();
    let whatsapp = body.whatsapp.trim();
    let note = body.note.trim();

    let pool = state.db()?;
    let existing: Option<Uuid> =
        sqlx::query_scalar("SELECT id FROM merchant_applications WHERE phone = $1")
            .bind(&phone)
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
    .bind(&phone)
    .bind(full_name)
    .bind(store_name)
    .bind(business_type)
    .bind(city)
    .bind(expected_quantity)
    .bind(whatsapp)
    .bind(note)
    .execute(&mut *tx)
    .await?;

    let who = if full_name.is_empty() {
        phone.as_str()
    } else {
        full_name
    };
    let summary = format!("{who} — {store_name}");
    crate::v1_notifications::push(
        &mut *tx,
        "merchant",
        "طلب انضمام كتاجر",
        "Merchant application",
        &summary,
        &summary,
        "",
    )
    .await?;
    tx.commit().await?;

    let row = fetch_application(&state, id).await?;
    let price_tier = tier_for_phone(&state, &phone).await?;
    Ok(Json(MerchantApplicationState {
        application: Some(row.into_dto(price_tier.clone())),
        price_tier,
    }))
}

async fn fetch_application(
    state: &AppState,
    id: Uuid,
) -> Result<MerchantApplicationRow, AppError> {
    let pool = state.db()?;
    sqlx::query_as::<_, MerchantApplicationRow>(&format!(
        "SELECT {APPLICATION_COLUMNS} FROM merchant_applications WHERE id = $1"
    ))
    .bind(id)
    .fetch_optional(pool)
    .await?
    .ok_or_else(|| AppError::not_found("Application not found"))
}

async fn list_applications(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<MerchantApplicationDto>>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let rows = sqlx::query_as::<_, MerchantApplicationRow>(&format!(
        "SELECT {APPLICATION_COLUMNS} FROM merchant_applications
         ORDER BY (status = 'pending') DESC, updated_at DESC"
    ))
    .fetch_all(pool)
    .await?;
    let mut out = Vec::with_capacity(rows.len());
    for row in rows {
        let price_tier = tier_for_phone(&state, &row.phone).await?;
        out.push(row.into_dto(price_tier));
    }
    Ok(Json(out))
}

async fn reject_application(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<RejectApplicationRequest>,
) -> Result<Json<MerchantApplicationDto>, AppError> {
    current_admin(&state, &headers).await?;
    let id = Uuid::parse_str(&id).map_err(|_| AppError::not_found("Application not found"))?;
    let pool = state.db()?;
    let result = sqlx::query(
        "UPDATE merchant_applications
         SET status = 'rejected', rejection_reason = $1, updated_at = now()
         WHERE id = $2",
    )
    .bind(body.reason.trim())
    .bind(id)
    .execute(pool)
    .await?;
    if result.rows_affected() == 0 {
        return Err(AppError::not_found("Application not found"));
    }
    let row = fetch_application(&state, id).await?;
    let price_tier = tier_for_phone(&state, &row.phone).await?;
    Ok(Json(row.into_dto(price_tier)))
}

#[derive(FromRow)]
struct CustomerRow {
    id: Uuid,
    email: String,
    full_name: String,
    phone: String,
    role: String,
    price_tier: String,
    is_active: bool,
    created_at: DateTime<Utc>,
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

#[derive(Deserialize)]
pub struct TierRequest {
    pub tier: String,
}

#[derive(Deserialize)]
pub struct PhoneQuery {
    pub phone: String,
}

#[derive(Serialize)]
pub struct TierResponse {
    pub tier: String,
}

/// The price tier the admin gave this phone number. Guests get retail.
/// The storefront needs it to show the right products after the customer signs in.
async fn tier_by_phone(
    State(state): State<AppState>,
    Query(query): Query<PhoneQuery>,
) -> Result<Json<TierResponse>, AppError> {
    Ok(Json(TierResponse { tier: tier_for_phone(&state, &query.phone).await? }))
}

/// Customer type for one phone number. An unknown phone gets retail.
pub async fn tier_for_phone(state: &AppState, phone: &str) -> Result<String, AppError> {
    let pool = state.db()?;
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

async fn list_customers(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<CustomerDto>>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let rows = sqlx::query_as::<_, CustomerRow>(
        "SELECT id, email, full_name, phone, role, price_tier, is_active, created_at
         FROM users WHERE role = 'customer' ORDER BY created_at DESC",
    )
    .fetch_all(pool)
    .await?;
    Ok(Json(rows.into_iter().map(CustomerDto::from).collect()))
}

async fn set_tier(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<TierRequest>,
) -> Result<Json<CustomerDto>, AppError> {
    current_admin(&state, &headers).await?;
    const ALLOWED: [&str; 3] = ["retail", "half", "wholesale"];
    if !ALLOWED.contains(&body.tier.as_str()) {
        return Err(AppError::validation_error("Unknown price tier"));
    }
    let id = Uuid::parse_str(&id).map_err(|_| AppError::not_found("Customer not found"))?;
    let pool = state.db()?;
    let mut tx = pool.begin().await?;
    sqlx::query("UPDATE users SET price_tier = $1 WHERE id = $2")
        .bind(&body.tier)
        .bind(id)
        .execute(&mut *tx)
        .await?;
    let row = sqlx::query_as::<_, CustomerRow>(
        "SELECT id, email, full_name, phone, role, price_tier, is_active, created_at
         FROM users WHERE id = $1 LIMIT 1",
    )
    .bind(id)
    .fetch_optional(&mut *tx)
    .await?
    .ok_or_else(|| AppError::not_found("Customer not found"))?;
    sqlx::query(
        "INSERT INTO customer_tiers (phone, tier, updated_at) VALUES ($1, $2, now())
         ON CONFLICT (phone) DO UPDATE SET tier = EXCLUDED.tier, updated_at = now()",
    )
    .bind(&row.phone)
    .bind(&body.tier)
    .execute(&mut *tx)
    .await?;
    approve_pending_application(&mut tx, &row.phone, &body.tier).await?;
    sync_customer_tier(&mut tx, &row.phone, &body.tier).await?;
    tx.commit().await?;
    Ok(Json(CustomerDto::from(row)))
}

async fn profile(State(state): State<AppState>, headers: HeaderMap) -> Result<Json<UserRow>, AppError> {
    Ok(Json(current_user(&state, &headers).await?))
}

async fn update_profile(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<UpdateProfileRequest>,
) -> Result<Json<UserRow>, AppError> {
    let user = current_user(&state, &headers).await?;
    let pool = state.db()?;
    sqlx::query("UPDATE users SET full_name = COALESCE($1, full_name), phone = COALESCE($2, phone) WHERE id = $3")
        .bind(body.full_name)
        .bind(body.phone)
        .bind(user.id)
        .execute(pool)
        .await?;
    Ok(Json(current_user(&state, &headers).await?))
}
