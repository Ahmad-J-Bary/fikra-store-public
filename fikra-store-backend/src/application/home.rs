//! Homepage banners and section flags.

use crate::domain::home::{valid_banner_href, valid_banner_image};
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::home::{
    BannerDto, BannerRow, BannerWrite, HomePayloadDto, HomeSectionsDto,
};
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

fn localized_text(value: Option<db::home::LocalizedDto>) -> Option<String> {
    value.and_then(|item| {
        let text = item.ar.trim().to_string();
        if text.is_empty() {
            None
        } else {
            Some(text)
        }
    })
}

async fn payload(pool: &db::DbPool, active_only: bool) -> Result<HomePayloadDto, AppError> {
    let banners = db::home::list_banners(pool, active_only)
        .await?
        .into_iter()
        .map(BannerDto::from)
        .collect();
    let sections = db::home::read_sections(pool).await?;
    Ok(HomePayloadDto { banners, sections })
}

/// Public homepage: active slides in order, plus section flags.
pub async fn read_public(pool: &db::DbPool) -> Result<HomePayloadDto, AppError> {
    payload(pool, true).await
}

/// Admin homepage: every slide, including inactive ones.
pub async fn read_admin(pool: &db::DbPool) -> Result<HomePayloadDto, AppError> {
    payload(pool, false).await
}

pub async fn save_sections(
    pool: &db::DbPool,
    sections: HomeSectionsDto,
) -> Result<HomePayloadDto, AppError> {
    db::home::save_sections(pool, &sections).await?;
    read_admin(pool).await
}

pub async fn create_banner(pool: &db::DbPool, input: BannerWrite) -> Result<BannerDto, AppError> {
    let href = validate_href(&input.href)?;
    let image = validate_image(input.image)?;
    let id = input
        .id
        .map(|value| value.trim().to_string())
        .filter(|value| !value.is_empty())
        .unwrap_or_else(|| format!("b{}", Uuid::new_v4().simple()));
    if db::home::get_banner(pool, &id).await?.is_some() {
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
        sort_order: db::home::next_sort_order(pool).await?,
    };
    db::home::insert_banner(pool, &row).await?;
    Ok(BannerDto::from(row))
}

pub async fn update_banner(
    pool: &db::DbPool,
    id: &str,
    input: BannerWrite,
) -> Result<BannerDto, AppError> {
    let current = db::home::get_banner(pool, id)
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
    db::home::update_banner(pool, &row).await?;
    Ok(BannerDto::from(row))
}

pub async fn delete_banner(pool: &db::DbPool, id: &str) -> Result<(), AppError> {
    let affected = db::home::delete_banner(pool, id).await?;
    if affected == 0 {
        return Err(AppError::NotFound("Banner not found".into()));
    }
    Ok(())
}

pub async fn set_active(pool: &db::DbPool, id: &str, active: bool) -> Result<BannerDto, AppError> {
    let affected = db::home::set_banner_active(pool, id, active).await?;
    if affected == 0 {
        return Err(AppError::NotFound("Banner not found".into()));
    }
    let row = db::home::get_banner(pool, id)
        .await?
        .ok_or_else(|| AppError::NotFound("Banner not found".into()))?;
    Ok(BannerDto::from(row))
}

pub async fn reorder(pool: &db::DbPool, ids: Vec<String>) -> Result<HomePayloadDto, AppError> {
    if ids.is_empty() {
        return Err(AppError::validation_error("Banner order is required"));
    }
    for (index, id) in ids.iter().enumerate() {
        db::home::set_sort_order(pool, id, index as i32).await?;
    }
    read_admin(pool).await
}
