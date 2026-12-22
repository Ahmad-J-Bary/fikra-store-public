//! OpenAPI document for the live Fikra Store HTTP API.
//! Export does not need a database or environment variables.

use serde_json::{Map, Value, json};

fn error_schema() -> Value {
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

fn json_body(description: &str) -> Value {
    json!({
        "description": description,
        "content": { "application/json": { "schema": { "type": "object" } } }
    })
}

fn op(summary: &str, auth: &str) -> Value {
    let mut item = json!({
        "summary": summary,
        "responses": {
            "200": json_body("Success"),
            "400": { "description": "Validation error", "content": { "application/json": { "schema": { "$ref": "#/components/schemas/ErrorEnvelope" } } } },
            "401": { "description": "Unauthorized", "content": { "application/json": { "schema": { "$ref": "#/components/schemas/ErrorEnvelope" } } } }
        }
    });
    if auth == "cookie_or_bearer" {
        item["security"] = json!([{ "cookieAuth": [] }, { "bearerAuth": [] }]);
    }
    item
}

fn path(methods: &[(&str, &str, &str)]) -> Value {
    let mut map = Map::new();
    for (method, summary, auth) in methods {
        map.insert((*method).to_string(), op(summary, auth));
    }
    Value::Object(map)
}

fn add_path(paths: &mut Map<String, Value>, route: &str, methods: &[(&str, &str, &str)]) {
    paths.insert(route.to_string(), path(methods));
}

/// Builds the OpenAPI document for the current `/api/v1` routes.
pub fn openapi_document() -> Value {
    let mut paths = Map::new();
    add_path(
        &mut paths,
        "/health",
        &[("get", "Process health", "public")],
    );
    add_path(
        &mut paths,
        "/api/health",
        &[("get", "Process health", "public")],
    );
    add_path(
        &mut paths,
        "/api/v1/auth/register",
        &[("post", "Register a customer", "public")],
    );
    add_path(
        &mut paths,
        "/api/v1/auth/login",
        &[("post", "Sign in with email and password", "public")],
    );
    add_path(
        &mut paths,
        "/api/v1/auth/logout",
        &[("post", "End the current session", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/auth/me",
        &[("get", "Current session user", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/auth/password/forgot",
        &[("post", "Start a password reset", "public")],
    );
    add_path(
        &mut paths,
        "/api/v1/auth/password/reset",
        &[("post", "Consume a reset token", "public")],
    );
    add_path(
        &mut paths,
        "/api/v1/products",
        &[
            ("get", "List products", "public"),
            ("post", "Create a product", "cookie_or_bearer"),
        ],
    );
    add_path(
        &mut paths,
        "/api/v1/products/categories",
        &[("get", "List storefront categories", "public")],
    );
    add_path(
        &mut paths,
        "/api/v1/products/{id}",
        &[
            ("get", "Read a product", "public"),
            ("put", "Update a product", "cookie_or_bearer"),
            ("delete", "Delete a product", "cookie_or_bearer"),
        ],
    );
    add_path(
        &mut paths,
        "/api/v1/settings",
        &[("get", "Public store branding", "public")],
    );
    add_path(
        &mut paths,
        "/api/v1/home",
        &[("get", "Public homepage", "public")],
    );
    add_path(
        &mut paths,
        "/api/v1/rate",
        &[("get", "Stored USD sell rate", "public")],
    );
    add_path(
        &mut paths,
        "/api/v1/orders",
        &[
            (
                "get",
                "List the signed-in customer orders",
                "cookie_or_bearer",
            ),
            ("post", "Create an order", "cookie_or_bearer"),
        ],
    );
    add_path(
        &mut paths,
        "/api/v1/orders/{no}",
        &[("get", "Read one customer order", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/orders/{no}/cancel",
        &[("post", "Cancel a new order", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/orders/{no}/whatsapp",
        &[(
            "post",
            "Send the invoice PDF on WhatsApp",
            "cookie_or_bearer",
        )],
    );
    add_path(
        &mut paths,
        "/api/v1/orders/{no}/invoice-pdf",
        &[("post", "Store the invoice PDF", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/invoices/{id}",
        &[("get", "Public invoice lookup", "public")],
    );
    add_path(
        &mut paths,
        "/api/v1/customers/profile",
        &[
            ("get", "Customer profile", "cookie_or_bearer"),
            ("post", "Update customer profile", "cookie_or_bearer"),
        ],
    );
    add_path(
        &mut paths,
        "/api/v1/customers/tier",
        &[("get", "Customer price tier", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/customers/merchant-application",
        &[
            ("get", "Read merchant application", "cookie_or_bearer"),
            ("post", "Submit merchant application", "cookie_or_bearer"),
        ],
    );
    add_path(
        &mut paths,
        "/api/v1/marketers/apply",
        &[("post", "Apply as a marketer", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/marketers/login",
        &[("post", "Marketer sign in", "public")],
    );
    add_path(
        &mut paths,
        "/api/v1/marketers/code/{code}",
        &[("get", "Public discount code info", "public")],
    );
    add_path(
        &mut paths,
        "/api/v1/marketers/me",
        &[("get", "Marketer account", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/users",
        &[("get", "List accounts", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/orders",
        &[("get", "List all orders", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/orders/{no}/status",
        &[("post", "Change order status", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/customers",
        &[("get", "List customers", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/customers/{id}/tier",
        &[("post", "Set customer tier", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/customers/tiers",
        &[
            ("get", "List phone tiers", "cookie_or_bearer"),
            ("post", "Set phone tier", "cookie_or_bearer"),
        ],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/customers/applications",
        &[("get", "List merchant applications", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/customers/applications/{id}/reject",
        &[("post", "Reject a merchant application", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/marketers",
        &[("get", "List marketers", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/marketers/defaults",
        &[
            ("get", "Marketer defaults", "cookie_or_bearer"),
            ("put", "Save marketer defaults", "cookie_or_bearer"),
        ],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/marketers/{id}",
        &[
            ("get", "Marketer detail", "cookie_or_bearer"),
            ("put", "Update marketer rates", "cookie_or_bearer"),
        ],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/marketers/{id}/approve",
        &[("post", "Approve a marketer", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/marketers/{id}/reject",
        &[("post", "Reject a marketer", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/marketers/{id}/status",
        &[("post", "Set marketer status", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/marketers/{id}/commissions/pay",
        &[("post", "Pay marketer commissions", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/categories",
        &[("get", "List all categories", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/categories/reorder",
        &[("put", "Reorder categories", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/categories/{slug}",
        &[
            ("put", "Save a category", "cookie_or_bearer"),
            ("delete", "Delete a category", "cookie_or_bearer"),
        ],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/media",
        &[("get", "List media", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/media/upload",
        &[("post", "Upload media", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/media/{id}",
        &[("delete", "Delete unused media", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/settings",
        &[("put", "Save branding", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/home",
        &[("get", "Admin homepage", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/home/sections",
        &[("put", "Save homepage sections", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/banners",
        &[("post", "Create a banner", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/banners/reorder",
        &[("put", "Reorder banners", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/banners/{id}",
        &[
            ("put", "Update a banner", "cookie_or_bearer"),
            ("delete", "Delete a banner", "cookie_or_bearer"),
        ],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/banners/{id}/active",
        &[("put", "Set banner active flag", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/rate",
        &[("put", "Save exchange rate", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/rate/refresh",
        &[("post", "Refresh live exchange rate", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/notifications",
        &[("get", "List notifications", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/notifications/summary",
        &[("get", "Notification summary", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/notifications/read",
        &[("post", "Mark notifications read", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/notifications/read-all",
        &[("post", "Mark all notifications read", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/notifications/{id}",
        &[("delete", "Delete a notification", "cookie_or_bearer")],
    );
    add_path(
        &mut paths,
        "/api/v1/admin/activity",
        &[
            ("get", "List activity", "cookie_or_bearer"),
            ("post", "Create activity", "cookie_or_bearer"),
        ],
    );

    let mut document = Map::new();
    document.insert("openapi".into(), json!("3.0.3"));
    document.insert(
        "info".into(),
        json!({
            "title": "Fikra Store API",
            "version": "0.1.0",
            "description": "Live Fikra Store API. Web clients use the session cookie. App clients may send client_mode=token and Authorization: Bearer."
        }),
    );
    document.insert("paths".into(), Value::Object(paths));
    document.insert(
        "components".into(),
        json!({
            "schemas": {
                "ErrorEnvelope": error_schema()
            },
            "securitySchemes": {
                "cookieAuth": { "type": "apiKey", "in": "cookie", "name": "session" },
                "bearerAuth": { "type": "http", "scheme": "bearer" }
            }
        }),
    );
    Value::Object(document)
}
