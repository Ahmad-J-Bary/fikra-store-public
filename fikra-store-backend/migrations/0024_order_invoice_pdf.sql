ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS invoice_pdf_token TEXT,
    ADD COLUMN IF NOT EXISTS invoice_pdf_ready BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE orders
SET invoice_pdf_token = replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
WHERE invoice_pdf_token IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_invoice_pdf_token
    ON orders (invoice_pdf_token)
    WHERE invoice_pdf_token IS NOT NULL;
