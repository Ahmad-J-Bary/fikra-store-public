//! Settings use cases: read and update store branding.

use crate::application::records::BrandingDto;
use crate::domain::settings::{normalize_phone, valid_media_url};
use crate::errors::AppError;
use crate::state::AppState;

/// Read the current branding. Missing row becomes empty branding.
pub async fn read_branding(state: &AppState) -> Result<BrandingDto, AppError> {
    state.store.read_branding().await
}

/// Validate and save branding. The logo must come from the media library.
pub async fn save_branding(
    state: &AppState,
    store_name: &str,
    logo_url: Option<String>,
    whatsapp: Option<String>,
) -> Result<BrandingDto, AppError> {
    let store_name = store_name.trim().to_string();
    if store_name.is_empty() {
        return Err(AppError::validation_error("Store name is required"));
    }

    let logo_url = match logo_url {
        Some(url) => {
            let url = url.trim().to_string();
            if url.is_empty() {
                None
            } else if !valid_media_url(&url) {
                return Err(AppError::validation_error(
                    "Logo must come from the media library",
                ));
            } else {
                Some(url)
            }
        }
        None => None,
    };

    let saved = state.store.saved_whatsapp().await?;
    let whatsapp = match whatsapp {
        Some(raw) => normalize_phone(&raw),
        None => saved.unwrap_or_default(),
    };
    if !whatsapp.is_empty() && !(8..=15).contains(&whatsapp.len()) {
        return Err(AppError::validation_error("WhatsApp number is not valid"));
    }

    state
        .store
        .save_branding(&store_name, logo_url.as_deref(), &whatsapp)
        .await
}
