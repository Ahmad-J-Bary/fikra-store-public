---
name: fikra-otp-login
description: Change customer phone OTP login for Fikra Store. Use when editing OTP request or verify, the login form, checkout phone verification, or WhatsApp delivery of the login code.
---

# Fikra OTP login

Customer sign-in is a 6-digit phone code. The code is hashed with Argon2 before it is stored. Verification opens a `session` cookie.

## Delivery

- If WhatsApp Cloud API credentials are set, send the code through `WhatsAppOtpProvider`. Do not return the code in the HTTP response.
- If those credentials are missing and `APP_ENV` is not production, return the code from `POST /api/v1/auth/otp/request` and show it inside the customer login form and the checkout verification step.
- Production never returns the code. Do not write the code to the server log.

## Do not change casually

- Resend cooldown, expiry, attempt limit, and single use
- Phone digit normalization
- Session creation after a successful verify

Tests replace the OTP provider with `CapturingOtp`. Those tests read the code from the provider, not from the HTTP body.
