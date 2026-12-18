-- Store branding lives on the server so every visitor sees the same logo.
-- The logo is also the browser tab icon, so there is one image only.
CREATE TABLE IF NOT EXISTS store_branding (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
  store_name TEXT NOT NULL DEFAULT '',
  logo_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO store_branding (id) VALUES (TRUE) ON CONFLICT (id) DO NOTHING;
