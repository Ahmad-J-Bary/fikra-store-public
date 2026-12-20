use crate::domain::digits_only;
use crate::domain::error::DomainError;

pub const APPLY_CHANNELS: &[&str] = &[
    "instagram",
    "tiktok",
    "facebook",
    "whatsapp",
    "snapchat",
    "website",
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
}
