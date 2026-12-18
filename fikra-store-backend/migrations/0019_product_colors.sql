-- Optional product colors. Each entry holds a name and an optional image from the media library.
ALTER TABLE products ADD COLUMN IF NOT EXISTS colors TEXT NOT NULL DEFAULT '[]';
