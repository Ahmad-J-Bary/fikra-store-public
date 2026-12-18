---
name: security-auth-otp
description: Dedicated security engineering and review skill for authentication, Phone OTP, sessions, CSRF, RBAC, and image uploads (FEAT-001 and FEAT-002). Use before, during, and after implementing or reviewing any auth, session, OTP, or upload code in store-backend or store-clients.
---

# Security Gate: Auth, OTP, Sessions & Uploads

Enforce every control from `store-backend/docs/07-security-threat-model.md` and `06-otp-and-storage-architecture.md` before any `FEAT-001` or `FEAT-002` change is considered complete.

## Mandatory verification checklist

### 1. Customer Phone OTP (`FEAT-001`)
- **CSPRNG codes:** Generate 6-digit codes exclusively from OS CSPRNG (`OsRng` / `getrandom`), never deterministic or predictable PRNGs.
- **No plaintext OTP in DB or logs:** Store `HMAC-SHA256(OTP_HMAC_SECRET, challenge_id || phone || code)` and compare in constant time (`subtle` / HMAC verify). Never log the code or `OTP_API_KEY`.
- **Anti-toll-fraud & brute-force:** Enforce `OTP_ALLOWED_COUNTRY_CODES`, `Turnstile` check on web OTP requests, 60s resend cooldown, invalidate previous unconsumed challenges for the phone, global hourly cap (`OTP_MAX_PER_HOUR`), and atomic SQL `attempts < max_attempts` (5 max, 300s TTL).
- **Production boot guard:** Verify `AppConfig` still refuses `APP_ENV=production` with `OTP_PROVIDER=mock` or `OTP_HMAC_SECRET.len() < 32`.

### 2. Admin Auth & Sessions (`FEAT-001`)
- **No public admin registration:** Admin creation occurs only via `seed_admin.rs`.
- **Argon2id protection:** Execute inside `spawn_blocking` guarded by `Semaphore(4)` + IP/email rate limiting (`tower_governor`).
- **Session isolation & revocation:** Hash session tokens before storing in `admin_sessions` (12h TTL) / `customer_sessions` (30d TTL). Check `revoked_at IS NULL AND expires_at > now() AND user.is_active = true` on **every** authenticated request.
- **Transport boundaries:**
  - Web: `httpOnly; Secure; SameSite=Lax; Path=/` cookies (`__Host-admin_sid`, `__Host-shop_sid`) via Caddy Same-Origin + strict `Origin` header check against `CORS_ALLOWED_ORIGINS` on mutating endpoints.
  - Tauri: `Bearer` token stored only in OS Keyring (`credentials: "omit"` in web fetch wrapper).

### 3. Admin Image Upload (`FEAT-002`)
- Enforce `<= 5 MB` limit at proxy and Axum layer.
- Validate Magic Bytes (`infer`), reject `SVG` and `HTML` completely, re-encode to WebP via `image` inside `spawn_blocking` to strip EXIF/metadata, and store only `object_key` in PostgreSQL.

## Independent review requirement

Auth and upload changes are **High Risk** (`ROUTING-POLICY.md` §6.1–6.2). The implementing model/run must never self-certify security; require an independent reviewer (`egm-review` / separate model run) or explicitly mark the review gap if unavailable.
