use crate::infrastructure::db::DbPool;
use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Clone, FromRow)]
pub struct BannerRow {
    pub id: String,
    pub title_key: String,
    pub body_key: String,
    pub title_ar: Option<String>,
    pub body_ar: Option<String>,
    pub hue: i32,
    pub active: bool,
    pub href: String,
    pub image: Option<String>,
    pub sort_order: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalizedDto {
    pub ar: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BannerDto {
    pub id: String,
    pub title_key: String,
    pub body_key: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub title: Option<LocalizedDto>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub body: Option<LocalizedDto>,
    pub hue: i32,
    pub active: bool,
    pub href: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub image: Option<String>,
    pub sort_order: i32,
}

impl From<BannerRow> for BannerDto {
    fn from(row: BannerRow) -> Self {
        Self {
            id: row.id,
            title_key: row.title_key,
            body_key: row.body_key,
            title: row
                .title_ar
                .filter(|value| !value.is_empty())
                .map(|ar| LocalizedDto { ar }),
            body: row
                .body_ar
                .filter(|value| !value.is_empty())
                .map(|ar| LocalizedDto { ar }),
            hue: row.hue,
            active: row.active,
            href: row.href,
            image: row.image.filter(|value| !value.is_empty()),
            sort_order: row.sort_order,
        }
    }
}

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HomeSectionsDto {
    pub hero: bool,
    pub categories: bool,
    pub featured: bool,
    pub offers: bool,
    #[serde(rename = "new")]
    pub new_arrivals: bool,
    pub about: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HomePayloadDto {
    pub banners: Vec<BannerDto>,
    pub sections: HomeSectionsDto,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BannerWrite {
    pub id: Option<String>,
    pub title_key: Option<String>,
    pub body_key: Option<String>,
    pub title: Option<LocalizedDto>,
    pub body: Option<LocalizedDto>,
    pub hue: Option<i32>,
    pub active: Option<bool>,
    pub href: String,
    pub image: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct ReorderInput {
    pub ids: Vec<String>,
}

#[derive(Debug, Deserialize)]
pub struct ActiveInput {
    pub active: bool,
}

const BANNER_COLUMNS: &str =
    "id, title_key, body_key, title_ar, body_ar, hue, active, href, image, sort_order";

pub async fn list_banners(pool: &DbPool, active_only: bool) -> Result<Vec<BannerRow>, sqlx::Error> {
    let sql = if active_only {
        format!(
            "SELECT {BANNER_COLUMNS} FROM home_banners WHERE active = TRUE ORDER BY sort_order, id"
        )
    } else {
        format!("SELECT {BANNER_COLUMNS} FROM home_banners ORDER BY sort_order, id")
    };
    sqlx::query_as::<_, BannerRow>(&sql).fetch_all(pool).await
}

pub async fn get_banner(pool: &DbPool, id: &str) -> Result<Option<BannerRow>, sqlx::Error> {
    sqlx::query_as::<_, BannerRow>(&format!(
        "SELECT {BANNER_COLUMNS} FROM home_banners WHERE id = $1"
    ))
    .bind(id)
    .fetch_optional(pool)
    .await
}

pub async fn next_sort_order(pool: &DbPool) -> Result<i32, sqlx::Error> {
    let value: Option<i32> = sqlx::query_scalar("SELECT MAX(sort_order) FROM home_banners")
        .fetch_one(pool)
        .await?;
    Ok(value.unwrap_or(-1) + 1)
}

pub async fn insert_banner(pool: &DbPool, row: &BannerRow) -> Result<(), sqlx::Error> {
    sqlx::query(
        "INSERT INTO home_banners (id, title_key, body_key, title_ar, body_ar, hue, active, href, image, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
    )
    .bind(&row.id)
    .bind(&row.title_key)
    .bind(&row.body_key)
    .bind(&row.title_ar)
    .bind(&row.body_ar)
    .bind(row.hue)
    .bind(row.active)
    .bind(&row.href)
    .bind(&row.image)
    .bind(row.sort_order)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn update_banner(pool: &DbPool, row: &BannerRow) -> Result<u64, sqlx::Error> {
    let result = sqlx::query(
        "UPDATE home_banners
         SET title_key = $2, body_key = $3, title_ar = $4, body_ar = $5, hue = $6,
             active = $7, href = $8, image = $9, updated_at = now()
         WHERE id = $1",
    )
    .bind(&row.id)
    .bind(&row.title_key)
    .bind(&row.body_key)
    .bind(&row.title_ar)
    .bind(&row.body_ar)
    .bind(row.hue)
    .bind(row.active)
    .bind(&row.href)
    .bind(&row.image)
    .execute(pool)
    .await?;
    Ok(result.rows_affected())
}

pub async fn delete_banner(pool: &DbPool, id: &str) -> Result<u64, sqlx::Error> {
    let result = sqlx::query("DELETE FROM home_banners WHERE id = $1")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(result.rows_affected())
}

pub async fn set_banner_active(pool: &DbPool, id: &str, active: bool) -> Result<u64, sqlx::Error> {
    let result =
        sqlx::query("UPDATE home_banners SET active = $2, updated_at = now() WHERE id = $1")
            .bind(id)
            .bind(active)
            .execute(pool)
            .await?;
    Ok(result.rows_affected())
}

pub async fn set_sort_order(pool: &DbPool, id: &str, sort_order: i32) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE home_banners SET sort_order = $2, updated_at = now() WHERE id = $1")
        .bind(id)
        .bind(sort_order)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn read_sections(pool: &DbPool) -> Result<HomeSectionsDto, sqlx::Error> {
    let row = sqlx::query_as::<_, HomeSectionsDto>(
        "SELECT hero, categories, featured, offers, new_arrivals, about FROM home_sections WHERE id = TRUE",
    )
    .fetch_optional(pool)
    .await?;
    Ok(row.unwrap_or(HomeSectionsDto {
        hero: true,
        categories: true,
        featured: true,
        offers: true,
        new_arrivals: true,
        about: true,
    }))
}

pub async fn save_sections(pool: &DbPool, sections: &HomeSectionsDto) -> Result<(), sqlx::Error> {
    sqlx::query(
        "INSERT INTO home_sections (id, hero, categories, featured, offers, new_arrivals, about, updated_at)
         VALUES (TRUE, $1, $2, $3, $4, $5, $6, now())
         ON CONFLICT (id) DO UPDATE SET
           hero = EXCLUDED.hero,
           categories = EXCLUDED.categories,
           featured = EXCLUDED.featured,
           offers = EXCLUDED.offers,
           new_arrivals = EXCLUDED.new_arrivals,
           about = EXCLUDED.about,
           updated_at = now()",
    )
    .bind(sections.hero)
    .bind(sections.categories)
    .bind(sections.featured)
    .bind(sections.offers)
    .bind(sections.new_arrivals)
    .bind(sections.about)
    .execute(pool)
    .await?;
    Ok(())
}
