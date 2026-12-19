use argon2::password_hash::{rand_core::OsRng, PasswordHash, PasswordHasher, SaltString};
use argon2::{Argon2, PasswordVerifier};
use sha2::{Digest, Sha256};
use std::sync::OnceLock;
use tokio::sync::Semaphore;

const ARGON2_PERMITS: usize = 4;
pub const PASSWORD_MIN_LEN: usize = 8;
pub const PASSWORD_MAX_LEN: usize = 128;

fn argon2_slots() -> &'static Semaphore {
    static SLOTS: OnceLock<Semaphore> = OnceLock::new();
    SLOTS.get_or_init(|| Semaphore::new(ARGON2_PERMITS))
}

/// Hash a password or one-time code with Argon2.
pub fn hash_secret(secret: &str) -> Result<String, String> {
    let salt = SaltString::generate(&mut OsRng);
    Argon2::default()
        .hash_password(secret.as_bytes(), &salt)
        .map(|hash| hash.to_string())
        .map_err(|_| "Could not hash the secret".to_string())
}

/// True when the secret matches the stored Argon2 hash.
pub fn verify_secret(secret: &str, hash: &str) -> bool {
    let Ok(parsed) = PasswordHash::new(hash) else {
        return false;
    };
    Argon2::default()
        .verify_password(secret.as_bytes(), &parsed)
        .is_ok()
}

/// Hash on a blocking thread so Argon2 does not stall the Tokio runtime.
pub async fn hash_secret_async(secret: String) -> Result<String, String> {
    let permit = argon2_slots()
        .acquire()
        .await
        .map_err(|_| "Could not hash the secret".to_string())?;
    let hashed = tokio::task::spawn_blocking(move || hash_secret(&secret))
        .await
        .map_err(|_| "Could not hash the secret".to_string())?;
    drop(permit);
    hashed
}

/// Verify on a blocking thread so Argon2 does not stall the Tokio runtime.
pub async fn verify_secret_async(secret: String, hash: String) -> bool {
    let Ok(permit) = argon2_slots().acquire().await else {
        return false;
    };
    let matched = tokio::task::spawn_blocking(move || verify_secret(&secret, &hash))
        .await
        .unwrap_or(false);
    drop(permit);
    matched
}

/// SHA-256 hex digest used to store session tokens.
pub fn hash_token(token: &str) -> String {
    let digest = Sha256::digest(token.as_bytes());
    digest.iter().map(|byte| format!("{byte:02x}")).collect()
}

pub fn password_length_ok(password: &str) -> bool {
    (PASSWORD_MIN_LEN..=PASSWORD_MAX_LEN).contains(&password.len())
}
