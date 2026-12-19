//! Media upload, list, delete and serve for product images and videos.

mod library;
mod sniff;
mod upload;

use crate::state::AppState;
use axum::Router;
use axum::extract::DefaultBodyLimit;
use axum::routing::{delete, get, post};

pub use sniff::{MAX_IMAGE_BYTES, MAX_REQUEST_BYTES, MAX_VIDEO_BYTES};

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(library::list_media))
        .route("/upload", post(upload::upload_media))
        .route("/:id", delete(library::delete_media))
        .layer(DefaultBodyLimit::max(MAX_REQUEST_BYTES))
}
