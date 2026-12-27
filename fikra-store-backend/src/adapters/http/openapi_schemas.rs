//! Named OpenAPI schemas that match the live JSON field names.

use serde_json::{Map, Value, json};

pub fn error_schema() -> Value {
    json!({
        "type": "object",
        "required": ["success", "error", "messages", "field_errors"],
        "properties": {
            "success": { "type": "boolean", "enum": [false] },
            "error": { "type": "string" },
            "code": { "type": "string" },
            "messages": {
                "type": "object",
                "required": ["ar", "en"],
                "properties": {
                    "ar": { "type": "string" },
                    "en": { "type": "string" }
                }
            },
            "field_errors": { "type": "object" }
        }
    })
}

fn string() -> Value {
    json!({ "type": "string" })
}

fn number() -> Value {
    json!({ "type": "number" })
}

fn integer() -> Value {
    json!({ "type": "integer" })
}

fn boolean() -> Value {
    json!({ "type": "boolean" })
}

fn array(items: Value) -> Value {
    json!({ "type": "array", "items": items })
}

fn nullable(schema: Value) -> Value {
    json!({ "nullable": true, "allOf": [schema] })
}

fn refer(name: &str) -> Value {
    json!({ "$ref": format!("#/components/schemas/{name}") })
}

fn object(required: &[&str], properties: &[(&str, Value)]) -> Value {
    let mut props = Map::new();
    for (name, schema) in properties {
        props.insert((*name).to_string(), schema.clone());
    }
    json!({
        "type": "object",
        "required": required,
        "properties": props
    })
}

pub fn component_schemas() -> Map<String, Value> {
    let mut schemas = Map::new();
    let entries = [
        ("ErrorEnvelope", error_schema()),
        (
            "Localized",
            object(&["ar", "en"], &[("ar", string()), ("en", string())]),
        ),
        ("HomeLocalized", object(&["ar"], &[("ar", string())])),
        (
            "SuccessFlag",
            object(&["success"], &[("success", boolean())]),
        ),
        (
            "User",
            object(
                &[
                    "id",
                    "email",
                    "fullName",
                    "phone",
                    "role",
                    "isActive",
                    "priceTier",
                    "displayCurrency",
                ],
                &[
                    ("id", string()),
                    ("email", string()),
                    ("fullName", string()),
                    ("phone", string()),
                    ("role", string()),
                    ("isActive", boolean()),
                    ("priceTier", string()),
                    ("displayCurrency", string()),
                ],
            ),
        ),
        (
            "AuthResponse",
            object(
                &["success", "user"],
                &[
                    ("success", boolean()),
                    ("user", refer("User")),
                    ("token", string()),
                ],
            ),
        ),
        (
            "RegisterRequest",
            object(
                &["email", "password", "full_name", "phone"],
                &[
                    ("email", string()),
                    ("password", string()),
                    ("full_name", string()),
                    ("phone", string()),
                    ("remember", boolean()),
                    ("client_mode", string()),
                ],
            ),
        ),
        (
            "LoginRequest",
            object(
                &["email", "password"],
                &[
                    ("email", string()),
                    ("password", string()),
                    ("remember", boolean()),
                    ("client_mode", string()),
                ],
            ),
        ),
        (
            "ForgotPasswordRequest",
            object(&["email"], &[("email", string())]),
        ),
        (
            "ForgotPasswordResponse",
            object(
                &["success"],
                &[("success", boolean()), ("resetUrl", string())],
            ),
        ),
        (
            "ResetPasswordRequest",
            object(
                &["token", "password"],
                &[("token", string()), ("password", string())],
            ),
        ),
        (
            "AdminUser",
            object(
                &[
                    "id",
                    "email",
                    "fullName",
                    "phone",
                    "role",
                    "priceTier",
                    "isActive",
                    "createdAt",
                ],
                &[
                    ("id", string()),
                    ("email", string()),
                    ("fullName", string()),
                    ("phone", string()),
                    ("role", string()),
                    ("priceTier", string()),
                    ("isActive", boolean()),
                    ("createdAt", string()),
                ],
            ),
        ),
        (
            "Discount",
            object(
                &["type", "value"],
                &[("type", string()), ("value", number())],
            ),
        ),
        (
            "ProductColor",
            object(
                &["id", "name"],
                &[
                    ("id", string()),
                    ("name", string()),
                    ("hex", nullable(string())),
                    ("image", nullable(string())),
                ],
            ),
        ),
        (
            "Product",
            object(
                &[
                    "id",
                    "slug",
                    "name",
                    "description",
                    "details",
                    "category",
                    "priceUsd",
                    "visibleToRetail",
                    "visibleToHalf",
                    "visibleToWholesale",
                    "discount",
                    "availability",
                    "status",
                    "featured",
                    "isNew",
                    "hues",
                    "imageUrl",
                    "images",
                    "colors",
                    "videoUrl",
                    "stock",
                    "sku",
                    "barcode",
                    "createdAt",
                    "updatedAt",
                ],
                &[
                    ("id", string()),
                    ("slug", string()),
                    ("name", refer("Localized")),
                    ("description", refer("Localized")),
                    ("details", refer("Localized")),
                    ("category", string()),
                    ("priceUsd", number()),
                    ("wholesalePriceUsd", number()),
                    ("halfWholesalePriceUsd", number()),
                    ("visibleToRetail", boolean()),
                    ("visibleToHalf", boolean()),
                    ("visibleToWholesale", boolean()),
                    ("discount", nullable(refer("Discount"))),
                    ("availability", string()),
                    ("status", string()),
                    ("featured", boolean()),
                    ("isNew", boolean()),
                    ("hues", array(integer())),
                    ("imageUrl", string()),
                    ("images", array(string())),
                    ("colors", array(refer("ProductColor"))),
                    ("videoUrl", nullable(string())),
                    ("stock", integer()),
                    ("sku", nullable(string())),
                    ("barcode", nullable(string())),
                    ("createdAt", string()),
                    ("updatedAt", string()),
                ],
            ),
        ),
        (
            "SaveProductRequest",
            object(
                &["name_ar", "name_en", "category", "price_usd"],
                &[
                    ("name_ar", string()),
                    ("name_en", string()),
                    ("category", string()),
                    ("price_usd", number()),
                    ("wholesale_price_usd", number()),
                    ("half_wholesale_price_usd", number()),
                    ("visible_to_retail", boolean()),
                    ("visible_to_half", boolean()),
                    ("visible_to_wholesale", boolean()),
                    ("description_ar", string()),
                    ("description_en", string()),
                    ("details_ar", string()),
                    ("details_en", string()),
                    ("stock", integer()),
                    ("hues", array(integer())),
                    ("images", array(string())),
                    ("colors", array(refer("ProductColor"))),
                    ("video_url", string()),
                    ("discount", refer("Discount")),
                    ("availability", string()),
                    ("status", string()),
                    ("featured", boolean()),
                    ("is_new", boolean()),
                    ("sku", string()),
                    ("barcode", string()),
                ],
            ),
        ),
        (
            "Category",
            object(
                &[
                    "slug",
                    "name",
                    "active",
                    "order",
                    "image",
                    "visibleToRetail",
                    "visibleToHalf",
                    "visibleToWholesale",
                ],
                &[
                    ("slug", string()),
                    ("name", refer("Localized")),
                    ("active", boolean()),
                    ("order", integer()),
                    ("image", string()),
                    ("visibleToRetail", boolean()),
                    ("visibleToHalf", boolean()),
                    ("visibleToWholesale", boolean()),
                ],
            ),
        ),
        (
            "SaveCategoryRequest",
            object(
                &["name_ar", "name_en"],
                &[
                    ("name_ar", string()),
                    ("name_en", string()),
                    ("active", boolean()),
                    ("image", string()),
                    ("order", integer()),
                    ("visible_to_retail", boolean()),
                    ("visible_to_half", boolean()),
                    ("visible_to_wholesale", boolean()),
                ],
            ),
        ),
        (
            "ReorderCategoriesRequest",
            object(&["slugs"], &[("slugs", array(string()))]),
        ),
        (
            "Branding",
            object(
                &["storeName", "logoUrl", "whatsapp"],
                &[
                    ("storeName", string()),
                    ("logoUrl", nullable(string())),
                    ("whatsapp", string()),
                ],
            ),
        ),
        (
            "BrandingWrite",
            object(
                &["store_name"],
                &[
                    ("store_name", string()),
                    ("logo_url", nullable(string())),
                    ("whatsapp", string()),
                ],
            ),
        ),
        (
            "Rate",
            object(
                &["usdToSyp", "source", "mode", "updatedAt"],
                &[
                    ("usdToSyp", number()),
                    ("source", string()),
                    ("mode", string()),
                    ("updatedAt", string()),
                ],
            ),
        ),
        (
            "RateWrite",
            object(&["mode"], &[("mode", string()), ("usdToSyp", number())]),
        ),
        (
            "Banner",
            object(
                &[
                    "id",
                    "titleKey",
                    "bodyKey",
                    "hue",
                    "active",
                    "href",
                    "sortOrder",
                ],
                &[
                    ("id", string()),
                    ("titleKey", string()),
                    ("bodyKey", string()),
                    ("title", refer("HomeLocalized")),
                    ("body", refer("HomeLocalized")),
                    ("hue", integer()),
                    ("active", boolean()),
                    ("href", string()),
                    ("image", string()),
                    ("sortOrder", integer()),
                ],
            ),
        ),
        (
            "HomeSections",
            object(
                &["hero", "categories", "featured", "offers", "new", "about"],
                &[
                    ("hero", boolean()),
                    ("categories", boolean()),
                    ("featured", boolean()),
                    ("offers", boolean()),
                    ("new", boolean()),
                    ("about", boolean()),
                ],
            ),
        ),
        (
            "HomePayload",
            object(
                &["banners", "sections"],
                &[
                    ("banners", array(refer("Banner"))),
                    ("sections", refer("HomeSections")),
                ],
            ),
        ),
        (
            "BannerWrite",
            object(
                &["href"],
                &[
                    ("id", string()),
                    ("titleKey", string()),
                    ("bodyKey", string()),
                    ("title", refer("HomeLocalized")),
                    ("body", refer("HomeLocalized")),
                    ("hue", integer()),
                    ("active", boolean()),
                    ("href", string()),
                    ("image", string()),
                ],
            ),
        ),
        (
            "ReorderBannersRequest",
            object(&["ids"], &[("ids", array(string()))]),
        ),
        (
            "BannerActiveWrite",
            object(&["active"], &[("active", boolean())]),
        ),
        (
            "OrderLine",
            object(
                &["productId", "name", "unitUsd", "qty", "discountPct"],
                &[
                    ("productId", string()),
                    ("name", refer("Localized")),
                    ("unitUsd", number()),
                    ("qty", integer()),
                    ("discountPct", integer()),
                ],
            ),
        ),
        (
            "Order",
            object(
                &[
                    "id",
                    "no",
                    "customerId",
                    "customerName",
                    "customerPhone",
                    "city",
                    "address",
                    "note",
                    "lines",
                    "status",
                    "paymentStatus",
                    "paymentCurrency",
                    "paymentRate",
                    "paymentMethod",
                    "totalUsd",
                    "couponCode",
                    "couponDiscountUsd",
                    "personalDiscountPct",
                    "personalDiscountUsd",
                    "marketerId",
                    "marketerName",
                    "commissionPct",
                    "commissionUsd",
                    "commissionStatus",
                    "createdAt",
                    "invoicePdfToken",
                    "invoicePdfReady",
                ],
                &[
                    ("id", string()),
                    ("no", string()),
                    ("customerId", nullable(string())),
                    ("customerName", string()),
                    ("customerPhone", string()),
                    ("city", string()),
                    ("address", string()),
                    ("note", string()),
                    ("lines", array(refer("OrderLine"))),
                    ("status", string()),
                    ("paymentStatus", string()),
                    ("paymentCurrency", string()),
                    ("paymentRate", number()),
                    ("paymentMethod", string()),
                    ("totalUsd", number()),
                    ("couponCode", nullable(string())),
                    ("couponDiscountUsd", number()),
                    ("personalDiscountPct", number()),
                    ("personalDiscountUsd", number()),
                    ("marketerId", nullable(string())),
                    ("marketerName", nullable(string())),
                    ("commissionPct", number()),
                    ("commissionUsd", number()),
                    ("commissionStatus", string()),
                    ("createdAt", string()),
                    ("invoicePdfToken", nullable(string())),
                    ("invoicePdfReady", boolean()),
                ],
            ),
        ),
        (
            "CreateOrderItem",
            object(
                &["product_id", "qty"],
                &[("product_id", string()), ("qty", integer())],
            ),
        ),
        (
            "CreateOrderRequest",
            object(
                &["items", "name", "phone", "city", "address"],
                &[
                    ("items", array(refer("CreateOrderItem"))),
                    ("name", string()),
                    ("phone", string()),
                    ("city", string()),
                    ("address", string()),
                    ("note", string()),
                    ("discount_code", string()),
                    ("expected_total", number()),
                    ("payment_currency", string()),
                ],
            ),
        ),
        (
            "StatusRequest",
            object(&["status"], &[("status", string())]),
        ),
        (
            "WhatsAppPdfRequest",
            object(
                &["pdf_base64"],
                &[
                    ("pdf_base64", string()),
                    ("file_name", string()),
                    ("message", string()),
                ],
            ),
        ),
        (
            "WhatsAppPdfResult",
            object(
                &["sent", "configured"],
                &[
                    ("sent", boolean()),
                    ("configured", boolean()),
                    ("error", string()),
                ],
            ),
        ),
        (
            "UpdateProfileRequest",
            object(
                &[],
                &[
                    ("full_name", string()),
                    ("phone", string()),
                    ("display_currency", string()),
                    ("displayCurrency", string()),
                ],
            ),
        ),
        ("TierResponse", object(&["tier"], &[("tier", string())])),
        (
            "MerchantApplicationRequest",
            object(
                &["phone", "store_name"],
                &[
                    ("phone", string()),
                    ("full_name", string()),
                    ("store_name", string()),
                    ("business_type", string()),
                    ("city", string()),
                    ("expected_quantity", string()),
                    ("whatsapp", string()),
                    ("note", string()),
                ],
            ),
        ),
        (
            "MerchantApplication",
            object(
                &[
                    "id",
                    "phone",
                    "fullName",
                    "storeName",
                    "businessType",
                    "city",
                    "expectedQuantity",
                    "whatsapp",
                    "note",
                    "status",
                    "rejectionReason",
                    "createdAt",
                    "updatedAt",
                    "priceTier",
                ],
                &[
                    ("id", string()),
                    ("phone", string()),
                    ("fullName", string()),
                    ("storeName", string()),
                    ("businessType", string()),
                    ("city", string()),
                    ("expectedQuantity", string()),
                    ("whatsapp", string()),
                    ("note", string()),
                    ("status", string()),
                    ("rejectionReason", string()),
                    ("createdAt", string()),
                    ("updatedAt", string()),
                    ("priceTier", string()),
                ],
            ),
        ),
        (
            "MerchantApplicationState",
            object(
                &["application", "priceTier"],
                &[
                    ("application", nullable(refer("MerchantApplication"))),
                    ("priceTier", string()),
                ],
            ),
        ),
        (
            "Customer",
            object(
                &[
                    "id",
                    "email",
                    "fullName",
                    "phone",
                    "role",
                    "priceTier",
                    "isActive",
                    "createdAt",
                ],
                &[
                    ("id", string()),
                    ("email", string()),
                    ("fullName", string()),
                    ("phone", string()),
                    ("role", string()),
                    ("priceTier", string()),
                    ("isActive", boolean()),
                    ("createdAt", string()),
                ],
            ),
        ),
        (
            "PhoneTier",
            object(
                &["phone", "tier"],
                &[("phone", string()), ("tier", string())],
            ),
        ),
        ("TierRequest", object(&["tier"], &[("tier", string())])),
        (
            "RejectApplicationRequest",
            object(&[], &[("reason", string())]),
        ),
        (
            "PayoutMethod",
            object(
                &["k", "details"],
                &[
                    ("k", string()),
                    ("details", object(&[], &[("number", string())])),
                ],
            ),
        ),
        (
            "MarketerApplyRequest",
            object(
                &[],
                &[
                    ("channels", array(string())),
                    ("link", string()),
                    (
                        "links",
                        json!({ "type": "object", "additionalProperties": { "type": "string" } }),
                    ),
                    ("note", string()),
                    ("methods", array(refer("PayoutMethod"))),
                    ("fav", string()),
                    ("agree", boolean()),
                ],
            ),
        ),
        (
            "MarketerStats",
            object(
                &[
                    "ordersCount",
                    "ordersTotalUsd",
                    "pendingUsd",
                    "earnedUsd",
                    "paidUsd",
                ],
                &[
                    ("ordersCount", integer()),
                    ("ordersTotalUsd", number()),
                    ("pendingUsd", number()),
                    ("earnedUsd", number()),
                    ("paidUsd", number()),
                ],
            ),
        ),
        (
            "MarketerOrder",
            object(
                &[
                    "no",
                    "createdAt",
                    "status",
                    "totalUsd",
                    "couponDiscountUsd",
                    "commissionUsd",
                    "commissionStatus",
                ],
                &[
                    ("no", string()),
                    ("createdAt", string()),
                    ("status", string()),
                    ("totalUsd", number()),
                    ("couponDiscountUsd", number()),
                    ("commissionUsd", number()),
                    ("commissionStatus", string()),
                ],
            ),
        ),
        (
            "MarketerMe",
            object(
                &[
                    "id",
                    "fullName",
                    "phone",
                    "code",
                    "status",
                    "customerDiscountPct",
                    "commissionPct",
                    "personalDiscountPct",
                    "personalDiscountEnabled",
                    "codeActive",
                    "codeStartsAt",
                    "codeEndsAt",
                    "createdAt",
                    "stats",
                    "orders",
                ],
                &[
                    ("id", string()),
                    ("fullName", string()),
                    ("phone", string()),
                    ("code", string()),
                    ("status", string()),
                    ("customerDiscountPct", number()),
                    ("commissionPct", number()),
                    ("personalDiscountPct", number()),
                    ("personalDiscountEnabled", boolean()),
                    ("codeActive", boolean()),
                    ("codeStartsAt", nullable(string())),
                    ("codeEndsAt", nullable(string())),
                    ("createdAt", string()),
                    ("stats", refer("MarketerStats")),
                    ("orders", array(refer("MarketerOrder"))),
                    ("token", string()),
                ],
            ),
        ),
        (
            "CodeInfo",
            object(
                &["code", "customerDiscountPct"],
                &[("code", string()), ("customerDiscountPct", number())],
            ),
        ),
        (
            "MarketerAdmin",
            object(
                &[
                    "id",
                    "fullName",
                    "phone",
                    "code",
                    "status",
                    "customerDiscountPct",
                    "commissionPct",
                    "personalDiscountPct",
                    "personalDiscountEnabled",
                    "codeActive",
                    "codeStartsAt",
                    "codeEndsAt",
                    "instagram",
                    "whatsapp",
                    "note",
                    "channels",
                    "profileLink",
                    "payoutMethods",
                    "payoutFav",
                    "createdAt",
                    "ordersCount",
                    "ordersTotalUsd",
                    "pendingUsd",
                    "earnedUsd",
                    "paidUsd",
                ],
                &[
                    ("id", string()),
                    ("fullName", string()),
                    ("phone", string()),
                    ("code", string()),
                    ("status", string()),
                    ("customerDiscountPct", number()),
                    ("commissionPct", number()),
                    ("personalDiscountPct", number()),
                    ("personalDiscountEnabled", boolean()),
                    ("codeActive", boolean()),
                    ("codeStartsAt", nullable(string())),
                    ("codeEndsAt", nullable(string())),
                    ("instagram", string()),
                    ("whatsapp", string()),
                    ("note", string()),
                    ("channels", array(string())),
                    ("profileLink", string()),
                    ("payoutMethods", array(refer("PayoutMethod"))),
                    ("payoutFav", string()),
                    ("createdAt", string()),
                    ("ordersCount", integer()),
                    ("ordersTotalUsd", number()),
                    ("pendingUsd", number()),
                    ("earnedUsd", number()),
                    ("paidUsd", number()),
                ],
            ),
        ),
        (
            "MarketerAdminOrder",
            object(
                &[
                    "no",
                    "createdAt",
                    "status",
                    "customerName",
                    "totalUsd",
                    "couponDiscountUsd",
                    "commissionUsd",
                    "commissionStatus",
                    "commissionPaidAt",
                ],
                &[
                    ("no", string()),
                    ("createdAt", string()),
                    ("status", string()),
                    ("customerName", string()),
                    ("totalUsd", number()),
                    ("couponDiscountUsd", number()),
                    ("commissionUsd", number()),
                    ("commissionStatus", string()),
                    ("commissionPaidAt", nullable(string())),
                ],
            ),
        ),
        (
            "MarketerAdminDetail",
            json!({
                "allOf": [
                    refer("MarketerAdmin"),
                    object(&["orders"], &[("orders", array(refer("MarketerAdminOrder")))])
                ]
            }),
        ),
        (
            "MarketerDefaults",
            object(
                &["customerDiscountPct", "commissionPct"],
                &[
                    ("customerDiscountPct", number()),
                    ("commissionPct", number()),
                ],
            ),
        ),
        (
            "MarketerDefaultsWrite",
            object(
                &["customer_discount_pct", "commission_pct"],
                &[
                    ("customer_discount_pct", number()),
                    ("commission_pct", number()),
                ],
            ),
        ),
        (
            "MarketerRatesRequest",
            object(
                &["code", "customer_discount_pct", "commission_pct"],
                &[
                    ("code", string()),
                    ("customer_discount_pct", number()),
                    ("commission_pct", number()),
                ],
            ),
        ),
        (
            "PayCommissionsRequest",
            object(&["orders"], &[("orders", array(string()))]),
        ),
        (
            "PayCommissionsResult",
            object(
                &["success", "updated"],
                &[("success", boolean()), ("updated", integer())],
            ),
        ),
        (
            "MediaItem",
            object(
                &[
                    "id",
                    "url",
                    "fileName",
                    "originalName",
                    "mime",
                    "kind",
                    "sizeBytes",
                    "createdAt",
                    "usedIn",
                ],
                &[
                    ("id", string()),
                    ("url", string()),
                    ("fileName", string()),
                    ("originalName", string()),
                    ("mime", string()),
                    ("kind", string()),
                    ("sizeBytes", integer()),
                    ("createdAt", string()),
                    ("usedIn", integer()),
                ],
            ),
        ),
        (
            "MediaQuota",
            object(
                &["usedBytes", "totalBytes", "fileCount"],
                &[
                    ("usedBytes", integer()),
                    ("totalBytes", integer()),
                    ("fileCount", integer()),
                ],
            ),
        ),
        (
            "MediaList",
            object(
                &["items", "quota"],
                &[
                    ("items", array(refer("MediaItem"))),
                    ("quota", refer("MediaQuota")),
                ],
            ),
        ),
        (
            "MediaUpload",
            object(&["items"], &[("items", array(refer("MediaItem")))]),
        ),
        (
            "Notification",
            object(
                &["id", "kind", "title", "body", "link", "read", "createdAt"],
                &[
                    ("id", string()),
                    ("kind", string()),
                    ("title", refer("Localized")),
                    ("body", refer("Localized")),
                    ("link", string()),
                    ("read", boolean()),
                    ("createdAt", string()),
                ],
            ),
        ),
        (
            "NotificationList",
            object(
                &["items", "unread"],
                &[
                    ("items", array(refer("Notification"))),
                    ("unread", integer()),
                ],
            ),
        ),
        (
            "NotificationSummary",
            object(
                &["unread", "unreadOrders", "latestAt"],
                &[
                    ("unread", integer()),
                    ("unreadOrders", integer()),
                    ("latestAt", string()),
                ],
            ),
        ),
        (
            "ReadNotificationsRequest",
            object(&[], &[("ids", array(string()))]),
        ),
        (
            "Activity",
            object(
                &["id", "at", "actor", "action", "target", "kind"],
                &[
                    ("id", string()),
                    ("at", string()),
                    ("actor", string()),
                    ("action", refer("Localized")),
                    ("target", refer("Localized")),
                    ("kind", string()),
                ],
            ),
        ),
        (
            "CreateActivityRequest",
            object(
                &["actor", "kind", "action_ar", "action_en"],
                &[
                    ("actor", string()),
                    ("kind", string()),
                    ("action_ar", string()),
                    ("action_en", string()),
                    ("target_ar", string()),
                    ("target_en", string()),
                ],
            ),
        ),
    ];

    for (name, schema) in entries {
        schemas.insert(name.to_string(), schema);
    }
    schemas
}

pub fn array_of(name: &str) -> Value {
    array(refer(name))
}

pub fn schema_ref(name: &str) -> Value {
    refer(name)
}
