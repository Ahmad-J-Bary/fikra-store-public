//! Settings use cases: read and update store branding.

use crate::domain::settings::{normalize_phone, valid_media_url};
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::settings::BrandingDto;

/// Read the current branding. Missing row becomes empty branding.
pub async fn read_branding(pool: &db::DbPool) -> Result<BrandingDto, AppError> {
    Ok(db::settings::read_branding(pool).await?)
}

/// Validate and save branding. The logo must come from the media library.
pub async fn save_branding(
    pool: &db::DbPool,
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

    let saved = db::settings::saved_whatsapp(pool).await?;
    let whatsapp = match whatsapp {
        Some(raw) => normalize_phone(&raw),
        None => saved.unwrap_or_default(),
    };
    if !whatsapp.is_empty() && !(8..=15).contains(&whatsapp.len()) {
        return Err(AppError::validation_error("WhatsApp number is not valid"));
    }

    Ok(db::settings::save_branding(pool, &store_name, logo_url.as_deref(), &whatsapp).await?)
}
