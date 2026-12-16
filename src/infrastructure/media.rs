use crate::application::ports::FileStorage;
use std::path::PathBuf;

/// Stores media files on the local disk under `MEDIA_DIR`.
pub struct DiskStorage {
    dir: PathBuf,
    quota_bytes: i64,
}

impl DiskStorage {
    pub fn new(dir: PathBuf, quota_bytes: i64) -> Self {
        Self { dir, quota_bytes }
    }
}

impl FileStorage for DiskStorage {
    fn media_dir(&self) -> PathBuf {
        self.dir.clone()
    }

    fn quota_bytes(&self) -> i64 {
        self.quota_bytes
    }
}
