/// Keeps only the digits, so "+963 947..." becomes "963947...".
pub fn normalize_phone(raw: &str) -> String {
    let digits: String = raw.chars().filter(char::is_ascii_digit).collect();
    match digits.strip_prefix("00") {
        Some(rest) => rest.to_string(),
        None => digits,
    }
}

/// Store media must come from the local library, so the browser never loads a remote file.
pub fn valid_media_url(url: &str) -> bool {
    url.starts_with("/media/") && !url.contains("://") && !url.contains("..")
}

#[cfg(test)]
mod tests {
    use super::valid_media_url;

    #[test]
    fn media_url_accepts_library_paths_only() {
        assert!(valid_media_url("/media/logo.png"));
        assert!(!valid_media_url("https://cdn.example/logo.png"));
        assert!(!valid_media_url("http://cdn.example/logo.png"));
        assert!(!valid_media_url("/media/../secret.png"));
    }
}
