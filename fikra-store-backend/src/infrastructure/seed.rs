use crate::infrastructure::security::hash_secret;
use sqlx::PgPool;
use uuid::Uuid;

/// Create the admin account when it does not exist yet.
/// Production startup never inserts demo categories, products, or orders.
pub async fn seed(pool: &PgPool, admin_email: &str, admin_password: &str) -> Result<(), String> {
    seed_admin(pool, admin_email, admin_password).await
}

async fn seed_admin(pool: &PgPool, email: &str, password: &str) -> Result<(), String> {
    let exists: Option<Uuid> = sqlx::query_scalar("SELECT id FROM users WHERE email = $1")
        .bind(email)
        .fetch_optional(pool)
        .await
        .map_err(|err| err.to_string())?;

    if exists.is_some() {
        return Ok(());
    }
    if !crate::infrastructure::security::password_length_ok(password) {
        return Err(
            "ADMIN_PASSWORD must be 8 to 128 characters before the admin account can be created"
                .to_string(),
        );
    }
    let hash = hash_secret(password)?;
    sqlx::query(
        "INSERT INTO users (id, email, password_hash, full_name, phone, role) VALUES ($1,$2,$3,$4,$5,'admin')",
    )
    .bind(Uuid::new_v4())
    .bind(email)
    .bind(hash)
    .bind("Store Admin")
    .bind("+963947986971")
    .execute(pool)
    .await
    .map_err(|err| err.to_string())?;
    Ok(())
}
