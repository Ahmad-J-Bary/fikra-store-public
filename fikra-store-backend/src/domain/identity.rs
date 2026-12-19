use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Role {
    Admin,
    Customer,
    Marketer,
}

impl Role {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw {
            "admin" => Some(Role::Admin),
            "customer" => Some(Role::Customer),
            "marketer" => Some(Role::Marketer),
            _ => None,
        }
    }

    pub fn is_admin(&self) -> bool {
        matches!(self, Role::Admin)
    }
}

pub const SESSION_COOKIE: &str = "session";
/// Persistent cookie and server session when the shopper checks remember me.
pub const SESSION_REMEMBER_DAYS: i64 = 30;
/// Server session length when remember me is off. The cookie itself has no Max-Age.
pub const SESSION_SHORT_DAYS: i64 = 1;
pub const PASSWORD_RESET_HOURS: i64 = 1;

/// Normalize an email for storage and lookup.
pub fn normalize_email(raw: &str) -> String {
    raw.trim().to_lowercase()
}

pub fn valid_email(email: &str) -> bool {
    email.contains('@') && !email.starts_with('@') && !email.ends_with('@')
}
