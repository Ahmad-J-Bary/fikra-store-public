//! Homepage banners and section flags.

use crate::application::records::{
    BannerDto, BannerRow, BannerWrite, HomePayloadDto, HomeSectionsDto, LocalizedDto,
};
use crate::domain::home::{valid_banner_href, valid_banner_image};
use crate::errors::AppError;
use crate::state::AppState;
use uuid::Uuid;

fn validate_href(href: &str) -> Result<String, AppError> {
    let href = href.trim().to_string();
    if !valid_banner_href(&href) {
        return Err(AppError::validation_error(
            "Banner link must be an in-app path",
        ));
    }
    Ok(href)
}

fn validate_image(image: Option<String>) -> Result<Option<String>, AppError> {
    match image {
        Some(url) => {
            let url = url.trim().to_string();
            if url.is_empty() {
                Ok(None)
            } else if !valid_banner_image(&url) {
                Err(AppError::validation_error(
                    "Banner image must come from the media library",
                ))
            } else {
                Ok(Some(url))
            }
        }
        None => Ok(None),
    }
}

fn localized_text(value: Option<LocalizedDto>) -> Option<String> {
    value.and_then(|item| {
        let text = item.ar.trim().to_string();
        if text.is_empty() { None } else { Some(text) }
    })
}

async fn payload(state: &AppState, active_only: bool) -> Result<HomePayloadDto, AppError> {
    let banners = state
        .store
        .list_banners(active_only)
        .await?
        .into_iter()
        .map(BannerDto::from)
        .collect();
    let sections = state.store.read_sections().await?;
    Ok(HomePayloadDto { banners, sections })
}

/// Public homepage: active slides in order, plus section flags.
pub async fn read_public(state: &AppState) -> Result<HomePayloadDto, AppError> {
    payload(state, true).await
}

/// Admin homepage: every slide, including inactive ones.
pub async fn read_admin(state: &AppState) -> Result<HomePayloadDto, AppError> {
    payload(state, false).await
}

pub async fn save_sections(
    state: &AppState,
    sections: HomeSectionsDto,
) -> Result<HomePayloadDto, AppError> {
    state.store.save_sections(&sections).await?;
    read_admin(state).await
}

pub async fn create_banner(state: &AppState, input: BannerWrite) -> Result<BannerDto, AppError> {
    let href = validate_href(&input.href)?;
    let image = validate_image(input.image)?;
    let id = input
        .id
        .map(|value| value.trim().to_string())
        .filter(|value| !value.is_empty())
        .unwrap_or_else(|| format!("b{}", Uuid::new_v4().simple()));
    if state.store.get_banner(&id).await?.is_some() {
        return Err(AppError::Conflict("Banner already exists".into()));
    }
    let row = BannerRow {
        id,
        title_key: input
            .title_key
            .unwrap_or_else(|| "banners.slideTitle".into()),
        body_key: input
            .body_key
            .unwrap_or_else(|| "banners.slideSubtitle".into()),
        title_ar: localized_text(input.title),
        body_ar: localized_text(input.body),
        hue: input.hue.unwrap_or(142),
        active: input.active.unwrap_or(true),
        href,
        image,
        sort_order: state.store.next_banner_sort().await?,
    };
    state.store.insert_banner(&row).await?;
    Ok(BannerDto::from(row))
}

pub async fn update_banner(
    state: &AppState,
    id: &str,
    input: BannerWrite,
) -> Result<BannerDto, AppError> {
    let current = state
        .store
        .get_banner(id)
        .await?
        .ok_or_else(|| AppError::NotFound("Banner not found".into()))?;
    let href = validate_href(&input.href)?;
    let image = match input.image {
        Some(value) => validate_image(Some(value))?,
        None => current.image.clone(),
    };
    let row = BannerRow {
        id: current.id,
        title_key: input.title_key.unwrap_or(current.title_key),
        body_key: input.body_key.unwrap_or(current.body_key),
        title_ar: localized_text(input.title).or(current.title_ar),
        body_ar: localized_text(input.body).or(current.body_ar),
        hue: input.hue.unwrap_or(current.hue),
        active: input.active.unwrap_or(current.active),
        href,
        image,
        sort_order: current.sort_order,
    };
    state.store.update_banner(&row).await?;
    Ok(BannerDto::from(row))
}

pub async fn delete_banner(state: &AppState, id: &str) -> Result<(), AppError> {
    let affected = state.store.delete_banner(id).await?;
    if affected == 0 {
        return Err(AppError::NotFound("Banner not found".into()));
    }
    Ok(())
}

pub async fn set_active(state: &AppState, id: &str, active: bool) -> Result<BannerDto, AppError> {
    let affected = state.store.set_banner_active(id, active).await?;
    if affected == 0 {
        return Err(AppError::NotFound("Banner not found".into()));
    }
    let row = state
        .store
        .get_banner(id)
        .await?
        .ok_or_else(|| AppError::NotFound("Banner not found".into()))?;
    Ok(BannerDto::from(row))
}

pub async fn reorder(state: &AppState, ids: Vec<String>) -> Result<HomePayloadDto, AppError> {
    if ids.is_empty() {
        return Err(AppError::validation_error("Banner order is required"));
    }
    for (index, id) in ids.iter().enumerate() {
        state.store.set_banner_sort(id, index as i32).await?;
    }
    read_admin(state).await
}
