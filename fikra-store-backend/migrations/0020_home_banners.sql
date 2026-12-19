-- Homepage slides and section flags live on the server so every visitor sees the same home page.
CREATE TABLE IF NOT EXISTS home_banners (
  id TEXT PRIMARY KEY,
  title_key TEXT NOT NULL DEFAULT '',
  body_key TEXT NOT NULL DEFAULT '',
  title_ar TEXT,
  body_ar TEXT,
  hue INTEGER NOT NULL DEFAULT 142,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  href TEXT NOT NULL DEFAULT '/shop',
  image TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS home_sections (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
  hero BOOLEAN NOT NULL DEFAULT TRUE,
  categories BOOLEAN NOT NULL DEFAULT TRUE,
  featured BOOLEAN NOT NULL DEFAULT TRUE,
  offers BOOLEAN NOT NULL DEFAULT TRUE,
  new_arrivals BOOLEAN NOT NULL DEFAULT TRUE,
  about BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO home_sections (id) VALUES (TRUE) ON CONFLICT (id) DO NOTHING;

INSERT INTO home_banners (id, title_key, body_key, hue, active, href, sort_order)
VALUES
  ('b1', 'home.hero1Title', 'home.hero1Body', 142, TRUE, '/shop', 0),
  ('b2', 'home.hero2Title', 'home.hero2Body', 28, TRUE, '/shop?offers=1', 1),
  ('b3', 'home.hero3Title', 'home.hero3Body', 210, TRUE, '/shop?cat=home', 2)
ON CONFLICT (id) DO NOTHING;
