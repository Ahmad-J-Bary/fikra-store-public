-- The store WhatsApp number now lives on the server, so a new order can be
-- sent to the store owner automatically over WhatsApp.
ALTER TABLE store_branding ADD COLUMN IF NOT EXISTS whatsapp TEXT NOT NULL DEFAULT '';
UPDATE store_branding SET whatsapp = '963947986971' WHERE whatsapp = '';
