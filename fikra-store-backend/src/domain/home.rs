//! Homepage content rules. Banner links stay inside the store.

/// Accept only in-app paths. Protocol-relative and absolute URLs are rejected.
pub fn valid_banner_href(href: &str) -> bool {
    let href = href.trim();
    href.starts_with('/') && !href.starts_with("//") && !href.contains("://")
}

/// Banner images come from the media library, same rule as the store logo.
pub fn valid_banner_image(url: &str) -> bool {
    url.starts_with("/media/")
}

pub const SECTION_KEYS: [&str; 6] = ["hero", "categories", "featured", "offers", "new", "about"];

#[cfg(test)]
mod tests {
    use super::{valid_banner_href, valid_banner_image};

    #[test]
    fn banner_href_accepts_in_app_paths_only() {
        assert!(valid_banner_href("/shop"));
        assert!(valid_banner_href("/shop?offers=1"));
        assert!(!valid_banner_href("https://example.com"));
        assert!(!valid_banner_href("//evil.example"));
        assert!(!valid_banner_href("shop"));
    }

    #[test]
    fn banner_image_must_come_from_media() {
        assert!(valid_banner_image("/media/slide.png"));
        assert!(!valid_banner_image("https://cdn.example/slide.png"));
    }
}
