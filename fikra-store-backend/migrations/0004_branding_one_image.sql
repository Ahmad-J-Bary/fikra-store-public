-- The logo and the tab icon are one image. Keep the old icon as the logo.
-- Ensure the legacy column exists so this migration is safe on any database.
ALTER TABLE store_branding ADD COLUMN IF NOT EXISTS favicon_url TEXT;
UPDATE store_branding SET logo_url = COALESCE(logo_url, favicon_url) WHERE favicon_url IS NOT NULL;
ALTER TABLE store_branding DROP COLUMN IF EXISTS favicon_url;