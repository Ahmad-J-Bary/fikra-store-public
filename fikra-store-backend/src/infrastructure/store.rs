//! PostgreSQL implementation of the Store port.

use crate::application::ports::{MediaQuotaTx, OrderTx, Store};
use crate::application::records as rec;
use crate::errors::AppError;
use crate::infrastructure::db::{self, DbPool};
use async_trait::async_trait;
use chrono::{DateTime, Utc};
use sqlx::{Postgres, Transaction};
use uuid::Uuid;

pub struct PgStore {
    pool: Option<DbPool>,
}

impl PgStore {
    pub fn new(pool: Option<DbPool>) -> Self {
        Self { pool }
    }

    fn pool(&self) -> Result<&DbPool, AppError> {
        self.pool
            .as_ref()
            .ok_or_else(|| AppError::service_unavailable("Database is not available"))
    }
}

fn rate_write(rates: &rec::MarketerRates) -> db::marketers::MarketerRateWrite<'_> {
    db::marketers::MarketerRateWrite {
        code: &rates.code,
        customer_discount_pct: rates.customer_discount_pct,
        commission_pct: rates.commission_pct,
        personal_discount_pct: rates.personal_discount_pct,
        personal_discount_enabled: rates.personal_discount_enabled,
        code_active: rates.code_active,
        code_starts_at: rates.code_starts_at,
        code_ends_at: rates.code_ends_at,
    }
}

fn db_err(err: sqlx::Error) -> AppError {
    if let sqlx::Error::Protocol(message) = &err {
        return AppError::validation_error(message);
    }
    tracing::error!("database error: {err}");
    AppError::Internal("Database error".to_string())
}

fn user_row(row: db::identity::UserRow) -> rec::UserRow {
    rec::UserRow {
        id: row.id,
        email: row.email,
        full_name: row.full_name,
        phone: row.phone,
        role: row.role,
        is_active: row.is_active,
        price_tier: row.price_tier,
        display_currency: row.display_currency,
    }
}

fn product_row(row: db::catalog::ProductRow) -> rec::ProductRow {
    rec::ProductRow {
        id: row.id,
        slug: row.slug,
        name_ar: row.name_ar,
        name_en: row.name_en,
        description_ar: row.description_ar,
        description_en: row.description_en,
        details_ar: row.details_ar,
        details_en: row.details_en,
        category_slug: row.category_slug,
        price_usd: row.price_usd,
        wholesale_price_usd: row.wholesale_price_usd,
        half_wholesale_price_usd: row.half_wholesale_price_usd,
        visible_to_retail: row.visible_to_retail,
        visible_to_half: row.visible_to_half,
        visible_to_wholesale: row.visible_to_wholesale,
        discount_type: row.discount_type,
        discount_value: row.discount_value,
        availability: row.availability,
        status: row.status,
        featured: row.featured,
        is_new: row.is_new,
        hues: row.hues,
        image_url: row.image_url,
        images: row.images,
        colors: row.colors,
        video_url: row.video_url,
        stock: row.stock,
        sku: row.sku,
        barcode: row.barcode,
        created_at: row.created_at,
        updated_at: row.updated_at,
    }
}

fn category_row(row: db::catalog::CategoryRow) -> rec::CategoryRow {
    rec::CategoryRow {
        slug: row.slug,
        name_ar: row.name_ar,
        name_en: row.name_en,
        sort_order: row.sort_order,
        active: row.active,
        image_url: row.image_url,
        visible_to_retail: row.visible_to_retail,
        visible_to_half: row.visible_to_half,
        visible_to_wholesale: row.visible_to_wholesale,
    }
}

fn city_dto(row: db::cities::DeliveryCityRow) -> rec::DeliveryCityDto {
    rec::DeliveryCityDto {
        id: row.id.to_string(),
        name: row.name,
        shipping_usd: row.shipping_usd,
        active: row.active,
        sort_order: row.sort_order,
    }
}

fn order_line(line: db::orders::OrderLineDto) -> rec::OrderLineDto {
    rec::OrderLineDto {
        product_id: line.product_id,
        name: line.name,
        unit_usd: line.unit_usd,
        qty: line.qty,
        discount_pct: line.discount_pct,
        color_name: line.color_name,
        color_hex: line.color_hex,
    }
}

fn order_dto(order: db::orders::OrderDto) -> rec::OrderDto {
    rec::OrderDto {
        id: order.id,
        no: order.no,
        customer_id: order.customer_id,
        customer_name: order.customer_name,
        customer_phone: order.customer_phone,
        city: order.city,
        address: order.address,
        note: order.note,
        lines: order.lines.into_iter().map(order_line).collect(),
        status: order.status,
        payment_status: order.payment_status,
        payment_currency: order.payment_currency,
        payment_rate: order.payment_rate,
        payment_method: order.payment_method,
        total_usd: order.total_usd,
        shipping_usd: order.shipping_usd,
        coupon_code: order.coupon_code,
        coupon_discount_usd: order.coupon_discount_usd,
        personal_discount_pct: order.personal_discount_pct,
        personal_discount_usd: order.personal_discount_usd,
        marketer_id: order.marketer_id,
        marketer_name: order.marketer_name,
        commission_pct: order.commission_pct,
        commission_usd: order.commission_usd,
        commission_status: order.commission_status,
        created_at: order.created_at,
        invoice_pdf_token: order.invoice_pdf_token,
        invoice_pdf_ready: order.invoice_pdf_ready,
    }
}

fn db_order_line(line: &rec::OrderLineDto) -> db::orders::OrderLineDto {
    db::orders::OrderLineDto {
        product_id: line.product_id.clone(),
        name: line.name.clone(),
        unit_usd: line.unit_usd,
        qty: line.qty,
        discount_pct: line.discount_pct,
        color_name: line.color_name.clone(),
        color_hex: line.color_hex.clone(),
    }
}

fn product_pick(row: db::orders::ProductPick) -> rec::ProductPick {
    rec::ProductPick {
        id: row.id,
        name_ar: row.name_ar,
        name_en: row.name_en,
        price_usd: row.price_usd,
        discount_type: row.discount_type,
        discount_value: row.discount_value,
        availability: row.availability,
        wholesale_price_usd: row.wholesale_price_usd,
        half_wholesale_price_usd: row.half_wholesale_price_usd,
        visible_to_retail: row.visible_to_retail,
        visible_to_half: row.visible_to_half,
        visible_to_wholesale: row.visible_to_wholesale,
        category_slug: row.category_slug,
        stock: row.stock,
        colors: row.colors,
    }
}

fn application_row(row: db::customers::MerchantApplicationRow) -> rec::MerchantApplicationRow {
    rec::MerchantApplicationRow {
        id: row.id,
        phone: row.phone,
        full_name: row.full_name,
        store_name: row.store_name,
        business_type: row.business_type,
        city: row.city,
        expected_quantity: row.expected_quantity,
        whatsapp: row.whatsapp,
        note: row.note,
        status: row.status,
        rejection_reason: row.rejection_reason,
        created_at: row.created_at,
        updated_at: row.updated_at,
    }
}

fn phone_tier(row: db::customers::PhoneTier) -> rec::PhoneTier {
    rec::PhoneTier {
        phone: row.phone,
        tier: row.tier,
    }
}

fn customer_dto(row: db::customers::CustomerDto) -> rec::CustomerDto {
    rec::CustomerDto {
        id: row.id,
        email: row.email,
        full_name: row.full_name,
        phone: row.phone,
        role: row.role,
        price_tier: row.price_tier,
        is_active: row.is_active,
        created_at: row.created_at,
    }
}

fn marketer_stats(row: db::marketers::MarketerStats) -> rec::MarketerStats {
    rec::MarketerStats {
        orders_count: row.orders_count,
        orders_total_usd: row.orders_total_usd,
        pending_usd: row.pending_usd,
        earned_usd: row.earned_usd,
        paid_usd: row.paid_usd,
    }
}

fn marketer_me(row: db::marketers::MarketerMe) -> rec::MarketerMe {
    rec::MarketerMe {
        id: row.id,
        full_name: row.full_name,
        phone: row.phone,
        code: row.code,
        status: row.status,
        customer_discount_pct: row.customer_discount_pct,
        commission_pct: row.commission_pct,
        personal_discount_pct: row.personal_discount_pct,
        personal_discount_enabled: row.personal_discount_enabled,
        code_active: row.code_active,
        code_starts_at: row.code_starts_at,
        code_ends_at: row.code_ends_at,
        created_at: row.created_at,
        stats: marketer_stats(row.stats),
        orders: row
            .orders
            .into_iter()
            .map(|item| rec::MarketerOrder {
                no: item.no,
                created_at: item.created_at,
                status: item.status,
                total_usd: item.total_usd,
                coupon_discount_usd: item.coupon_discount_usd,
                commission_usd: item.commission_usd,
                commission_status: item.commission_status,
            })
            .collect(),
    }
}

fn admin_marketer(row: db::marketers::MarketerAdminRow) -> rec::MarketerAdminRow {
    rec::MarketerAdminRow {
        id: row.id,
        full_name: row.full_name,
        phone: row.phone,
        code: row.code,
        status: row.status,
        customer_discount_pct: row.customer_discount_pct,
        commission_pct: row.commission_pct,
        personal_discount_pct: row.personal_discount_pct,
        personal_discount_enabled: row.personal_discount_enabled,
        code_active: row.code_active,
        code_starts_at: row.code_starts_at,
        code_ends_at: row.code_ends_at,
        instagram: row.instagram,
        whatsapp: row.whatsapp,
        note: row.note,
        channels: row.channels,
        profile_link: row.profile_link,
        payout_methods: row
            .payout_methods
            .into_iter()
            .map(|item| rec::PayoutMethod {
                k: item.k,
                details: rec::PayoutDetails {
                    number: item.details.number,
                },
            })
            .collect(),
        payout_fav: row.payout_fav,
        created_at: row.created_at,
        orders_count: row.orders_count,
        orders_total_usd: row.orders_total_usd,
        pending_usd: row.pending_usd,
        earned_usd: row.earned_usd,
        paid_usd: row.paid_usd,
    }
}

fn banner_row(row: db::home::BannerRow) -> rec::BannerRow {
    rec::BannerRow {
        id: row.id,
        title_key: row.title_key,
        body_key: row.body_key,
        title_ar: row.title_ar,
        body_ar: row.body_ar,
        hue: row.hue,
        active: row.active,
        href: row.href,
        image: row.image,
        sort_order: row.sort_order,
    }
}

fn db_banner(row: &rec::BannerRow) -> db::home::BannerRow {
    db::home::BannerRow {
        id: row.id.clone(),
        title_key: row.title_key.clone(),
        body_key: row.body_key.clone(),
        title_ar: row.title_ar.clone(),
        body_ar: row.body_ar.clone(),
        hue: row.hue,
        active: row.active,
        href: row.href.clone(),
        image: row.image.clone(),
        sort_order: row.sort_order,
    }
}

fn media_row(row: db::media::MediaRow) -> rec::MediaRow {
    rec::MediaRow {
        id: row.id,
        url: row.url,
        file_name: row.file_name,
        original_name: row.original_name,
        mime: row.mime,
        kind: row.kind,
        size_bytes: row.size_bytes,
        created_at: row.created_at,
        used_in: row.used_in,
    }
}

fn notification_list(row: db::notifications::NotificationListDto) -> rec::NotificationListDto {
    rec::NotificationListDto {
        items: row
            .items
            .into_iter()
            .map(|item| rec::NotificationDto {
                id: item.id,
                kind: item.kind,
                title: item.title,
                body: item.body,
                link: item.link,
                read: item.read,
                created_at: item.created_at,
            })
            .collect(),
        unread: row.unread,
    }
}

fn notification_summary(
    row: db::notifications::NotificationSummaryDto,
) -> rec::NotificationSummaryDto {
    rec::NotificationSummaryDto {
        unread: row.unread,
        unread_orders: row.unread_orders,
        latest_at: row.latest_at,
    }
}

struct PgOrderTx {
    tx: Transaction<'static, Postgres>,
}

struct PgMediaTx {
    tx: Transaction<'static, Postgres>,
}

#[async_trait]
impl Store for PgStore {
    async fn ping(&self) -> Result<(), AppError> {
        let pool = self.pool()?;
        sqlx::query_scalar::<_, i32>("SELECT 1")
            .fetch_one(pool)
            .await
            .map_err(db_err)?;
        Ok(())
    }

    async fn email_taken(&self, email: &str) -> Result<bool, AppError> {
        db::identity::email_taken(self.pool()?, email)
            .await
            .map_err(db_err)
    }

    async fn insert_user(
        &self,
        id: Uuid,
        email: &str,
        password_hash: &str,
        full_name: &str,
        phone: &str,
    ) -> Result<(), AppError> {
        db::identity::insert_user(self.pool()?, id, email, password_hash, full_name, phone)
            .await
            .map_err(db_err)
    }

    async fn load_user(&self, id: Uuid) -> Result<rec::UserRow, AppError> {
        db::identity::load_user(self.pool()?, id)
            .await
            .map(user_row)
            .map_err(db_err)
    }

    async fn find_password_hash(&self, user_id: Uuid) -> Result<Option<String>, AppError> {
        db::identity::find_password_hash(self.pool()?, user_id)
            .await
            .map_err(db_err)
    }

    async fn find_credentials(&self, email: &str) -> Result<Option<(Uuid, String)>, AppError> {
        db::identity::find_credentials(self.pool()?, email)
            .await
            .map_err(db_err)
    }

    async fn list_users(&self) -> Result<Vec<rec::AdminUserResponse>, AppError> {
        let rows = db::identity::list_users(self.pool()?)
            .await
            .map_err(db_err)?;
        Ok(rows
            .into_iter()
            .map(|row| rec::AdminUserResponse {
                id: row.id,
                email: row.email,
                full_name: row.full_name,
                phone: row.phone,
                role: row.role,
                price_tier: row.price_tier,
                is_active: row.is_active,
                created_at: row.created_at,
            })
            .collect())
    }

    async fn apply_phone_tier(&self, user_id: Uuid) -> Result<(), AppError> {
        db::customers::apply_phone_tier(self.pool()?, user_id)
            .await
            .map_err(db_err)
    }

    async fn insert_session(
        &self,
        token_hash: &str,
        user_id: Uuid,
        expires_at: DateTime<Utc>,
    ) -> Result<(), AppError> {
        db::identity::insert_session(self.pool()?, token_hash, user_id, expires_at)
            .await
            .map_err(db_err)
    }

    async fn remove_session(&self, token_hash: &str) -> Result<(), AppError> {
        db::identity::remove_session(self.pool()?, token_hash)
            .await
            .map_err(db_err)
    }

    async fn delete_other_sessions(
        &self,
        user_id: Uuid,
        keep_token_hash: &str,
    ) -> Result<(), AppError> {
        db::identity::delete_other_sessions(self.pool()?, user_id, keep_token_hash)
            .await
            .map_err(db_err)
    }

    async fn session_user(&self, token_hash: &str) -> Result<Option<rec::UserRow>, AppError> {
        Ok(db::identity::session_user(self.pool()?, token_hash)
            .await
            .map_err(db_err)?
            .map(user_row))
    }

    async fn find_reset_user(
        &self,
        email: &str,
    ) -> Result<Option<(Uuid, String, String)>, AppError> {
        db::identity::find_reset_user(self.pool()?, email)
            .await
            .map_err(db_err)
    }

    async fn replace_reset_token(
        &self,
        id: Uuid,
        user_id: Uuid,
        token_hash: &str,
        expires_at: DateTime<Utc>,
    ) -> Result<(), AppError> {
        db::identity::replace_reset_token(self.pool()?, id, user_id, token_hash, expires_at)
            .await
            .map_err(db_err)
    }

    async fn consume_reset_token(&self, token_hash: &str) -> Result<Option<Uuid>, AppError> {
        db::identity::consume_reset_token(self.pool()?, token_hash)
            .await
            .map_err(db_err)
    }

    async fn update_password(&self, user_id: Uuid, hash: &str) -> Result<(), AppError> {
        db::identity::update_password(self.pool()?, user_id, hash)
            .await
            .map_err(db_err)
    }

    async fn delete_user_sessions(&self, user_id: Uuid) -> Result<(), AppError> {
        db::identity::delete_user_sessions(self.pool()?, user_id)
            .await
            .map_err(db_err)
    }

    async fn invalidate_reset_tokens(&self, user_id: Uuid) -> Result<(), AppError> {
        db::identity::invalidate_reset_tokens(self.pool()?, user_id)
            .await
            .map_err(db_err)
    }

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
    ) -> Result<Vec<rec::ProductRow>, AppError> {
        Ok(db::catalog::list_products(
            self.pool()?,
            all_rows,
            category,
            search,
            featured,
            tier,
            limit,
            offset,
        )
        .await
        .map_err(db_err)?
        .into_iter()
        .map(product_row)
        .collect())
    }

    async fn get_product(
        &self,
        id_or_slug: &str,
        tier: Option<&str>,
        all_rows: bool,
    ) -> Result<Option<rec::ProductRow>, AppError> {
        Ok(
            db::catalog::get_product(self.pool()?, id_or_slug, tier, all_rows)
                .await
                .map_err(db_err)?
                .map(product_row),
        )
    }

    async fn create_product(
        &self,
        input: &rec::ProductInput<'_>,
    ) -> Result<rec::ProductRow, AppError> {
        let db_input = db::catalog::ProductInput {
            name_ar: input.name_ar,
            name_en: input.name_en,
            description_ar: input.description_ar,
            description_en: input.description_en,
            details_ar: input.details_ar,
            details_en: input.details_en,
            category: input.category,
            price_usd: input.price_usd,
            discount: input.discount,
            availability: input.availability,
            status: input.status,
            featured: input.featured,
            is_new: input.is_new,
            hues: input.hues,
            images: input.images,
            colors: input.colors.clone(),
            video_url: input.video_url,
            stock: input.stock,
            wholesale_price_usd: input.wholesale_price_usd,
            half_wholesale_price_usd: input.half_wholesale_price_usd,
            visible_to_retail: input.visible_to_retail,
            visible_to_half: input.visible_to_half,
            visible_to_wholesale: input.visible_to_wholesale,
            sku: input.sku,
            barcode: input.barcode,
        };
        db::catalog::create_product(self.pool()?, &db_input)
            .await
            .map(product_row)
            .map_err(db_err)
    }

    async fn update_product(
        &self,
        id: Uuid,
        input: &rec::ProductInput<'_>,
    ) -> Result<Option<rec::ProductRow>, AppError> {
        let db_input = db::catalog::ProductInput {
            name_ar: input.name_ar,
            name_en: input.name_en,
            description_ar: input.description_ar,
            description_en: input.description_en,
            details_ar: input.details_ar,
            details_en: input.details_en,
            category: input.category,
            price_usd: input.price_usd,
            discount: input.discount,
            availability: input.availability,
            status: input.status,
            featured: input.featured,
            is_new: input.is_new,
            hues: input.hues,
            images: input.images,
            colors: input.colors.clone(),
            video_url: input.video_url,
            stock: input.stock,
            wholesale_price_usd: input.wholesale_price_usd,
            half_wholesale_price_usd: input.half_wholesale_price_usd,
            visible_to_retail: input.visible_to_retail,
            visible_to_half: input.visible_to_half,
            visible_to_wholesale: input.visible_to_wholesale,
            sku: input.sku,
            barcode: input.barcode,
        };
        Ok(db::catalog::update_product(self.pool()?, id, &db_input)
            .await
            .map_err(db_err)?
            .map(product_row))
    }

    async fn delete_product(&self, id: Uuid) -> Result<Option<rec::ProductRow>, AppError> {
        Ok(db::catalog::delete_product(self.pool()?, id)
            .await
            .map_err(db_err)?
            .map(product_row))
    }

    async fn list_categories(&self, tier: Option<&str>) -> Result<Vec<rec::CategoryRow>, AppError> {
        Ok(db::catalog::list_categories(self.pool()?, tier)
            .await
            .map_err(db_err)?
            .into_iter()
            .map(category_row)
            .collect())
    }

    async fn upsert_category(
        &self,
        slug: &str,
        input: &rec::CategoryInput<'_>,
    ) -> Result<rec::CategoryRow, AppError> {
        let db_input = db::catalog::CategoryInput {
            name_ar: input.name_ar,
            name_en: input.name_en,
            order: input.order,
            active: input.active,
            image: input.image,
            visible_to_retail: input.visible_to_retail,
            visible_to_half: input.visible_to_half,
            visible_to_wholesale: input.visible_to_wholesale,
        };
        db::catalog::upsert_category(self.pool()?, slug, &db_input)
            .await
            .map(category_row)
            .map_err(db_err)
    }

    async fn delete_category(&self, slug: &str) -> Result<Option<rec::CategoryRow>, AppError> {
        Ok(db::catalog::delete_category(self.pool()?, slug)
            .await
            .map_err(db_err)?
            .map(category_row))
    }

    async fn reorder_categories(
        &self,
        slugs: &[String],
    ) -> Result<Vec<rec::CategoryRow>, AppError> {
        Ok(db::catalog::reorder_categories(self.pool()?, slugs)
            .await
            .map_err(db_err)?
            .into_iter()
            .map(category_row)
            .collect())
    }

    async fn read_rate(&self) -> Result<rec::RateRow, AppError> {
        let row = db::rate::read_rate(self.pool()?).await.map_err(db_err)?;
        Ok(rec::RateRow {
            usd_to_syp: row.usd_to_syp,
            source: row.source,
            mode: row.mode,
            updated_at: row.updated_at,
        })
    }

    async fn save_live_rate(&self, usd_to_syp: f64) -> Result<rec::RateRow, AppError> {
        let row = db::rate::save_live_rate(self.pool()?, usd_to_syp)
            .await
            .map_err(db_err)?;
        Ok(rec::RateRow {
            usd_to_syp: row.usd_to_syp,
            source: row.source,
            mode: row.mode,
            updated_at: row.updated_at,
        })
    }

    async fn save_manual_rate(&self, usd_to_syp: f64) -> Result<rec::RateRow, AppError> {
        let row = db::rate::save_manual_rate(self.pool()?, usd_to_syp)
            .await
            .map_err(db_err)?;
        Ok(rec::RateRow {
            usd_to_syp: row.usd_to_syp,
            source: row.source,
            mode: row.mode,
            updated_at: row.updated_at,
        })
    }

    async fn load_orders(
        &self,
        user_id: Option<Uuid>,
        limit: i64,
        offset: i64,
    ) -> Result<Vec<rec::OrderDto>, AppError> {
        Ok(
            db::orders::load_orders(self.pool()?, user_id, limit, offset)
                .await
                .map_err(db_err)?
                .into_iter()
                .map(order_dto)
                .collect(),
        )
    }

    async fn load_order(&self, no: &str) -> Result<Option<rec::OrderDto>, AppError> {
        Ok(db::orders::load_order(self.pool()?, no)
            .await
            .map_err(db_err)?
            .map(order_dto))
    }

    async fn load_order_by_id(&self, id: Uuid) -> Result<Option<rec::OrderDto>, AppError> {
        Ok(db::orders::load_order_by_id(self.pool()?, id)
            .await
            .map_err(db_err)?
            .map(order_dto))
    }

    async fn load_order_by_idempotency(
        &self,
        user_id: Uuid,
        key: &str,
    ) -> Result<Option<rec::OrderDto>, AppError> {
        Ok(
            db::orders::load_order_by_idempotency(self.pool()?, user_id, key)
                .await
                .map_err(db_err)?
                .map(order_dto),
        )
    }

    async fn set_order_status(&self, no: &str, from: &str, status: &str) -> Result<u64, AppError> {
        db::orders::set_order_status(self.pool()?, no, from, status)
            .await
            .map_err(db_err)
    }

    async fn set_order_payment(&self, no: &str, payment_status: &str) -> Result<u64, AppError> {
        db::orders::set_order_payment(self.pool()?, no, payment_status)
            .await
            .map_err(db_err)
    }

    async fn set_invoice_pdf_token(&self, order_no: &str, token: &str) -> Result<(), AppError> {
        db::orders::set_invoice_pdf_token(self.pool()?, order_no, token)
            .await
            .map_err(db_err)
    }

    async fn mark_invoice_pdf_ready(&self, order_no: &str) -> Result<(), AppError> {
        db::orders::mark_invoice_pdf_ready(self.pool()?, order_no)
            .await
            .map_err(db_err)
    }

    async fn begin_order(&self) -> Result<Box<dyn OrderTx>, AppError> {
        let tx = self.pool()?.begin().await.map_err(db_err)?;
        Ok(Box::new(PgOrderTx { tx }))
    }

    async fn list_tiers(&self) -> Result<Vec<rec::PhoneTier>, AppError> {
        Ok(db::customers::list_tiers(self.pool()?)
            .await
            .map_err(db_err)?
            .into_iter()
            .map(phone_tier)
            .collect())
    }

    async fn tier_for_phone(&self, phone: &str) -> Result<String, AppError> {
        db::customers::tier_for_phone(self.pool()?, phone)
            .await
            .map_err(db_err)
    }

    async fn find_application_by_phone(
        &self,
        phone: &str,
    ) -> Result<Option<rec::MerchantApplicationRow>, AppError> {
        Ok(
            db::customers::find_application_by_phone(self.pool()?, phone)
                .await
                .map_err(db_err)?
                .map(application_row),
        )
    }

    async fn upsert_application(&self, body: &rec::NewApplication<'_>) -> Result<Uuid, AppError> {
        let db_body = db::customers::NewApplication {
            phone: body.phone,
            full_name: body.full_name,
            store_name: body.store_name,
            business_type: body.business_type,
            city: body.city,
            expected_quantity: body.expected_quantity,
            whatsapp: body.whatsapp,
            note: body.note,
        };
        db::customers::upsert_application(self.pool()?, &db_body)
            .await
            .map_err(db_err)
    }

    async fn update_application_store_name(
        &self,
        phone: &str,
        full_name: &str,
        store_name: &str,
    ) -> Result<(), AppError> {
        db::customers::update_application_store_name(self.pool()?, phone, full_name, store_name)
            .await
            .map_err(db_err)
    }

    async fn fetch_application(
        &self,
        id: Uuid,
    ) -> Result<Option<rec::MerchantApplicationRow>, AppError> {
        Ok(db::customers::fetch_application(self.pool()?, id)
            .await
            .map_err(db_err)?
            .map(application_row))
    }

    async fn update_profile(
        &self,
        id: Uuid,
        full_name: Option<&str>,
        phone: Option<&str>,
        display_currency: Option<&str>,
    ) -> Result<(), AppError> {
        db::customers::update_profile(self.pool()?, id, full_name, phone, display_currency)
            .await
            .map_err(db_err)
    }

    async fn list_customers(
        &self,
        limit: i64,
        offset: i64,
    ) -> Result<Vec<rec::CustomerDto>, AppError> {
        Ok(db::customers::list_customers(self.pool()?, limit, offset)
            .await
            .map_err(db_err)?
            .into_iter()
            .map(customer_dto)
            .collect())
    }

    async fn set_phone_tier(&self, phone: &str, tier: &str) -> Result<rec::PhoneTier, AppError> {
        db::customers::set_phone_tier(self.pool()?, phone, tier)
            .await
            .map(phone_tier)
            .map_err(db_err)
    }

    async fn set_user_tier(
        &self,
        id: Uuid,
        tier: &str,
    ) -> Result<Option<rec::CustomerDto>, AppError> {
        Ok(db::customers::set_user_tier(self.pool()?, id, tier)
            .await
            .map_err(db_err)?
            .map(customer_dto))
    }

    async fn list_applications(&self) -> Result<Vec<rec::MerchantApplicationRow>, AppError> {
        Ok(db::customers::list_applications(self.pool()?)
            .await
            .map_err(db_err)?
            .into_iter()
            .map(application_row)
            .collect())
    }

    async fn reject_application(
        &self,
        id: Uuid,
        reason: &str,
    ) -> Result<Option<rec::MerchantApplicationRow>, AppError> {
        Ok(db::customers::reject_application(self.pool()?, id, reason)
            .await
            .map_err(db_err)?
            .map(application_row))
    }

    async fn marketer_phone_taken(&self, phone: &str) -> Result<bool, AppError> {
        db::marketers::marketer_phone_taken(self.pool()?, phone)
            .await
            .map_err(db_err)
    }

    async fn account_taken(&self, email: &str) -> Result<bool, AppError> {
        db::marketers::account_taken(self.pool()?, email)
            .await
            .map_err(db_err)
    }

    async fn default_rates(&self) -> Result<(f64, f64), AppError> {
        db::marketers::default_rates(self.pool()?)
            .await
            .map_err(db_err)
    }

    async fn convert_customer_to_marketer(
        &self,
        input: &rec::ConvertMarketer<'_>,
        discount_pct: f64,
        commission_pct: f64,
    ) -> Result<bool, AppError> {
        let db_input = db::marketers::ConvertMarketer {
            user_id: input.user_id,
            instagram: input.instagram,
            whatsapp: input.whatsapp,
            note: input.note,
            channels: input.channels,
            profile_link: input.profile_link,
            payout_methods: input.payout_methods,
            payout_fav: input.payout_fav,
        };
        db::marketers::convert_customer_to_marketer(
            self.pool()?,
            &db_input,
            discount_pct,
            commission_pct,
        )
        .await
        .map_err(db_err)
    }

    async fn find_marketer_login(&self, email: &str) -> Result<Option<(Uuid, String)>, AppError> {
        db::marketers::find_marketer_login(self.pool()?, email)
            .await
            .map_err(db_err)
    }

    async fn load_marketer_me(&self, id: Uuid) -> Result<Option<rec::MarketerMe>, AppError> {
        Ok(db::marketers::load_me(self.pool()?, id)
            .await
            .map_err(db_err)?
            .map(marketer_me))
    }

    async fn load_marketer_shop(&self, id: Uuid) -> Result<Option<rec::MarketerShop>, AppError> {
        Ok(db::marketers::load_shop(self.pool()?, id)
            .await
            .map_err(db_err)?
            .map(
                |(status, personal_discount_pct, personal_discount_enabled)| rec::MarketerShop {
                    status,
                    personal_discount_pct,
                    personal_discount_enabled,
                },
            ))
    }

    async fn marketer_code_lookup(&self, code: &str) -> Result<Option<rec::CodeLookup>, AppError> {
        Ok(db::marketers::code_lookup(self.pool()?, code)
            .await
            .map_err(db_err)?
            .map(|row| rec::CodeLookup {
                code: row.code,
                customer_discount_pct: row.customer_discount_pct,
                status: row.status,
                user_active: row.user_active,
                code_active: row.code_active,
                code_starts_at: row.code_starts_at,
                code_ends_at: row.code_ends_at,
            }))
    }

    async fn list_marketers(
        &self,
        limit: i64,
        offset: i64,
    ) -> Result<Vec<rec::MarketerAdminRow>, AppError> {
        Ok(db::marketers::list_marketers(self.pool()?, limit, offset)
            .await
            .map_err(db_err)?
            .into_iter()
            .map(admin_marketer)
            .collect())
    }

    async fn marketer_detail(
        &self,
        id: Uuid,
    ) -> Result<Option<rec::MarketerAdminDetail>, AppError> {
        Ok(db::marketers::marketer_detail(self.pool()?, id)
            .await
            .map_err(db_err)?
            .map(|row| rec::MarketerAdminDetail {
                marketer: admin_marketer(row.marketer),
                orders: row
                    .orders
                    .into_iter()
                    .map(|item| rec::MarketerAdminOrder {
                        no: item.no,
                        created_at: item.created_at,
                        status: item.status,
                        customer_name: item.customer_name,
                        total_usd: item.total_usd,
                        coupon_discount_usd: item.coupon_discount_usd,
                        commission_usd: item.commission_usd,
                        commission_status: item.commission_status,
                        commission_paid_at: item.commission_paid_at,
                    })
                    .collect(),
            }))
    }

    async fn save_marketer_defaults(
        &self,
        discount: f64,
        commission: f64,
    ) -> Result<rec::DefaultsDto, AppError> {
        let row = db::marketers::save_defaults(self.pool()?, discount, commission)
            .await
            .map_err(db_err)?;
        Ok(rec::DefaultsDto {
            customer_discount_pct: row.customer_discount_pct,
            commission_pct: row.commission_pct,
        })
    }

    async fn ensure_marketer(&self, id: Uuid) -> Result<bool, AppError> {
        db::marketers::ensure_marketer(self.pool()?, id)
            .await
            .map_err(db_err)
    }

    async fn marketer_code_taken(&self, code: &str, owner: Uuid) -> Result<bool, AppError> {
        db::marketers::code_taken(self.pool()?, code, owner)
            .await
            .map_err(db_err)
    }

    async fn approve_marketer(&self, id: Uuid, rates: &rec::MarketerRates) -> Result<(), AppError> {
        db::marketers::approve(self.pool()?, id, &rate_write(rates))
            .await
            .map_err(db_err)
    }

    async fn reject_marketer(&self, id: Uuid) -> Result<bool, AppError> {
        db::marketers::reject(self.pool()?, id)
            .await
            .map_err(db_err)
    }

    async fn set_marketer_status(&self, id: Uuid, status: &str) -> Result<bool, AppError> {
        db::marketers::set_status(self.pool()?, id, status)
            .await
            .map_err(db_err)
    }

    async fn update_marketer_rates(
        &self,
        id: Uuid,
        rates: &rec::MarketerRates,
    ) -> Result<(), AppError> {
        db::marketers::update_rates(self.pool()?, id, &rate_write(rates))
            .await
            .map_err(db_err)
    }

    async fn pay_commissions(&self, id: Uuid, orders: &[String]) -> Result<u64, AppError> {
        db::marketers::pay_commissions(self.pool()?, id, orders)
            .await
            .map_err(db_err)
    }

    async fn list_banners(&self, active_only: bool) -> Result<Vec<rec::BannerRow>, AppError> {
        Ok(db::home::list_banners(self.pool()?, active_only)
            .await
            .map_err(db_err)?
            .into_iter()
            .map(banner_row)
            .collect())
    }

    async fn get_banner(&self, id: &str) -> Result<Option<rec::BannerRow>, AppError> {
        Ok(db::home::get_banner(self.pool()?, id)
            .await
            .map_err(db_err)?
            .map(banner_row))
    }

    async fn next_banner_sort(&self) -> Result<i32, AppError> {
        db::home::next_sort_order(self.pool()?)
            .await
            .map_err(db_err)
    }

    async fn insert_banner(&self, row: &rec::BannerRow) -> Result<(), AppError> {
        db::home::insert_banner(self.pool()?, &db_banner(row))
            .await
            .map_err(db_err)
    }

    async fn update_banner(&self, row: &rec::BannerRow) -> Result<(), AppError> {
        db::home::update_banner(self.pool()?, &db_banner(row))
            .await
            .map_err(db_err)?;
        Ok(())
    }

    async fn delete_banner(&self, id: &str) -> Result<u64, AppError> {
        db::home::delete_banner(self.pool()?, id)
            .await
            .map_err(db_err)
    }

    async fn set_banner_active(&self, id: &str, active: bool) -> Result<u64, AppError> {
        db::home::set_banner_active(self.pool()?, id, active)
            .await
            .map_err(db_err)
    }

    async fn set_banner_sort(&self, id: &str, sort_order: i32) -> Result<(), AppError> {
        db::home::set_sort_order(self.pool()?, id, sort_order)
            .await
            .map_err(db_err)
    }

    async fn read_sections(&self) -> Result<rec::HomeSectionsDto, AppError> {
        let row = db::home::read_sections(self.pool()?)
            .await
            .map_err(db_err)?;
        Ok(rec::HomeSectionsDto {
            hero: row.hero,
            categories: row.categories,
            featured: row.featured,
            offers: row.offers,
            new_arrivals: row.new_arrivals,
            about: row.about,
        })
    }

    async fn save_sections(&self, sections: &rec::HomeSectionsDto) -> Result<(), AppError> {
        let row = db::home::HomeSectionsDto {
            hero: sections.hero,
            categories: sections.categories,
            featured: sections.featured,
            offers: sections.offers,
            new_arrivals: sections.new_arrivals,
            about: sections.about,
        };
        db::home::save_sections(self.pool()?, &row)
            .await
            .map_err(db_err)
    }

    async fn list_delivery_cities(
        &self,
        active_only: bool,
    ) -> Result<Vec<rec::DeliveryCityDto>, AppError> {
        Ok(db::cities::list(self.pool()?, active_only)
            .await
            .map_err(db_err)?
            .into_iter()
            .map(city_dto)
            .collect())
    }

    async fn save_delivery_city(
        &self,
        id: Option<Uuid>,
        name: &str,
        shipping_usd: f64,
        active: bool,
    ) -> Result<rec::DeliveryCityDto, AppError> {
        let row = match id {
            Some(id) => db::cities::update(self.pool()?, id, name, shipping_usd, active)
                .await
                .map_err(db_err)?
                .ok_or_else(|| AppError::not_found("City not found"))?,
            None => db::cities::insert(self.pool()?, name, shipping_usd, active)
                .await
                .map_err(|err| match &err {
                    sqlx::Error::Database(db) if db.code().as_deref() == Some("23505") => {
                        AppError::validation_field(
                            "name",
                            "A city with this name already exists",
                            "توجد مدينة بهذا الاسم",
                        )
                    }
                    _ => db_err(err),
                })?,
        };
        Ok(city_dto(row))
    }

    async fn delete_delivery_city(&self, id: Uuid) -> Result<bool, AppError> {
        db::cities::delete(self.pool()?, id).await.map_err(db_err)
    }

    async fn delivery_city_shipping(&self, name: &str) -> Result<Option<f64>, AppError> {
        db::cities::find_shipping_by_name(self.pool()?, name)
            .await
            .map_err(db_err)
    }

    async fn read_branding(&self) -> Result<rec::BrandingDto, AppError> {
        let row = db::settings::read_branding(self.pool()?)
            .await
            .map_err(db_err)?;
        Ok(rec::BrandingDto {
            store_name: row.store_name,
            logo_url: row.logo_url,
            whatsapp: row.whatsapp,
        })
    }

    async fn saved_whatsapp(&self) -> Result<Option<String>, AppError> {
        db::settings::saved_whatsapp(self.pool()?)
            .await
            .map_err(db_err)
    }

    async fn save_branding(
        &self,
        store_name: &str,
        logo_url: Option<&str>,
        whatsapp: &str,
    ) -> Result<rec::BrandingDto, AppError> {
        let row = db::settings::save_branding(self.pool()?, store_name, logo_url, whatsapp)
            .await
            .map_err(db_err)?;
        Ok(rec::BrandingDto {
            store_name: row.store_name,
            logo_url: row.logo_url,
            whatsapp: row.whatsapp,
        })
    }

    async fn list_media(&self) -> Result<rec::MediaListResponse, AppError> {
        let row = db::media::list_media(self.pool()?).await.map_err(db_err)?;
        Ok(rec::MediaListResponse {
            items: row.items.into_iter().map(media_row).collect(),
            quota: rec::QuotaDto {
                used_bytes: row.quota.used_bytes,
                total_bytes: row.quota.total_bytes,
                file_count: row.quota.file_count,
            },
        })
    }

    async fn fetch_media(&self, id: Uuid) -> Result<Option<rec::MediaRow>, AppError> {
        Ok(db::media::fetch_media(self.pool()?, id)
            .await
            .map_err(db_err)?
            .map(media_row))
    }

    async fn delete_media(&self, id: Uuid) -> Result<(), AppError> {
        db::media::delete_media(self.pool()?, id)
            .await
            .map_err(db_err)
    }

    async fn begin_media_quota(&self) -> Result<Box<dyn MediaQuotaTx>, AppError> {
        let tx = db::media::begin_quota_lock(self.pool()?)
            .await
            .map_err(db_err)?;
        Ok(Box::new(PgMediaTx { tx }))
    }

    async fn list_notifications(&self) -> Result<rec::NotificationListDto, AppError> {
        db::notifications::list_notifications(self.pool()?)
            .await
            .map(notification_list)
            .map_err(db_err)
    }

    async fn notification_summary(&self) -> Result<rec::NotificationSummaryDto, AppError> {
        db::notifications::summary(self.pool()?)
            .await
            .map(notification_summary)
            .map_err(db_err)
    }

    async fn mark_notifications_read(
        &self,
        ids: &[Uuid],
    ) -> Result<rec::NotificationSummaryDto, AppError> {
        db::notifications::mark_read(self.pool()?, ids)
            .await
            .map(notification_summary)
            .map_err(db_err)
    }

    async fn delete_notification(&self, id: Uuid) -> Result<(), AppError> {
        db::notifications::delete_notification(self.pool()?, id)
            .await
            .map_err(db_err)
    }
}

#[async_trait]
impl OrderTx for PgOrderTx {
    async fn find_product(&mut self, key: &str) -> Result<Option<rec::ProductPick>, AppError> {
        Ok(db::orders::find_product(&mut self.tx, key)
            .await
            .map_err(db_err)?
            .map(product_pick))
    }

    async fn find_category_visibility(
        &mut self,
        slug: &str,
    ) -> Result<Option<(bool, bool, bool, bool)>, AppError> {
        db::orders::find_category_visibility(&mut self.tx, slug)
            .await
            .map_err(db_err)
    }

    async fn find_marketer_by_code(
        &mut self,
        code: &str,
    ) -> Result<Option<rec::MarketerCode>, AppError> {
        Ok(db::orders::find_marketer_by_code(&mut self.tx, code)
            .await
            .map_err(db_err)?
            .map(|row| rec::MarketerCode {
                user_id: row.user_id,
                phone: row.phone,
                customer_discount_pct: row.customer_discount_pct,
                commission_pct: row.commission_pct,
                status: row.status,
                code_active: row.code_active,
                code_starts_at: row.code_starts_at,
                code_ends_at: row.code_ends_at,
            }))
    }

    async fn next_order_sequence(&mut self) -> Result<i64, AppError> {
        db::orders::next_order_sequence(&mut self.tx)
            .await
            .map_err(db_err)
    }

    async fn insert_order(&mut self, id: Uuid, order: &rec::NewOrder<'_>) -> Result<(), AppError> {
        let db_order = db::orders::NewOrder {
            order_no: order.order_no,
            user_id: order.user_id,
            customer_name: order.customer_name,
            customer_phone: order.customer_phone,
            city: order.city,
            address: order.address,
            note: order.note,
            total_usd: order.total_usd,
            shipping_usd: order.shipping_usd,
            coupon_code: order.coupon_code,
            coupon_discount_usd: order.coupon_discount_usd,
            personal_discount_pct: order.personal_discount_pct,
            personal_discount_usd: order.personal_discount_usd,
            marketer_id: order.marketer_id,
            commission_pct: order.commission_pct,
            commission_usd: order.commission_usd,
            commission_status: order.commission_status,
            invoice_pdf_token: order.invoice_pdf_token,
            payment_currency: order.payment_currency,
            payment_rate: order.payment_rate,
            idempotency_key: order.idempotency_key,
        };
        db::orders::insert_order(&mut self.tx, id, &db_order)
            .await
            .map_err(|err| match &err {
                sqlx::Error::Database(db)
                    if db.code().as_deref() == Some("23505") && order.idempotency_key.is_some() =>
                {
                    AppError::Conflict("Duplicate idempotency key".into())
                }
                _ => db_err(err),
            })
    }

    async fn insert_order_item(
        &mut self,
        order_id: Uuid,
        line: &rec::OrderLineDto,
    ) -> Result<(), AppError> {
        db::orders::insert_order_item(&mut self.tx, order_id, &db_order_line(line))
            .await
            .map_err(db_err)
    }

    async fn push_notification(
        &mut self,
        kind: &str,
        title_ar: &str,
        title_en: &str,
        body_ar: &str,
        body_en: &str,
        link: &str,
    ) -> Result<(), AppError> {
        db::notifications::push(
            &mut self.tx,
            kind,
            title_ar,
            title_en,
            body_ar,
            body_en,
            link,
        )
        .await
        .map_err(db_err)
    }

    async fn commit(self: Box<Self>) -> Result<(), AppError> {
        self.tx.commit().await.map_err(db_err)
    }
}

#[async_trait]
impl MediaQuotaTx for PgMediaTx {
    async fn used_bytes(&mut self) -> Result<i64, AppError> {
        db::media::used_bytes_in(&mut self.tx).await.map_err(db_err)
    }

    async fn insert_media(&mut self, item: &rec::NewMedia<'_>) -> Result<rec::MediaRow, AppError> {
        let db_item = db::media::NewMedia {
            id: item.id,
            url: item.url,
            file_name: item.file_name,
            original_name: item.original_name,
            mime: item.mime,
            kind: item.kind,
            size_bytes: item.size_bytes,
        };
        db::media::insert_media_in(&mut self.tx, &db_item)
            .await
            .map(media_row)
            .map_err(db_err)
    }

    async fn commit(self: Box<Self>) -> Result<(), AppError> {
        self.tx.commit().await.map_err(db_err)
    }
}
