use crate::state::AppState;
use crate::v1_admin;
use crate::v1_auth;
use crate::v1_media;
use crate::v1_marketers;
use crate::v1_notifications;
use crate::v1_orders;
use crate::v1_products;
use crate::v1_settings;
use crate::v1_rate;
use axum::http::{header, HeaderValue};
use axum::routing::get;
use axum::Router;
use tower_http::services::ServeDir;
use tower_http::set_header::SetResponseHeaderLayer;

pub fn router(state: AppState) -> Router {
    let api = Router::new()
        .route("/health", get(|| async { "OK" }))
        .nest("/v1/auth", v1_auth::router())
        .nest("/v1/products", v1_products::router())
        .nest("/v1/settings", v1_settings::router())
        .nest("/v1/rate", v1_rate::router())
        .nest("/v1/orders", v1_orders::router())
        .nest("/v1/customers", crate::v1_customers::router())
        .nest("/v1/marketers", v1_marketers::router())
        .nest("/v1/admin", v1_admin::router())
        .nest("/v1/admin/orders", v1_orders::admin_router())
        .nest("/v1/admin/customers", crate::v1_customers::admin_router())
        .nest("/v1/admin/marketers", v1_marketers::admin_router())
        .nest("/v1/admin/categories", v1_products::admin_router())
        .nest("/v1/admin/media", v1_media::router())
        .nest("/v1/admin/settings", v1_settings::admin_router())
        .nest("/v1/admin/notifications", v1_notifications::router())
        .nest("/v1/admin/activity", v1_notifications::activity_router());

    // Uploaded files are served from disk. Names are random, so they can be cached for good.
    let media_dir = v1_media::media_dir();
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
        .with_state(state)
}
