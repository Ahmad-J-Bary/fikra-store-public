use crate::adapters::http::{
    catalog, customers, home, identity, marketers, media, notifications, orders, rate, settings,
};
use crate::state::AppState;
use axum::Router;
use axum::http::{HeaderValue, header};
use axum::routing::get;
use tower_http::services::ServeDir;
use tower_http::set_header::SetResponseHeaderLayer;

pub fn router(state: AppState) -> Router {
    let media_dir = state.config.media_dir.clone();

    let api = Router::new()
        .route("/health", get(|| async { "OK" }))
        .nest("/v1/auth", identity::router())
        .nest("/v1/products", catalog::router())
        .nest("/v1/settings", settings::router())
        .nest("/v1/home", home::router())
        .nest("/v1/rate", rate::router())
        .nest("/v1/admin/rate", rate::admin_router())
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
        .nest("/v1/admin/activity", notifications::activity_router());

    // Uploaded files are served from disk. Names are random, so they can be cached for good.
    let media = Router::new()
        .nest_service("/", ServeDir::new(&media_dir))
        .layer(SetResponseHeaderLayer::overriding(
            header::CACHE_CONTROL,
            HeaderValue::from_static("public, max-age=31536000, immutable"),
        ));

    Router::new()
        .route("/health", get(|| async { "OK" }))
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
