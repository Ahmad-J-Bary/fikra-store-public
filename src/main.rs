mod auth;
mod config;
mod db;
mod errors;
mod routes;
mod seed;
mod state;
mod v1_admin;
mod v1_auth;
mod v1_customers;
mod v1_media;
mod v1_marketers;
mod v1_notifications;
mod v1_orders;
mod v1_products;
mod v1_settings;
mod v1_rate;
mod v1_whatsapp;

use axum::http::{header, Method};
use config::Settings;
use state::AppState;
use tower_http::cors::{AllowOrigin, CorsLayer};

#[tokio::main]
async fn main() {
    let settings = Settings::load().expect("Failed to load configuration");

    // RUST_LOG controls the log level; "info" is the default.
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| tracing_subscriber::EnvFilter::new("info")),
        )
        .init();

    // Docker needs a few seconds to accept connections, so retry before giving up.
    let mut pool = None;
    for attempt in 1..=20 {
        match db::connect(&settings.database_url).await {
            Ok(candidate) => {
                match db::migrate(&candidate).await {
                    Ok(()) => tracing::info!("Database schema is ready"),
                    Err(err) => tracing::error!("Migration failed: {err}"),
                }
                match seed::seed(&candidate).await {
                    Ok(()) => tracing::info!("Seed data is ready"),
                    Err(err) => tracing::error!("Seed failed: {err}"),
                }
                pool = Some(candidate);
                break;
            }
            Err(err) if attempt < 20 => {
                tracing::warn!("Database not ready (attempt {attempt}): {err}");
                tokio::time::sleep(std::time::Duration::from_secs(1)).await;
            }
            Err(err) => {
                tracing::error!("Database is not reachable ({err}). The API starts without it.");
            }
        }
    }

    let router = routes::router(AppState { pool }).layer(
        CorsLayer::new()
            .allow_origin(AllowOrigin::list([
                "http://127.0.0.1:8080".parse().unwrap(),
                "http://localhost:8080".parse().unwrap(),
                "http://127.0.0.1:5173".parse().unwrap(),
                "http://localhost:5173".parse().unwrap(),
            ]))
            .allow_credentials(true)
            .allow_methods([
                Method::GET,
                Method::HEAD,
                Method::POST,
                Method::PUT,
                Method::PATCH,
                Method::DELETE,
                Method::OPTIONS,
            ])
            .allow_headers([header::CONTENT_TYPE, header::COOKIE, header::AUTHORIZATION]),
    );

    let listener = match tokio::net::TcpListener::bind(&settings.server_addr).await {
        Ok(listener) => listener,
        Err(err) => {
            tracing::error!(
                "Cannot listen on {}: {err}. Another server already uses this port.",
                settings.server_addr
            );
            std::process::exit(1);
        }
    };

    tracing::info!("Listening on {}", listener.local_addr().unwrap());
    axum::serve(listener, router).await.expect("Server failed to start");
}
