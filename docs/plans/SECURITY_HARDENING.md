# Security Hardening

This document covers authentication improvements, security middleware, secrets management, and data protection for production (cPanel: copiermeter.triadtech.co.za / copiermeterapi.triadtech.co.za).

---

## 1. Authentication Improvements

- **Refresh tokens**: Implement a `RefreshToken` table and `/auth/refresh` endpoint. Use short-lived access tokens (e.g. 15 min) and long-lived refresh tokens (e.g. 7 days) stored in httpOnly cookies to reduce token theft impact.
- **Password policy**: In auth schema (Zod), enforce minimum complexity (length, and optionally mix of character types); avoid "min 6 chars" only.
- **Account lockout**: Track failed login attempts per identifier (e.g. email or IP); lock or throttle after N failures (e.g. 5) for a cooldown period.
- **Logout**: Add `/auth/logout` to invalidate the refresh token server-side (delete or revoke the token record).

---

## 2. Security Middleware

- **helmet**: Add `helmet()` for security headers (CSP, HSTS, X-Frame-Options, etc.).
- **express-rate-limit**: Apply rate limiting to auth routes (e.g. 5 login attempts per minute per IP); optionally stricter for password-related endpoints.
- **CORS**: In production allow only the frontend origin: `https://copiermeter.triadtech.co.za`. Backend is at `https://copiermeterapi.triadtech.co.za`. Set `FRONTEND_URL` (or `CORS_ORIGIN`) to the frontend URL; no wildcard origins in production.
- **HTTPS**: Enforce HTTPS in production; cPanel/SSL handles certificates for both subdomains.

---

## 3. Secrets Management

- Restore **.env.example** with all required variables documented (no real values): e.g. `DATABASE_URL`, `PORT`, `NODE_ENV`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `FRONTEND_URL`, and any optional ones.
- Validate required env vars on startup (e.g. with Zod) and fail fast with a clear message if missing.
- Use a strong JWT secret (min 256-bit); generate with a secure random source for production.

---

## 4. Data Protection

- Never return `passwordHash` (or similar) in API responses; ensure Prisma selects and serialization exclude it.
- Sanitize audit log details so they do not store passwords or other sensitive data.
- Consider GDPR-style data export/delete capability if required.

---

## 5. Related Documents

- [BACKEND_REFACTORING.md](./BACKEND_REFACTORING.md) – Role migration and API shape.
- [DEVOPS_AND_PRODUCTION.md](./DEVOPS_AND_PRODUCTION.md) – cPanel env and SSL.
