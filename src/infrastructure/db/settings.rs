use crate::infrastructure::db::DbPool;
use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(FromRow, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BrandingDto {
    pub store_name: String,
    pub logo_url: Option<String>,
    /// The store WhatsApp number. It also receives the automatic order notifications.
    pub whatsapp: String,
}

#[derive(Deserialize)]
pub struct BrandingInput {
    pub store_name: String,
    #[serde(default)]
    pub logo_url: Option<String>,
    /// Missing keeps the saved number.
    #[serde(default)]
    pub whatsapp: Option<String>,
}

pub async fn read_branding(pool: &DbPool) -> Result<BrandingDto, sqlx::Error> {
    let row = sqlx::query_as::<_, BrandingDto>(
        "SELECT store_name, logo_url, whatsapp FROM store_branding WHERE id = TRUE",
    )
    .fetch_optional(pool)
    .await?;
    Ok(row.unwrap_or(BrandingDto {
        store_name: String::new(),
        logo_url: None,
        whatsapp: String::new(),
    }))
}

pub async fn saved_whatsapp(pool: &DbPool) -> Result<Option<String>, sqlx::Error> {
    sqlx::query_scalar("SELECT whatsapp FROM store_branding WHERE id = TRUE")
        .fetch_optional(pool)
        .await
}

pub async fn save_branding(
    pool: &DbPool,
    store_name: &str,
    logo_url: Option<&str>,
    whatsapp: &str,
) -> Result<BrandingDto, sqlx::Error> {
    sqlx::query_as::<_, BrandingDto>(
        "INSERT INTO store_branding (id, store_name, logo_url, whatsapp, updated_at)
         VALUES (TRUE, $1, $2, $3, now())
         ON CONFLICT (id) DO UPDATE
           SET store_name = EXCLUDED.store_name,
               logo_url = EXCLUDED.logo_url,
               whatsapp = EXCLUDED.whatsapp,
               updated_at = now()
         RETURNING store_name, logo_url, whatsapp",
    )
    .bind(store_name)
    .bind(logo_url)
    .bind(whatsapp)
    .fetch_one(pool)
    .await
}
