use axum::http::{Method, header};
use fikra_store_rust::adapters;
use fikra_store_rust::config::AppConfig;
use fikra_store_rust::infrastructure;
use fikra_store_rust::state::AppState;
use tower_http::cors::{AllowOrigin, CorsLayer};

#[tokio::main]
async fn main() {
    let config = AppConfig::load().expect("Failed to load configuration");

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
        match infrastructure::db::connect(&config.database_url).await {
            Ok(candidate) => {
                match infrastructure::db::migrate(&candidate).await {
                    Ok(()) => tracing::info!("Database schema is ready"),
                    Err(err) => tracing::error!("Migration failed: {err}"),
                }
                match infrastructure::seed::seed(
                    &candidate,
                    &config.admin_email,
                    &config.admin_password,
                )
                .await
                {
                    Ok(()) => tracing::info!("Admin account is ready"),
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

    let origins: Vec<axum::http::HeaderValue> = config
        .cors_origins
        .iter()
        .filter_map(|origin| origin.parse().ok())
        .collect();
    let app_state = AppState::new(pool, config.clone());
    if app_state.pool.is_some() {
        let rate_state = app_state.clone();
        tokio::spawn(async move {
            loop {
                match fikra_store_rust::application::rate::refresh_live_rate(&rate_state).await {
                    Ok(Some(rate)) => {
                        tracing::info!("Stored USD sell rate {}", rate.usd_to_syp);
                    }
                    Ok(None) => {
                        tracing::info!("No stored exchange rate yet");
                    }
                    Err(err) => tracing::warn!("Exchange rate refresh failed: {err}"),
                }
                tokio::time::sleep(std::time::Duration::from_secs(5 * 60)).await;
            }
        });
    }
    let router = adapters::http::router::router(app_state).layer(
        CorsLayer::new()
            .allow_origin(AllowOrigin::list(origins))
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
            .allow_headers([
                header::CONTENT_TYPE,
                header::COOKIE,
                header::AUTHORIZATION,
                axum::http::HeaderName::from_static("idempotency-key"),
            ]),
    );

    let listener = match tokio::net::TcpListener::bind(&config.server_addr).await {
        Ok(listener) => listener,
        Err(err) => {
            tracing::error!(
                "Cannot listen on {}: {err}. Another server already uses this port.",
                config.server_addr
            );
            std::process::exit(1);
        }
    };

    tracing::info!("Listening on {}", listener.local_addr().unwrap());
    axum::serve(
        listener,
        router.into_make_service_with_connect_info::<std::net::SocketAddr>(),
    )
    .await
    .expect("Server failed to start");
}
