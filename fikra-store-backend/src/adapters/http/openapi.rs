//! OpenAPI document for the live Fikra Store HTTP API.
//! Export does not need a database or environment variables.

use super::openapi_schemas::{array_of, component_schemas, schema_ref};
use serde_json::{Map, Value, json};

struct Op<'a> {
    method: &'a str,
    summary: &'a str,
    auth: &'a str,
    params: &'a [&'a str],
    query: &'a [(&'a str, &'a str)],
    body: Option<Value>,
    response: Value,
    text: bool,
}

fn json_content(schema: Value) -> Value {
    json!({
        "description": "Success",
        "content": { "application/json": { "schema": schema } }
    })
}

fn text_content() -> Value {
    json!({
        "description": "Success",
        "content": { "text/plain": { "schema": { "type": "string" } } }
    })
}

fn error_response(description: &str) -> Value {
    json!({
        "description": description,
        "content": { "application/json": { "schema": { "$ref": "#/components/schemas/ErrorEnvelope" } } }
    })
}

fn path_param(name: &str) -> Value {
    json!({
        "name": name,
        "in": "path",
        "required": true,
        "schema": { "type": "string" }
    })
}

fn query_param(name: &str, kind: &str) -> Value {
    json!({
        "name": name,
        "in": "query",
        "required": false,
        "schema": { "type": kind }
    })
}

fn operation(op: &Op<'_>) -> Value {
    let mut item = json!({
        "summary": op.summary,
        "responses": {
            "200": if op.text { text_content() } else { json_content(op.response.clone()) },
            "400": error_response("Validation error"),
            "401": error_response("Unauthorized")
        }
    });
    if op.auth == "cookie_or_bearer" {
        item["security"] = json!([{ "cookieAuth": [] }, { "bearerAuth": [] }]);
    }
    let mut parameters = Vec::new();
    for name in op.params {
        parameters.push(path_param(name));
    }
    for (name, kind) in op.query {
        parameters.push(query_param(name, kind));
    }
    if !parameters.is_empty() {
        item["parameters"] = Value::Array(parameters);
    }
    if let Some(body) = &op.body {
        item["requestBody"] = json!({
            "required": true,
            "content": { "application/json": { "schema": body } }
        });
    }
    item
}

fn add_ops(paths: &mut Map<String, Value>, route: &str, ops: &[Op<'_>]) {
    let mut map = Map::new();
    for op in ops {
        map.insert(op.method.to_string(), operation(op));
    }
    paths.insert(route.to_string(), Value::Object(map));
}

fn json_op<'a>(method: &'a str, summary: &'a str, auth: &'a str, response: Value) -> Op<'a> {
    Op {
        method,
        summary,
        auth,
        params: &[],
        query: &[],
        body: None,
        response,
        text: false,
    }
}

/// Builds the OpenAPI document for the current `/api/v1` routes.
pub fn openapi_document() -> Value {
    let mut paths = Map::new();

    add_ops(
        &mut paths,
        "/health",
        &[Op {
            method: "get",
            summary: "Process health",
            auth: "public",
            params: &[],
            query: &[],
            body: None,
            response: json!({ "type": "string" }),
            text: true,
        }],
    );
    add_ops(
        &mut paths,
        "/api/health",
        &[Op {
            method: "get",
            summary: "Process health",
            auth: "public",
            params: &[],
            query: &[],
            body: None,
            response: json!({ "type": "string" }),
            text: true,
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/auth/register",
        &[Op {
            body: Some(schema_ref("RegisterRequest")),
            ..json_op(
                "post",
                "Register a customer",
                "public",
                schema_ref("AuthResponse"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/auth/login",
        &[Op {
            body: Some(schema_ref("LoginRequest")),
            ..json_op(
                "post",
                "Sign in with email and password",
                "public",
                schema_ref("AuthResponse"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/auth/logout",
        &[json_op(
            "post",
            "End the current session",
            "cookie_or_bearer",
            schema_ref("SuccessFlag"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/auth/me",
        &[json_op(
            "get",
            "Current session user",
            "cookie_or_bearer",
            schema_ref("AuthResponse"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/auth/admin/me",
        &[json_op(
            "get",
            "Current admin session user",
            "cookie_or_bearer",
            schema_ref("AuthResponse"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/auth/admin/logout",
        &[json_op(
            "post",
            "End the current admin session",
            "cookie_or_bearer",
            schema_ref("SuccessFlag"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/auth/password/forgot",
        &[Op {
            body: Some(schema_ref("ForgotPasswordRequest")),
            ..json_op(
                "post",
                "Start a password reset",
                "public",
                schema_ref("ForgotPasswordResponse"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/auth/admin/password/change",
        &[Op {
            body: Some(schema_ref("ChangePasswordRequest")),
            ..json_op(
                "post",
                "Change the signed-in admin password",
                "cookie_or_bearer",
                schema_ref("SuccessFlag"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/auth/password/reset",
        &[Op {
            body: Some(schema_ref("ResetPasswordRequest")),
            ..json_op(
                "post",
                "Consume a reset token",
                "public",
                schema_ref("SuccessFlag"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/products",
        &[
            Op {
                query: &[
                    ("category", "string"),
                    ("search", "string"),
                    ("featured", "boolean"),
                    ("tier", "string"),
                    ("phone", "string"),
                    ("limit", "integer"),
                    ("offset", "integer"),
                ],
                ..json_op("get", "List products", "public", array_of("Product"))
            },
            Op {
                body: Some(schema_ref("SaveProductRequest")),
                ..json_op(
                    "post",
                    "Create a product",
                    "cookie_or_bearer",
                    schema_ref("Product"),
                )
            },
        ],
    );
    add_ops(
        &mut paths,
        "/api/v1/products/categories",
        &[Op {
            query: &[("tier", "string"), ("phone", "string")],
            ..json_op(
                "get",
                "List storefront categories",
                "public",
                array_of("Category"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/products/{id}",
        &[
            Op {
                params: &["id"],
                query: &[("tier", "string"), ("phone", "string")],
                ..json_op("get", "Read a product", "public", schema_ref("Product"))
            },
            Op {
                params: &["id"],
                body: Some(schema_ref("SaveProductRequest")),
                ..json_op(
                    "put",
                    "Update a product",
                    "cookie_or_bearer",
                    schema_ref("Product"),
                )
            },
            Op {
                params: &["id"],
                ..json_op(
                    "delete",
                    "Delete a product",
                    "cookie_or_bearer",
                    schema_ref("Product"),
                )
            },
        ],
    );
    add_ops(
        &mut paths,
        "/api/v1/settings",
        &[json_op(
            "get",
            "Public store branding",
            "public",
            schema_ref("Branding"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/home",
        &[json_op(
            "get",
            "Public homepage",
            "public",
            schema_ref("HomePayload"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/rate",
        &[json_op(
            "get",
            "Stored USD sell rate",
            "public",
            schema_ref("Rate"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/orders",
        &[
            Op {
                query: &[("limit", "integer"), ("offset", "integer")],
                ..json_op(
                    "get",
                    "List the signed-in customer orders",
                    "cookie_or_bearer",
                    array_of("Order"),
                )
            },
            Op {
                body: Some(schema_ref("CreateOrderRequest")),
                ..json_op(
                    "post",
                    "Create an order",
                    "cookie_or_bearer",
                    schema_ref("Order"),
                )
            },
        ],
    );
    add_ops(
        &mut paths,
        "/api/v1/orders/{no}",
        &[Op {
            params: &["no"],
            ..json_op(
                "get",
                "Read one customer order",
                "cookie_or_bearer",
                schema_ref("Order"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/orders/{no}/cancel",
        &[Op {
            params: &["no"],
            ..json_op(
                "post",
                "Cancel a new order",
                "cookie_or_bearer",
                schema_ref("Order"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/orders/{no}/whatsapp",
        &[Op {
            params: &["no"],
            body: Some(schema_ref("WhatsAppPdfRequest")),
            ..json_op(
                "post",
                "Send the invoice PDF on WhatsApp",
                "cookie_or_bearer",
                schema_ref("WhatsAppPdfResult"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/orders/{no}/invoice-pdf",
        &[Op {
            params: &["no"],
            body: Some(schema_ref("WhatsAppPdfRequest")),
            ..json_op(
                "post",
                "Store the invoice PDF",
                "cookie_or_bearer",
                schema_ref("Order"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/invoices/{id}",
        &[Op {
            params: &["id"],
            ..json_op(
                "get",
                "Public invoice lookup",
                "public",
                schema_ref("Order"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/customers/profile",
        &[
            json_op(
                "get",
                "Customer profile",
                "cookie_or_bearer",
                schema_ref("User"),
            ),
            Op {
                body: Some(schema_ref("UpdateProfileRequest")),
                ..json_op(
                    "post",
                    "Update customer profile",
                    "cookie_or_bearer",
                    schema_ref("User"),
                )
            },
        ],
    );
    add_ops(
        &mut paths,
        "/api/v1/customers/tier",
        &[json_op(
            "get",
            "Customer price tier",
            "cookie_or_bearer",
            schema_ref("TierResponse"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/customers/merchant-application",
        &[
            json_op(
                "get",
                "Read merchant application",
                "cookie_or_bearer",
                schema_ref("MerchantApplicationState"),
            ),
            Op {
                body: Some(schema_ref("MerchantApplicationRequest")),
                ..json_op(
                    "post",
                    "Submit merchant application",
                    "cookie_or_bearer",
                    schema_ref("MerchantApplicationState"),
                )
            },
        ],
    );
    add_ops(
        &mut paths,
        "/api/v1/marketers/apply",
        &[Op {
            body: Some(schema_ref("MarketerApplyRequest")),
            ..json_op(
                "post",
                "Apply as a marketer",
                "cookie_or_bearer",
                schema_ref("MarketerMe"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/marketers/login",
        &[Op {
            body: Some(schema_ref("LoginRequest")),
            ..json_op(
                "post",
                "Marketer sign in",
                "public",
                schema_ref("MarketerMe"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/marketers/code/{code}",
        &[Op {
            params: &["code"],
            ..json_op(
                "get",
                "Public discount code info",
                "public",
                schema_ref("CodeInfo"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/marketers/me",
        &[json_op(
            "get",
            "Marketer account",
            "cookie_or_bearer",
            schema_ref("MarketerMe"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/users",
        &[json_op(
            "get",
            "List accounts",
            "cookie_or_bearer",
            array_of("AdminUser"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/orders",
        &[Op {
            query: &[("limit", "integer"), ("offset", "integer")],
            ..json_op(
                "get",
                "List all orders",
                "cookie_or_bearer",
                array_of("Order"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/orders/{no}/status",
        &[Op {
            params: &["no"],
            body: Some(schema_ref("StatusRequest")),
            ..json_op(
                "post",
                "Change order status",
                "cookie_or_bearer",
                schema_ref("Order"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/customers",
        &[Op {
            query: &[("limit", "integer"), ("offset", "integer")],
            ..json_op(
                "get",
                "List customers",
                "cookie_or_bearer",
                array_of("Customer"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/customers/{id}/tier",
        &[Op {
            params: &["id"],
            body: Some(schema_ref("TierRequest")),
            ..json_op(
                "post",
                "Set customer tier",
                "cookie_or_bearer",
                schema_ref("Customer"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/customers/tiers",
        &[
            json_op(
                "get",
                "List phone tiers",
                "cookie_or_bearer",
                array_of("PhoneTier"),
            ),
            Op {
                body: Some(schema_ref("PhoneTier")),
                ..json_op(
                    "post",
                    "Set phone tier",
                    "cookie_or_bearer",
                    schema_ref("PhoneTier"),
                )
            },
        ],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/customers/applications",
        &[json_op(
            "get",
            "List merchant applications",
            "cookie_or_bearer",
            array_of("MerchantApplication"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/customers/applications/{id}/reject",
        &[Op {
            params: &["id"],
            body: Some(schema_ref("RejectApplicationRequest")),
            ..json_op(
                "post",
                "Reject a merchant application",
                "cookie_or_bearer",
                schema_ref("MerchantApplication"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/marketers",
        &[Op {
            query: &[("limit", "integer"), ("offset", "integer")],
            ..json_op(
                "get",
                "List marketers",
                "cookie_or_bearer",
                array_of("MarketerAdmin"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/marketers/defaults",
        &[
            json_op(
                "get",
                "Marketer defaults",
                "cookie_or_bearer",
                schema_ref("MarketerDefaults"),
            ),
            Op {
                body: Some(schema_ref("MarketerDefaultsWrite")),
                ..json_op(
                    "put",
                    "Save marketer defaults",
                    "cookie_or_bearer",
                    schema_ref("MarketerDefaults"),
                )
            },
        ],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/marketers/{id}",
        &[
            Op {
                params: &["id"],
                ..json_op(
                    "get",
                    "Marketer detail",
                    "cookie_or_bearer",
                    schema_ref("MarketerAdminDetail"),
                )
            },
            Op {
                params: &["id"],
                body: Some(schema_ref("MarketerRatesRequest")),
                ..json_op(
                    "put",
                    "Update marketer rates",
                    "cookie_or_bearer",
                    schema_ref("SuccessFlag"),
                )
            },
        ],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/marketers/{id}/approve",
        &[Op {
            params: &["id"],
            body: Some(schema_ref("MarketerRatesRequest")),
            ..json_op(
                "post",
                "Approve a marketer",
                "cookie_or_bearer",
                schema_ref("SuccessFlag"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/marketers/{id}/reject",
        &[Op {
            params: &["id"],
            ..json_op(
                "post",
                "Reject a marketer",
                "cookie_or_bearer",
                schema_ref("SuccessFlag"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/marketers/{id}/status",
        &[Op {
            params: &["id"],
            body: Some(schema_ref("StatusRequest")),
            ..json_op(
                "post",
                "Set marketer status",
                "cookie_or_bearer",
                schema_ref("SuccessFlag"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/marketers/{id}/commissions/pay",
        &[Op {
            params: &["id"],
            body: Some(schema_ref("PayCommissionsRequest")),
            ..json_op(
                "post",
                "Pay marketer commissions",
                "cookie_or_bearer",
                schema_ref("PayCommissionsResult"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/categories",
        &[json_op(
            "get",
            "List all categories",
            "cookie_or_bearer",
            array_of("Category"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/categories/reorder",
        &[Op {
            body: Some(schema_ref("ReorderCategoriesRequest")),
            ..json_op(
                "put",
                "Reorder categories",
                "cookie_or_bearer",
                array_of("Category"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/categories/{slug}",
        &[
            Op {
                params: &["slug"],
                body: Some(schema_ref("SaveCategoryRequest")),
                ..json_op(
                    "put",
                    "Save a category",
                    "cookie_or_bearer",
                    schema_ref("Category"),
                )
            },
            Op {
                params: &["slug"],
                ..json_op(
                    "delete",
                    "Delete a category",
                    "cookie_or_bearer",
                    schema_ref("Category"),
                )
            },
        ],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/media",
        &[json_op(
            "get",
            "List media",
            "cookie_or_bearer",
            schema_ref("MediaList"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/media/upload",
        &[json_op(
            "post",
            "Upload media",
            "cookie_or_bearer",
            schema_ref("MediaUpload"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/media/{id}",
        &[Op {
            params: &["id"],
            ..json_op(
                "delete",
                "Delete unused media",
                "cookie_or_bearer",
                schema_ref("MediaUpload"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/settings",
        &[Op {
            body: Some(schema_ref("BrandingWrite")),
            ..json_op(
                "put",
                "Save branding",
                "cookie_or_bearer",
                schema_ref("Branding"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/home",
        &[json_op(
            "get",
            "Admin homepage",
            "cookie_or_bearer",
            schema_ref("HomePayload"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/home/sections",
        &[Op {
            body: Some(schema_ref("HomeSections")),
            ..json_op(
                "put",
                "Save homepage sections",
                "cookie_or_bearer",
                schema_ref("HomePayload"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/banners",
        &[Op {
            body: Some(schema_ref("BannerWrite")),
            ..json_op(
                "post",
                "Create a banner",
                "cookie_or_bearer",
                schema_ref("Banner"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/banners/reorder",
        &[Op {
            body: Some(schema_ref("ReorderBannersRequest")),
            ..json_op(
                "put",
                "Reorder banners",
                "cookie_or_bearer",
                schema_ref("HomePayload"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/banners/{id}",
        &[
            Op {
                params: &["id"],
                body: Some(schema_ref("BannerWrite")),
                ..json_op(
                    "put",
                    "Update a banner",
                    "cookie_or_bearer",
                    schema_ref("Banner"),
                )
            },
            Op {
                params: &["id"],
                ..json_op(
                    "delete",
                    "Delete a banner",
                    "cookie_or_bearer",
                    schema_ref("SuccessFlag"),
                )
            },
        ],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/banners/{id}/active",
        &[Op {
            params: &["id"],
            body: Some(schema_ref("BannerActiveWrite")),
            ..json_op(
                "put",
                "Set banner active flag",
                "cookie_or_bearer",
                schema_ref("Banner"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/rate",
        &[Op {
            body: Some(schema_ref("RateWrite")),
            ..json_op(
                "put",
                "Save exchange rate",
                "cookie_or_bearer",
                schema_ref("Rate"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/rate/refresh",
        &[json_op(
            "post",
            "Refresh live exchange rate",
            "cookie_or_bearer",
            schema_ref("Rate"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/notifications",
        &[json_op(
            "get",
            "List notifications",
            "cookie_or_bearer",
            schema_ref("NotificationList"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/notifications/summary",
        &[json_op(
            "get",
            "Notification summary",
            "cookie_or_bearer",
            schema_ref("NotificationSummary"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/notifications/read",
        &[Op {
            body: Some(schema_ref("ReadNotificationsRequest")),
            ..json_op(
                "post",
                "Mark notifications read",
                "cookie_or_bearer",
                schema_ref("NotificationSummary"),
            )
        }],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/notifications/read-all",
        &[json_op(
            "post",
            "Mark all notifications read",
            "cookie_or_bearer",
            schema_ref("NotificationSummary"),
        )],
    );
    add_ops(
        &mut paths,
        "/api/v1/admin/notifications/{id}",
        &[Op {
            params: &["id"],
            ..json_op(
                "delete",
                "Delete a notification",
                "cookie_or_bearer",
                schema_ref("SuccessFlag"),
            )
        }],
    );

    for health_path in ["/health", "/api/health"] {
        if let Some(health_get) = paths
            .get_mut(health_path)
            .and_then(|v| v.get_mut("get"))
            .and_then(|v| v.get_mut("responses"))
            .and_then(Value::as_object_mut)
        {
            health_get.insert("503".to_string(), error_response("Database unavailable"));
        }
    }
    if let Some(order_post) = paths
        .get_mut("/api/v1/orders")
        .and_then(|v| v.get_mut("post"))
        .and_then(Value::as_object_mut)
    {
        let mut params = order_post
            .get("parameters")
            .and_then(Value::as_array)
            .cloned()
            .unwrap_or_default();
        params.push(json!({
            "name": "Idempotency-Key",
            "in": "header",
            "required": false,
            "schema": { "type": "string", "maxLength": 128 }
        }));
        order_post.insert("parameters".to_string(), Value::Array(params));
    }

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
            "schemas": component_schemas(),
            "securitySchemes": {
                "cookieAuth": { "type": "apiKey", "in": "cookie", "name": "session" },
                "bearerAuth": { "type": "http", "scheme": "bearer" }
            }
        }),
    );
    Value::Object(document)
}
