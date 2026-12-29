//! Marketers: apply, sign in, read the code and commission, and admin screens.

use crate::adapters::http::auth::{
    create_session, current_admin, current_user, optional_user, parse_client_mode, session_cookie,
};
use crate::adapters::http::{PageQuery, normalize_page};
use crate::application::marketers as marketer_use_cases;
use crate::application::records::{DefaultsDto, MarketerAdminDetail, MarketerAdminRow, MarketerMe};
use crate::domain::identity::ClientMode;
use crate::errors::AppError;
use crate::state::AppState;
use axum::extract::{ConnectInfo, Path, Query, State};
use axum::http::{HeaderMap, header};
use axum::response::IntoResponse;
use axum::routing::{get, post};
use axum::{Json, Router};
use serde::Deserialize;
use serde_json::{Value, json};
use std::net::SocketAddr;
use std::time::Duration;
use uuid::Uuid;

fn client_ip(addr: Option<ConnectInfo<SocketAddr>>) -> String {
    addr.map(|ConnectInfo(socket)| socket.ip().to_string())
        .unwrap_or_else(|| "unknown".to_string())
}

fn limit_auth(state: &AppState, ip: &str, bucket: &str) -> Result<(), AppError> {
    if state
        .limits
        .allow(&format!("{bucket}:{ip}"), 20, Duration::from_secs(15 * 60))
    {
        Ok(())
    } else {
        Err(AppError::too_many_requests("Too many attempts, try later"))
    }
}

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/apply", post(apply))
        .route("/login", post(login))
        .route("/code/:code", get(code_info))
        .route("/me", get(me))
}

pub fn admin_router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_marketers))
        .route("/defaults", get(get_defaults).put(save_defaults))
        .route("/:id/approve", post(approve))
        .route("/:id/reject", post(reject))
        .route("/:id/status", post(set_status))
        .route("/:id/commissions/pay", post(pay_commissions))
        .route("/:id", get(marketer_detail).put(update_marketer))
}

#[derive(Deserialize, Default)]
pub struct ApplyPayoutDetails {
    #[serde(default)]
    pub number: String,
}

#[derive(Deserialize)]
pub struct ApplyPayoutMethod {
    pub k: String,
    #[serde(default)]
    pub details: ApplyPayoutDetails,
}

#[derive(Deserialize)]
pub struct ApplyRequest {
    #[serde(default)]
    pub channels: Vec<String>,
    #[serde(default)]
    pub link: String,
    #[serde(default)]
    pub links: std::collections::HashMap<String, String>,
    #[serde(default)]
    pub note: String,
    #[serde(default)]
    pub methods: Vec<ApplyPayoutMethod>,
    #[serde(default)]
    pub fav: String,
    #[serde(default)]
    pub agree: bool,
}

#[derive(Deserialize)]
pub struct LoginRequest {
    pub email: String,
    pub password: String,
    /// Missing means remember, so a marketer session stays signed in.
    pub remember: Option<bool>,
    /// `cookie` (default) or `token`. Token mode is for a future desktop or mobile app.
    pub client_mode: Option<String>,
}

fn default_true() -> bool {
    true
}

#[derive(Deserialize)]
pub struct RatesRequest {
    pub code: String,
    pub customer_discount_pct: f64,
    pub commission_pct: f64,
    #[serde(default)]
    pub personal_discount_pct: f64,
    #[serde(default)]
    pub personal_discount_enabled: bool,
    #[serde(default = "default_true")]
    pub code_active: bool,
    #[serde(default)]
    pub code_starts_at: Option<String>,
    #[serde(default)]
    pub code_ends_at: Option<String>,
}

fn rates_input(body: &RatesRequest) -> marketer_use_cases::RatesInput<'_> {
    marketer_use_cases::RatesInput {
        code: &body.code,
        customer_discount_pct: body.customer_discount_pct,
        commission_pct: body.commission_pct,
        personal_discount_pct: body.personal_discount_pct,
        personal_discount_enabled: body.personal_discount_enabled,
        code_active: body.code_active,
        code_starts_at: body.code_starts_at.as_deref(),
        code_ends_at: body.code_ends_at.as_deref(),
    }
}

#[derive(Deserialize)]
pub struct StatusRequest {
    pub status: String,
}

#[derive(Deserialize)]
pub struct DefaultsInput {
    pub customer_discount_pct: f64,
    pub commission_pct: f64,
}

#[derive(Deserialize)]
pub struct PayRequest {
    pub orders: Vec<String>,
}

fn parse_id(raw: &str) -> Result<Uuid, AppError> {
    Uuid::parse_str(raw).map_err(|_| AppError::not_found("Marketer not found"))
}

async fn apply(
    State(state): State<AppState>,
    addr: Option<ConnectInfo<SocketAddr>>,
    headers: HeaderMap,
    Json(body): Json<ApplyRequest>,
) -> Result<impl IntoResponse, AppError> {
    limit_auth(&state, &client_ip(addr), "marketer-apply")?;
    let user = current_user(&state, &headers).await?;
    let methods: Vec<(String, String)> = body
        .methods
        .iter()
        .map(|item| (item.k.clone(), item.details.number.clone()))
        .collect();
    let links: Vec<(String, String)> = body.links.into_iter().collect();
    let me = marketer_use_cases::apply_marketer(
        &state,
        &user,
        marketer_use_cases::ApplyInput {
            channels: &body.channels,
            link: &body.link,
            links: &links,
            note: &body.note,
            methods: &methods,
            fav: &body.fav,
            agree: body.agree,
        },
    )
    .await?;
    Ok(Json(me))
}

async fn login(
    State(state): State<AppState>,
    addr: Option<ConnectInfo<SocketAddr>>,
    Json(body): Json<LoginRequest>,
) -> Result<impl IntoResponse, AppError> {
    limit_auth(&state, &client_ip(addr), "marketer-login")?;
    let (id, me) = marketer_use_cases::login_marketer(&state, &body.email, &body.password).await?;
    let remember = body.remember.unwrap_or(true);
    let mode = parse_client_mode(body.client_mode.as_deref())?;
    let token = create_session(&state, id, remember).await?;
    if mode == ClientMode::Token {
        let mut body = serde_json::to_value(&me)?;
        body["token"] = serde_json::Value::String(token);
        Ok(Json(body).into_response())
    } else {
        Ok((
            [(header::SET_COOKIE, session_cookie(&state, &token, remember))],
            Json(serde_json::to_value(&me)?),
        )
            .into_response())
    }
}

async fn me(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<MarketerMe>, AppError> {
    let user = current_user(&state, &headers).await?;
    if user.role != "marketer" {
        return Err(AppError::Forbidden("Marketer account required".into()));
    }
    Ok(Json(marketer_use_cases::load_me(&state, user.id).await?))
}

async fn code_info(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(code): Path<String>,
) -> Result<Json<crate::application::records::CodeInfo>, AppError> {
    let user = optional_user(&state, &headers).await?;
    let info = marketer_use_cases::code_info(&state, &code, user.as_ref()).await?;
    Ok(Json(info))
}

async fn list_marketers(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(page): Query<PageQuery>,
) -> Result<Json<Vec<MarketerAdminRow>>, AppError> {
    current_admin(&state, &headers).await?;
    let (limit, offset) = normalize_page(page.limit, page.offset);
    Ok(Json(
        marketer_use_cases::list_marketers(&state, limit, offset).await?,
    ))
}

async fn marketer_detail(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<MarketerAdminDetail>, AppError> {
    current_admin(&state, &headers).await?;
    let id = parse_id(&id)?;
    let detail = marketer_use_cases::marketer_detail(&state, id).await?;
    Ok(Json(detail))
}

async fn get_defaults(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<DefaultsDto>, AppError> {
    current_admin(&state, &headers).await?;
    Ok(Json(marketer_use_cases::get_defaults(&state).await?))
}

async fn save_defaults(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<DefaultsInput>,
) -> Result<Json<DefaultsDto>, AppError> {
    current_admin(&state, &headers).await?;
    Ok(Json(
        marketer_use_cases::save_defaults(&state, body.customer_discount_pct, body.commission_pct)
            .await?,
    ))
}

async fn approve(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<RatesRequest>,
) -> Result<Json<Value>, AppError> {
    current_admin(&state, &headers).await?;
    let id = parse_id(&id)?;
    marketer_use_cases::approve(&state, id, rates_input(&body)).await?;
    Ok(Json(json!({ "success": true })))
}

async fn reject(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<Value>, AppError> {
    current_admin(&state, &headers).await?;
    let id = parse_id(&id)?;
    marketer_use_cases::reject(&state, id).await?;
    Ok(Json(json!({ "success": true })))
}

async fn set_status(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<StatusRequest>,
) -> Result<Json<Value>, AppError> {
    current_admin(&state, &headers).await?;
    let id = parse_id(&id)?;
    marketer_use_cases::set_status(&state, id, &body.status).await?;
    Ok(Json(json!({ "success": true })))
}

async fn update_marketer(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<RatesRequest>,
) -> Result<Json<Value>, AppError> {
    current_admin(&state, &headers).await?;
    let id = parse_id(&id)?;
    marketer_use_cases::update_marketer(&state, id, rates_input(&body)).await?;
    Ok(Json(json!({ "success": true })))
}

async fn pay_commissions(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<PayRequest>,
) -> Result<Json<Value>, AppError> {
    current_admin(&state, &headers).await?;
    let id = parse_id(&id)?;
    let updated = marketer_use_cases::pay_commissions(&state, id, &body.orders).await?;
    Ok(Json(json!({ "success": true, "updated": updated })))
}
