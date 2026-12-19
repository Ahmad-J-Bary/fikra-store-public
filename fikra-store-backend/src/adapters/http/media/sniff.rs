//! File-type checks. The browser-supplied type is not trusted.

use crate::errors::AppError;

pub const MAX_IMAGE_BYTES: usize = 10 * 1024 * 1024;
pub const MAX_VIDEO_BYTES: usize = 200 * 1024 * 1024;
/// Whole-request limit: one video plus some images.
pub const MAX_REQUEST_BYTES: usize = MAX_VIDEO_BYTES + MAX_IMAGE_BYTES * 4;

/// Identify a file from its first bytes. The browser-supplied type is not trusted.
pub(super) fn detect(data: &[u8]) -> Option<(&'static str, &'static str, &'static str)> {
    if data.starts_with(&[0xFF, 0xD8, 0xFF]) {
        return Some(("image", "image/jpeg", "jpg"));
    }
    if data.starts_with(&[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]) {
        return Some(("image", "image/png", "png"));
    }
    if data.starts_with(b"GIF87a") || data.starts_with(b"GIF89a") {
        return Some(("image", "image/gif", "gif"));
    }
    if data.len() > 12 && &data[0..4] == b"RIFF" && &data[8..12] == b"WEBP" {
        return Some(("image", "image/webp", "webp"));
    }
    if data.len() > 12 && &data[4..8] == b"ftyp" {
        let brand = &data[8..12];
        if brand == b"qt  " {
            return Some(("video", "video/quicktime", "mov"));
        }
        const MP4_BRANDS: [&[u8; 4]; 8] = [
            b"isom", b"iso2", b"mp41", b"mp42", b"avc1", b"M4V ", b"MSNV", b"dash",
        ];
        if MP4_BRANDS.iter().any(|known| brand == *known) {
            return Some(("video", "video/mp4", "mp4"));
        }
        return None;
    }
    if data.starts_with(&[0x1A, 0x45, 0xDF, 0xA3]) {
        return Some(("video", "video/webm", "webm"));
    }
    None
}

pub(super) fn human_name(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .filter(|c| !c.is_control())
        .take(200)
        .collect();
    if cleaned.trim().is_empty() {
        "file".to_string()
    } else {
        cleaned
    }
}

pub(super) fn unsupported(name: &str) -> AppError {
    AppError::Validation(format!(
        "{name}: unsupported file. Use JPG, PNG, WebP, GIF, MP4, WebM or MOV."
    ))
}

pub(super) fn too_large(name: &str, limit: usize) -> AppError {
    AppError::Validation(format!(
        "{name}: file is too large. The limit is {} MB.",
        limit / (1024 * 1024)
    ))
}

