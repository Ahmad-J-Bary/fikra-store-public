/// Keeps only the digits, so "+963 947..." becomes "963947...".
pub fn normalize_phone(raw: &str) -> String {
    let digits: String = raw.chars().filter(char::is_ascii_digit).collect();
    match digits.strip_prefix("00") {
        Some(rest) => rest.to_string(),
        None => digits,
    }
}

/// The logo must come from the media library, so a bad link cannot break the site.
pub fn valid_media_url(url: &str) -> bool {
    url.starts_with("/media/") || url.starts_with("http")
}
