-- Order statuses are new, confirmed, completed and cancelled only.
UPDATE orders SET status = 'confirmed' WHERE status IN ('preparing', 'ready');
