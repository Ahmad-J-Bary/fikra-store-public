---
name: fikra-otp-login
description: Change customer and marketer email login for Fikra Store. Use when editing register, login, remember me, forgot password, checkout sign-in, or marketer apply.
---

# Fikra email login

Customer and marketer sign-in use email and password. Phone stays a contact field. Checkout requires a signed-in customer session and does not ask for a code.

## Delivery

- Register, login, forgot, and reset live on the Rust API under `/api/v1/auth`.
- Marketer apply and login use email. Duplicate checks use email uniqueness.
- Forgot password sends mail through Gmail SMTP when `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` are set.
- If SMTP is unset and `APP_ENV` is not production, `POST /api/v1/auth/password/forgot` may return `resetUrl` so the link can be opened locally.
- Production never returns the reset link. Do not write the token to the server log.

## Do not change casually

- Argon2 password hashes
- SHA-256 session and reset-token hashes
- Remember-me cookie lifetime: 30 days when checked, browser session when unchecked, on both login and register
- Session creation after a successful register or login
