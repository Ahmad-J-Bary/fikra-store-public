use crate::application::records::*;
use crate::errors::AppError;
use async_trait::async_trait;
use chrono::{DateTime, Utc};
use std::path::PathBuf;
use uuid::Uuid;

/// Sends WhatsApp messages to one phone number. Implemented by the Meta Cloud API adapter.
#[async_trait]
pub trait WhatsAppSender: Send + Sync {
    fn is_configured(&self) -> bool;
    async fn send_text(&self, to: &str, body: &str) -> Result<(), String>;
    async fn send_document(
        &self,
        to: &str,
        bytes: Vec<u8>,
        file_name: &str,
        caption: &str,
    ) -> Result<(), String>;
}

/// Stores uploaded media files. Implemented by the local disk adapter.
pub trait FileStorage: Send + Sync {
    fn media_dir(&self) -> PathBuf;
    fn quota_bytes(&self) -> i64;
}

pub trait Clock: Send + Sync {
    fn now(&self) -> DateTime<Utc>;
}

#[async_trait]
pub trait PasswordHasher: Send + Sync {
    fn length_ok(&self, password: &str) -> bool;
    fn max_len(&self) -> usize;
    async fn hash(&self, secret: String) -> Result<String, String>;
    async fn verify(&self, secret: String, hash: String) -> bool;
}

pub trait TokenHasher: Send + Sync {
    fn hash_token(&self, token: &str) -> String;
}

#[async_trait]
pub trait MailSender: Send + Sync {
    fn is_configured(&self) -> bool;
    async fn send_password_reset(&self, to: &str, reset_url: &str) -> Result<(), String>;
}

#[async_trait]
pub trait RateSource: Send + Sync {
    async fn fetch_usd_sell_rate(&self) -> Result<f64, AppError>;
}

pub trait RateLimiterPort: Send + Sync {
    fn allow(&self, key: &str, max: u32, window: std::time::Duration) -> bool;
}

/// Persistence port. Use cases talk to this instead of SQLx.
#[async_trait]
pub trait Store: Send + Sync {
    async fn ping(&self) -> Result<(), AppError>;

    async fn email_taken(&self, email: &str) -> Result<bool, AppError>;
    async fn insert_user(
        &self,
        id: Uuid,
        email: &str,
        password_hash: &str,
        full_name: &str,
        phone: &str,
    ) -> Result<(), AppError>;
    async fn load_user(&self, id: Uuid) -> Result<UserRow, AppError>;
    async fn find_credentials(&self, email: &str) -> Result<Option<(Uuid, String)>, AppError>;
    async fn find_password_hash(&self, user_id: Uuid) -> Result<Option<String>, AppError>;
    async fn list_users(&self) -> Result<Vec<AdminUserResponse>, AppError>;
    async fn apply_phone_tier(&self, user_id: Uuid) -> Result<(), AppError>;
    async fn insert_session(
        &self,
        token_hash: &str,
        user_id: Uuid,
        expires_at: DateTime<Utc>,
    ) -> Result<(), AppError>;
    async fn remove_session(&self, token_hash: &str) -> Result<(), AppError>;
    async fn delete_other_sessions(
        &self,
        user_id: Uuid,
        keep_token_hash: &str,
    ) -> Result<(), AppError>;
    async fn session_user(&self, token_hash: &str) -> Result<Option<UserRow>, AppError>;
    async fn find_reset_user(
        &self,
        email: &str,
    ) -> Result<Option<(Uuid, String, String)>, AppError>;
    async fn replace_reset_token(
        &self,
        id: Uuid,
        user_id: Uuid,
        token_hash: &str,
        expires_at: DateTime<Utc>,
    ) -> Result<(), AppError>;
    async fn consume_reset_token(&self, token_hash: &str) -> Result<Option<Uuid>, AppError>;
    async fn update_password(&self, user_id: Uuid, hash: &str) -> Result<(), AppError>;
    async fn delete_user_sessions(&self, user_id: Uuid) -> Result<(), AppError>;
    async fn invalidate_reset_tokens(&self, user_id: Uuid) -> Result<(), AppError>;

    #[allow(clippy::too_many_arguments)]
    async fn list_products(
        &self,
        all_rows: bool,
        category: Option<&str>,
        search: Option<&str>,
        featured: Option<bool>,
        tier: Option<&str>,
        limit: i64,
        offset: i64,
    ) -> Result<Vec<ProductRow>, AppError>;
    async fn get_product(
        &self,
        id_or_slug: &str,
        tier: Option<&str>,
        all_rows: bool,
    ) -> Result<Option<ProductRow>, AppError>;
    async fn create_product(&self, input: &ProductInput<'_>) -> Result<ProductRow, AppError>;
    async fn update_product(
        &self,
        id: Uuid,
        input: &ProductInput<'_>,
    ) -> Result<Option<ProductRow>, AppError>;
    async fn delete_product(&self, id: Uuid) -> Result<Option<ProductRow>, AppError>;
    async fn list_categories(&self, tier: Option<&str>) -> Result<Vec<CategoryRow>, AppError>;
    async fn upsert_category(
        &self,
        slug: &str,
        input: &CategoryInput<'_>,
    ) -> Result<CategoryRow, AppError>;
    async fn delete_category(&self, slug: &str) -> Result<Option<CategoryRow>, AppError>;
    async fn reorder_categories(&self, slugs: &[String]) -> Result<Vec<CategoryRow>, AppError>;

    async fn read_rate(&self) -> Result<RateRow, AppError>;
    async fn save_live_rate(&self, usd_to_syp: f64) -> Result<RateRow, AppError>;
    async fn save_manual_rate(&self, usd_to_syp: f64) -> Result<RateRow, AppError>;

    async fn load_orders(
        &self,
        user_id: Option<Uuid>,
        limit: i64,
        offset: i64,
    ) -> Result<Vec<OrderDto>, AppError>;
    async fn load_order(&self, no: &str) -> Result<Option<OrderDto>, AppError>;
    async fn load_order_by_id(&self, id: Uuid) -> Result<Option<OrderDto>, AppError>;
    async fn load_order_by_idempotency(
        &self,
        user_id: Uuid,
        key: &str,
    ) -> Result<Option<OrderDto>, AppError>;
    async fn set_order_status(&self, no: &str, from: &str, status: &str) -> Result<u64, AppError>;
    async fn set_order_payment(&self, no: &str, payment_status: &str) -> Result<u64, AppError>;
    async fn set_invoice_pdf_token(&self, order_no: &str, token: &str) -> Result<(), AppError>;
    async fn mark_invoice_pdf_ready(&self, order_no: &str) -> Result<(), AppError>;
    async fn begin_order(&self) -> Result<Box<dyn OrderTx>, AppError>;

    async fn list_tiers(&self) -> Result<Vec<PhoneTier>, AppError>;
    async fn tier_for_phone(&self, phone: &str) -> Result<String, AppError>;
    async fn find_application_by_phone(
        &self,
        phone: &str,
    ) -> Result<Option<MerchantApplicationRow>, AppError>;
    async fn upsert_application(&self, body: &NewApplication<'_>) -> Result<Uuid, AppError>;
    async fn update_application_store_name(
        &self,
        phone: &str,
        full_name: &str,
        store_name: &str,
    ) -> Result<(), AppError>;
    async fn fetch_application(&self, id: Uuid)
    -> Result<Option<MerchantApplicationRow>, AppError>;
    async fn update_profile(
        &self,
        id: Uuid,
        full_name: Option<&str>,
        phone: Option<&str>,
        display_currency: Option<&str>,
    ) -> Result<(), AppError>;
    async fn list_customers(&self, limit: i64, offset: i64) -> Result<Vec<CustomerDto>, AppError>;
    async fn set_phone_tier(&self, phone: &str, tier: &str) -> Result<PhoneTier, AppError>;
    async fn set_user_tier(&self, id: Uuid, tier: &str) -> Result<Option<CustomerDto>, AppError>;
    async fn list_applications(&self) -> Result<Vec<MerchantApplicationRow>, AppError>;
    async fn reject_application(
        &self,
        id: Uuid,
        reason: &str,
    ) -> Result<Option<MerchantApplicationRow>, AppError>;

    async fn marketer_phone_taken(&self, phone: &str) -> Result<bool, AppError>;
    async fn account_taken(&self, email: &str) -> Result<bool, AppError>;
    async fn default_rates(&self) -> Result<(f64, f64), AppError>;
    async fn convert_customer_to_marketer(
        &self,
        input: &ConvertMarketer<'_>,
        discount_pct: f64,
        commission_pct: f64,
    ) -> Result<bool, AppError>;
    async fn find_marketer_login(&self, email: &str) -> Result<Option<(Uuid, String)>, AppError>;
    async fn load_marketer_me(&self, id: Uuid) -> Result<Option<MarketerMe>, AppError>;
    async fn load_marketer_shop(&self, id: Uuid) -> Result<Option<MarketerShop>, AppError>;
    async fn marketer_code_lookup(&self, code: &str) -> Result<Option<CodeLookup>, AppError>;
    async fn list_marketers(
        &self,
        limit: i64,
        offset: i64,
    ) -> Result<Vec<MarketerAdminRow>, AppError>;
    async fn marketer_detail(&self, id: Uuid) -> Result<Option<MarketerAdminDetail>, AppError>;
    async fn save_marketer_defaults(
        &self,
        discount: f64,
        commission: f64,
    ) -> Result<DefaultsDto, AppError>;
    async fn ensure_marketer(&self, id: Uuid) -> Result<bool, AppError>;
    async fn marketer_code_taken(&self, code: &str, owner: Uuid) -> Result<bool, AppError>;
    async fn approve_marketer(&self, id: Uuid, rates: &MarketerRates) -> Result<(), AppError>;
    async fn reject_marketer(&self, id: Uuid) -> Result<bool, AppError>;
    async fn set_marketer_status(&self, id: Uuid, status: &str) -> Result<bool, AppError>;
    async fn update_marketer_rates(&self, id: Uuid, rates: &MarketerRates) -> Result<(), AppError>;
    async fn pay_commissions(&self, id: Uuid, orders: &[String]) -> Result<u64, AppError>;

    async fn list_banners(&self, active_only: bool) -> Result<Vec<BannerRow>, AppError>;
    async fn get_banner(&self, id: &str) -> Result<Option<BannerRow>, AppError>;
    async fn next_banner_sort(&self) -> Result<i32, AppError>;
    async fn insert_banner(&self, row: &BannerRow) -> Result<(), AppError>;
    async fn update_banner(&self, row: &BannerRow) -> Result<(), AppError>;
    async fn delete_banner(&self, id: &str) -> Result<u64, AppError>;
    async fn set_banner_active(&self, id: &str, active: bool) -> Result<u64, AppError>;
    async fn set_banner_sort(&self, id: &str, sort_order: i32) -> Result<(), AppError>;
    async fn read_sections(&self) -> Result<HomeSectionsDto, AppError>;
    async fn save_sections(&self, sections: &HomeSectionsDto) -> Result<(), AppError>;

    async fn list_delivery_cities(
        &self,
        active_only: bool,
    ) -> Result<Vec<DeliveryCityDto>, AppError>;
    async fn save_delivery_city(
        &self,
        id: Option<Uuid>,
        name: &str,
        shipping_usd: f64,
        active: bool,
    ) -> Result<DeliveryCityDto, AppError>;
    async fn delete_delivery_city(&self, id: Uuid) -> Result<bool, AppError>;
    async fn delivery_city_shipping(&self, name: &str) -> Result<Option<f64>, AppError>;

    async fn read_branding(&self) -> Result<BrandingDto, AppError>;
    async fn saved_whatsapp(&self) -> Result<Option<String>, AppError>;
    async fn save_branding(
        &self,
        store_name: &str,
        logo_url: Option<&str>,
        whatsapp: &str,
    ) -> Result<BrandingDto, AppError>;

    async fn list_media(&self) -> Result<MediaListResponse, AppError>;
    async fn fetch_media(&self, id: Uuid) -> Result<Option<MediaRow>, AppError>;
    async fn delete_media(&self, id: Uuid) -> Result<(), AppError>;
    async fn begin_media_quota(&self) -> Result<Box<dyn MediaQuotaTx>, AppError>;

    async fn list_notifications(&self) -> Result<NotificationListDto, AppError>;
    async fn notification_summary(&self) -> Result<NotificationSummaryDto, AppError>;
    async fn mark_notifications_read(
        &self,
        ids: &[Uuid],
    ) -> Result<NotificationSummaryDto, AppError>;
    async fn delete_notification(&self, id: Uuid) -> Result<(), AppError>;
}

#[async_trait]
pub trait OrderTx: Send {
    async fn find_product(&mut self, key: &str) -> Result<Option<ProductPick>, AppError>;
    async fn find_category_visibility(
        &mut self,
        slug: &str,
    ) -> Result<Option<(bool, bool, bool, bool)>, AppError>;
    async fn find_marketer_by_code(&mut self, code: &str)
    -> Result<Option<MarketerCode>, AppError>;
    async fn next_order_sequence(&mut self) -> Result<i64, AppError>;
    async fn insert_order(&mut self, id: Uuid, order: &NewOrder<'_>) -> Result<(), AppError>;
    async fn insert_order_item(
        &mut self,
        order_id: Uuid,
        line: &OrderLineDto,
    ) -> Result<(), AppError>;
    async fn push_notification(
        &mut self,
        kind: &str,
        title_ar: &str,
        title_en: &str,
        body_ar: &str,
        body_en: &str,
        link: &str,
    ) -> Result<(), AppError>;
    async fn commit(self: Box<Self>) -> Result<(), AppError>;
}

#[async_trait]
pub trait MediaQuotaTx: Send {
    async fn used_bytes(&mut self) -> Result<i64, AppError>;
    async fn insert_media(&mut self, item: &NewMedia<'_>) -> Result<MediaRow, AppError>;
    async fn commit(self: Box<Self>) -> Result<(), AppError>;
}
