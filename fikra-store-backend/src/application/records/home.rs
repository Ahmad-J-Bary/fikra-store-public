use serde::{Deserialize, Serialize};

#[derive(Debug, Clone)]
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

#[derive(Debug, Clone, Serialize, Deserialize)]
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
