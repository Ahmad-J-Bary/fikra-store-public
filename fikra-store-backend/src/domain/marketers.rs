use crate::domain::digits_only;
use crate::domain::error::DomainError;
use chrono::{DateTime, Utc};

pub const APPLY_CHANNELS: &[&str] = &[
    "instagram",
    "tiktok",
    "facebook",
    "whatsapp",
    "telegram",
    "other",
];

pub const APPLY_PAYOUTS: &[&str] = &["cash", "shamcash", "syriatel"];

const LINK_MAX: usize = 300;
const NOTE_MAX: usize = 1000;

/// Trim and uppercase a marketer or discount code.
pub fn normalize_code(raw: &str) -> String {
    raw.trim().to_uppercase()
}

pub fn valid_code(raw: &str) -> Result<String, DomainError> {
    let code = normalize_code(raw);
    if !(3..=20).contains(&code.len()) {
        return Err(DomainError::Validation(
            "Code must be 3 to 20 characters".to_string(),
        ));
    }
    if !code
        .chars()
        .all(|c| c.is_ascii_uppercase() || c.is_ascii_digit() || c == '_' || c == '-')
    {
        return Err(DomainError::Validation(
            "Code may use letters, numbers, dash and underscore only".to_string(),
        ));
    }
    Ok(code)
}

/// Personal shopping discount applies only when the admin turned it on and the percent is above zero.
pub fn personal_discount_pct(enabled: bool, pct: f64) -> f64 {
    if enabled && pct.is_finite() && pct > 0.0 {
        pct
    } else {
        0.0
    }
}

/// A referral code is open when the marketer and the code are active and now is inside the window.
pub fn code_window_open(
    marketer_active: bool,
    code_active: bool,
    starts_at: Option<DateTime<Utc>>,
    ends_at: Option<DateTime<Utc>>,
    now: DateTime<Utc>,
) -> bool {
    if !marketer_active || !code_active {
        return false;
    }
    if starts_at.is_some_and(|start| now < start) {
        return false;
    }
    if ends_at.is_some_and(|end| now > end) {
        return false;
    }
    true
}

pub fn valid_pct(value: f64, name: &str) -> Result<f64, DomainError> {
    if !value.is_finite() || !(0.0..=100.0).contains(&value) {
        return Err(DomainError::Validation(format!(
            "{name} must be between 0 and 100"
        )));
    }
    Ok(value)
}

pub fn payout_needs_wallet(method: &str) -> bool {
    method == "shamcash" || method == "syriatel"
}

/// Keep unique known channels, in the order they were sent.
pub fn valid_channels(raw: &[String]) -> Result<Vec<String>, DomainError> {
    let mut channels = Vec::new();
    for item in raw {
        let key = item.trim().to_ascii_lowercase();
        if key.is_empty() {
            continue;
        }
        if !APPLY_CHANNELS.contains(&key.as_str()) {
            return Err(DomainError::Validation(
                "Publishing channel is not valid".to_string(),
            ));
        }
        if !channels.iter().any(|existing| existing == &key) {
            channels.push(key);
        }
    }
    if channels.is_empty() {
        return Err(DomainError::Validation(
            "Choose at least one publishing channel".to_string(),
        ));
    }
    Ok(channels)
}

pub fn valid_profile_link(raw: &str) -> Result<String, DomainError> {
    let link = raw.trim();
    if link.len() > LINK_MAX {
        return Err(DomainError::Validation(
            "Profile link is too long".to_string(),
        ));
    }
    Ok(link.to_string())
}

pub fn encode_profile_links(
    channels: &[String],
    links: &[(String, String)],
    legacy_link: &str,
) -> Result<String, DomainError> {
    if links.is_empty() {
        return valid_profile_link(legacy_link);
    }
    let mut stored = std::collections::BTreeMap::new();
    for channel in channels {
        let raw = links
            .iter()
            .find(|(key, _)| key == channel)
            .map(|(_, value)| value.as_str())
            .unwrap_or("");
        let link = valid_profile_link(raw)?;
        if link.is_empty() {
            return Err(DomainError::Validation(
                "A link is required for each publishing channel".to_string(),
            ));
        }
        stored.insert(channel.clone(), link);
    }
    serde_json::to_string(&stored)
        .map_err(|_| DomainError::Validation("Profile link is not valid".to_string()))
}

pub fn parse_profile_links(raw: &str) -> std::collections::HashMap<String, String> {
    let trimmed = raw.trim();
    if !trimmed.starts_with('{') {
        return std::collections::HashMap::new();
    }
    serde_json::from_str::<std::collections::HashMap<String, String>>(trimmed).unwrap_or_default()
}

pub fn valid_note(raw: &str) -> Result<String, DomainError> {
    let note = raw.trim();
    if note.len() > NOTE_MAX {
        return Err(DomainError::Validation("Note is too long".to_string()));
    }
    Ok(note.to_string())
}

/// One payout method after the wallet number is cleaned.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ValidPayout {
    pub k: String,
    pub number: String,
}

pub fn valid_payouts(
    methods: &[(String, String)],
    fav: &str,
) -> Result<(Vec<ValidPayout>, String), DomainError> {
    let mut payouts = Vec::new();
    for (raw_key, raw_number) in methods {
        let key = raw_key.trim().to_ascii_lowercase();
        if key.is_empty() {
            continue;
        }
        if !APPLY_PAYOUTS.contains(&key.as_str()) {
            return Err(DomainError::Validation(
                "Payout method is not valid".to_string(),
            ));
        }
        if payouts.iter().any(|item: &ValidPayout| item.k == key) {
            continue;
        }
        let number = if payout_needs_wallet(&key) {
            let digits = digits_only(raw_number);
            if !(8..=15).contains(&digits.len()) {
                return Err(DomainError::Validation(
                    "Wallet number is required".to_string(),
                ));
            }
            digits
        } else {
            String::new()
        };
        payouts.push(ValidPayout { k: key, number });
    }
    if payouts.is_empty() {
        return Err(DomainError::Validation(
            "Choose at least one payout method".to_string(),
        ));
    }
    let fav = fav.trim().to_ascii_lowercase();
    if !payouts.iter().any(|item| item.k == fav) {
        return Err(DomainError::Validation(
            "Choose a preferred payout method".to_string(),
        ));
    }
    Ok((payouts, fav))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalizes_and_checks_codes() {
        assert_eq!(normalize_code(" sara10 "), "SARA10");
        assert_eq!(valid_code(" sara-10 ").unwrap(), "SARA-10");
        assert!(valid_code("ab").is_err());
        assert!(valid_code("bad code").is_err());
    }

    #[test]
    fn checks_percentage_bounds() {
        assert!(valid_pct(0.0, "x").is_ok());
        assert!(valid_pct(100.0, "x").is_ok());
        assert!(valid_pct(-1.0, "x").is_err());
        assert!(valid_pct(100.1, "x").is_err());
    }

    #[test]
    fn personal_discount_needs_the_toggle_and_a_positive_percent() {
        assert_eq!(personal_discount_pct(true, 10.0), 10.0);
        assert_eq!(personal_discount_pct(false, 10.0), 0.0);
        assert_eq!(personal_discount_pct(true, 0.0), 0.0);
    }

    #[test]
    fn code_window_rejects_inactive_or_out_of_range_codes() {
        let now = DateTime::parse_from_rfc3339("2026-06-15T12:00:00Z")
            .unwrap()
            .with_timezone(&Utc);
        let start = DateTime::parse_from_rfc3339("2026-06-01T00:00:00Z")
            .unwrap()
            .with_timezone(&Utc);
        let end = DateTime::parse_from_rfc3339("2026-06-30T00:00:00Z")
            .unwrap()
            .with_timezone(&Utc);
        assert!(code_window_open(true, true, Some(start), Some(end), now));
        assert!(!code_window_open(false, true, None, None, now));
        assert!(!code_window_open(true, false, None, None, now));
        assert!(!code_window_open(true, true, Some(end), None, now));
        assert!(!code_window_open(true, true, None, Some(start), now));
    }

    #[test]
    fn requires_a_channel_and_a_wallet_number() {
        assert!(valid_channels(&[]).is_err());
        assert_eq!(
            valid_channels(&["Instagram".into(), "instagram".into()]).unwrap(),
            vec!["instagram".to_string()]
        );
        assert!(valid_payouts(&[("shamcash".into(), "".into())], "shamcash").is_err());
        let (methods, fav) = valid_payouts(
            &[
                ("cash".into(), "".into()),
                ("syriatel".into(), "0991234567".into()),
            ],
            "syriatel",
        )
        .unwrap();
        assert_eq!(fav, "syriatel");
        assert_eq!(methods[1].number, "0991234567");
    }

    #[test]
    fn accepts_telegram_and_rejects_removed_channels() {
        assert_eq!(
            valid_channels(&["Telegram".into()]).unwrap(),
            vec!["telegram".to_string()]
        );
        assert!(valid_channels(&["snapchat".into()]).is_err());
        assert!(valid_channels(&["website".into()]).is_err());
    }

    #[test]
    fn stores_one_link_per_selected_channel() {
        let stored = encode_profile_links(
            &["facebook".into(), "telegram".into()],
            &[
                (
                    "facebook".into(),
                    " https://www.facebook.com/people ".into(),
                ),
                ("telegram".into(), "https://t.me/fikra".into()),
                ("instagram".into(), "https://instagram.com/skip".into()),
            ],
            "",
        )
        .unwrap();
        let parsed = parse_profile_links(&stored);
        assert_eq!(
            parsed.get("facebook").map(String::as_str),
            Some("https://www.facebook.com/people")
        );
        assert_eq!(
            parsed.get("telegram").map(String::as_str),
            Some("https://t.me/fikra")
        );
        assert!(!parsed.contains_key("instagram"));
    }

    #[test]
    fn keeps_a_legacy_single_link() {
        let stored =
            encode_profile_links(&["instagram".into()], &[], "instagram.com/test").unwrap();
        assert_eq!(stored, "instagram.com/test");
        assert!(parse_profile_links(&stored).is_empty());
    }

    #[test]
    fn requires_a_link_for_each_selected_channel() {
        assert!(
            encode_profile_links(
                &["facebook".into()],
                &[("facebook".into(), "  ".into())],
                "",
            )
            .is_err()
        );
    }
}
