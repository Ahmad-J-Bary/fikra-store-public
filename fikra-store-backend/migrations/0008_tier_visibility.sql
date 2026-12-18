-- Each customer type (retail, half, wholesale) can be blocked per product and per category.
ALTER TABLE products ADD COLUMN IF NOT EXISTS visible_to_retail BOOLEAN NOT NULL DEFAULT TRUE;

-- Categories used to live in the browser only. They now carry their own switches.
ALTER TABLE categories ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE categories ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';
ALTER TABLE categories ADD COLUMN IF NOT EXISTS visible_to_retail BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE categories ADD COLUMN IF NOT EXISTS visible_to_half BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE categories ADD COLUMN IF NOT EXISTS visible_to_wholesale BOOLEAN NOT NULL DEFAULT TRUE;
