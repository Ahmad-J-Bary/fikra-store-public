CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY,
    kind TEXT NOT NULL DEFAULT 'order',
    title_ar TEXT NOT NULL,
    title_en TEXT NOT NULL,
    body_ar TEXT NOT NULL DEFAULT '',
    body_en TEXT NOT NULL DEFAULT '',
    link TEXT NOT NULL DEFAULT '',
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS activity_log (
    id UUID PRIMARY KEY,
    actor TEXT NOT NULL,
    action_ar TEXT NOT NULL,
    action_en TEXT NOT NULL,
    target_ar TEXT NOT NULL DEFAULT '',
    target_en TEXT NOT NULL DEFAULT '',
    kind TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(read_at);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_log(created_at DESC);
