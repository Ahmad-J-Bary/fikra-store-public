use crate::domain::error::DomainError;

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
}
