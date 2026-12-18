-- Product media: a list of uploaded image URLs and one optional video URL.
ALTER TABLE products ADD COLUMN IF NOT EXISTS images TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE products ADD COLUMN IF NOT EXISTS video_url TEXT;

-- Uploaded files. The bytes live on disk, the record lives here.
CREATE TABLE IF NOT EXISTS media_files (
    id UUID PRIMARY KEY,
    url TEXT NOT NULL UNIQUE,
    file_name TEXT NOT NULL UNIQUE,
    original_name TEXT NOT NULL,
    mime TEXT NOT NULL,
    kind TEXT NOT NULL,
    size_bytes BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_media_kind ON media_files (kind);
CREATE INDEX IF NOT EXISTS idx_media_created ON media_files (created_at DESC);
