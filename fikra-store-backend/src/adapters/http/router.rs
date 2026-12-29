use crate::adapters::http::auth::{admin_cookie_token, bearer_token, cookie_token};
use crate::adapters::http::{
    catalog, cities, customers, home, identity, marketers, media, notifications, orders, rate,
    settings,
};
use crate::errors::AppError;
use crate::state::AppState;
use axum::Router;
use axum::extract::{Request, State};
use axum::http::{HeaderValue, Method, StatusCode, header};
use axum::middleware::{self, Next};
use axum::response::{IntoResponse, Response};
use axum::routing::get;
use tower_http::services::ServeDir;
use tower_http::set_header::SetResponseHeaderLayer;

async fn health(State(state): State<AppState>) -> (StatusCode, &'static str) {
    match state.store.ping().await {
        Ok(()) => (StatusCode::OK, "OK"),
        Err(_) => (StatusCode::SERVICE_UNAVAILABLE, "DB unavailable"),
    }
}

fn origin_allowed(state: &AppState, candidate: &str) -> bool {
    let normalized = candidate.trim().trim_end_matches('/');
    if normalized.is_empty() {
        return false;
    }
    if state
        .config
        .public_store_url
        .trim_end_matches('/')
        .eq_ignore_ascii_case(normalized)
    {
        return true;
    }
    state.config.cors_origins.iter().any(|origin| {
        origin
            .trim()
            .trim_end_matches('/')
            .eq_ignore_ascii_case(normalized)
    })
}

fn referer_origin(value: &str) -> Option<String> {
    let (scheme, rest) = value.split_once("://")?;
    let authority = rest.split(['/', '?', '#']).next()?;
    if authority.is_empty() {
        return None;
    }
    Some(format!("{scheme}://{authority}"))
}

/// Rejects cross-site mutating requests authenticated by cookie.
/// Bearer token requests and requests with neither Origin nor Referer are allowed.
async fn origin_check(State(state): State<AppState>, req: Request, next: Next) -> Response {
    let is_mutating = matches!(
        *req.method(),
        Method::POST | Method::PUT | Method::PATCH | Method::DELETE
    );
    if is_mutating {
        let headers = req.headers();
        let uses_cookie = (cookie_token(headers).is_some()
            || admin_cookie_token(headers).is_some())
            && bearer_token(headers).is_none();
        if uses_cookie {
            if let Some(origin) = headers.get(header::ORIGIN).and_then(|v| v.to_str().ok()) {
                if !origin_allowed(&state, origin) {
                    return AppError::Forbidden("Origin not allowed".into()).into_response();
                }
            } else if let Some(referer) = headers.get(header::REFERER).and_then(|v| v.to_str().ok())
                && referer_origin(referer).is_some_and(|origin| !origin_allowed(&state, &origin))
            {
                return AppError::Forbidden("Origin not allowed".into()).into_response();
            }
        }
    }
    next.run(req).await
}

pub fn router(state: AppState) -> Router {
    let media_dir = state.config.media_dir.clone();

    let api = Router::new()
        .route("/health", get(health))
        .nest("/v1/auth", identity::router())
        .nest("/v1/products", catalog::router())
        .nest("/v1/settings", settings::router())
        .nest("/v1/home", home::router())
        .nest("/v1/rate", rate::router())
        .nest("/v1/cities", cities::router())
        .nest("/v1/admin/rate", rate::admin_router())
        .nest("/v1/admin/cities", cities::admin_router())
        .nest("/v1/orders", orders::router())
        .nest("/v1/invoices", orders::invoice_router())
        .nest("/v1/customers", customers::router())
        .nest("/v1/marketers", marketers::router())
        .nest("/v1/admin", identity::admin_router())
        .nest("/v1/admin/orders", orders::admin_router())
        .nest("/v1/admin/customers", customers::admin_router())
        .nest("/v1/admin/marketers", marketers::admin_router())
        .nest("/v1/admin/categories", catalog::admin_router())
        .nest("/v1/admin/media", media::router())
        .nest("/v1/admin/settings", settings::admin_router())
        .nest("/v1/admin/home", home::admin_router())
        .nest("/v1/admin/banners", home::admin_banners_router())
        .nest("/v1/admin/notifications", notifications::router())
        .layer(middleware::from_fn_with_state(state.clone(), origin_check));

    // Uploaded files are served from disk. Names are random, so they can be cached for good.
    let media = Router::new()
        .nest_service("/", ServeDir::new(&media_dir))
        .layer(SetResponseHeaderLayer::overriding(
            header::CACHE_CONTROL,
            HeaderValue::from_static("public, max-age=31536000, immutable"),
        ));

    Router::new()
        .route("/health", get(health))
        .nest("/api", api)
        .nest("/media", media)
        .layer(SetResponseHeaderLayer::overriding(
            header::X_CONTENT_TYPE_OPTIONS,
            HeaderValue::from_static("nosniff"),
        ))
        .layer(SetResponseHeaderLayer::overriding(
            header::X_FRAME_OPTIONS,
            HeaderValue::from_static("DENY"),
        ))
        .layer(SetResponseHeaderLayer::overriding(
            header::REFERRER_POLICY,
            HeaderValue::from_static("strict-origin-when-cross-origin"),
        ))
        .with_state(state)
}
