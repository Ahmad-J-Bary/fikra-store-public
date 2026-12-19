-- Last stored USD sell rate. Storefront prices use this row, not a live scrape.
CREATE TABLE IF NOT EXISTS store_exchange_rate (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
  usd_to_syp DOUBLE PRECISION,
  source TEXT NOT NULL DEFAULT 'sp-today.com',
  mode TEXT NOT NULL DEFAULT 'live' CHECK (mode IN ('live', 'manual')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO store_exchange_rate (id) VALUES (TRUE) ON CONFLICT (id) DO NOTHING;
