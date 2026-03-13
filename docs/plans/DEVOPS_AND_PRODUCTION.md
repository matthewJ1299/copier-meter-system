# DevOps and Production Readiness

This document covers cPanel deployment, env vars, CORS, SSL, backups, CI/CD, and monitoring for the Copier Meter System.

**Production URLs (Triad Tech):**
- Frontend: `https://copiermeter.triadtech.co.za`
- Backend API: `https://copiermeterapi.triadtech.co.za`

---

## 1. cPanel Deployment

### Backend (copiermeterapi.triadtech.co.za)

- Use cPanel **Setup Node.js App** (or equivalent) to run the Express app.
- Set environment variables in cPanel for the Node app:
  - `NODE_ENV=production`
  - `DATABASE_URL` (PostgreSQL connection string)
  - `JWT_SECRET` (strong, 256-bit+)
  - `JWT_EXPIRES_IN` (e.g. 8h or 15m if using refresh tokens)
  - `FRONTEND_URL=https://copiermeter.triadtech.co.za` (for CORS)
  - Any other required vars from `.env.example`
- Use the process manager provided by cPanel (or PM2 if available) so the app restarts on failure.
- Run `prisma migrate deploy` as part of deploy or manually after uploading code; never use `db push` in production.
- Application root: point to the directory that contains `package.json` and the built or runnable app (e.g. `backend/` or project root if backend is in a subfolder).

### Frontend (copiermeter.triadtech.co.za)

- Build locally or in CI with production API URL:
  - `VITE_API_URL=https://copiermeterapi.triadtech.co.za`
- Upload the contents of `frontend/dist/` to the document root for the subdomain (or the folder configured as document root for copiermeter.triadtech.co.za).
- Ensure index.html and assets are served; SPA fallback (all routes to index.html) if the app uses client-side routing.

### Database

- PostgreSQL must be available (cPanel PostgreSQL addon or remote DB). Ensure `DATABASE_URL` matches the environment (production DB for production app).
- Run migrations only after backup or during a maintenance window; see DATABASE_MIGRATIONS_AND_DATA_RETENTION.md.

### SSL

- Use cPanel SSL/TLS (e.g. Let's Encrypt) for both subdomains so frontend and API are served over HTTPS only.

---

## 2. Environment Variables

| Variable | Backend | Frontend (build-time) | Description |
|----------|---------|------------------------|-------------|
| `NODE_ENV` | Yes | - | `production` on cPanel |
| `DATABASE_URL` | Yes | - | PostgreSQL URL |
| `JWT_SECRET` | Yes | - | Strong secret for signing |
| `JWT_EXPIRES_IN` | Yes | - | Access token expiry |
| `FRONTEND_URL` | Yes | - | `https://copiermeter.triadtech.co.za` (CORS) |
| `PORT` | Yes | - | Port Node listens on (cPanel may set this) |
| `VITE_API_URL` | - | Yes | `https://copiermeterapi.triadtech.co.za` for production build |

Document all required and optional variables in `.env.example` with no real values.

---

## 3. CORS and Security

- Backend CORS in production must allow only `https://copiermeter.triadtech.co.za`. No wildcard. Use `FRONTEND_URL` to configure the allowed origin.
- Frontend must call the API at `https://copiermeterapi.triadtech.co.za` (via `VITE_API_URL` at build time).

---

## 4. CI/CD (GitHub Actions or Manual)

- **CI steps**: Lint (ESLint, Prettier), type check (if TypeScript), unit and integration tests, build frontend (with production `VITE_API_URL`), build backend artifact (e.g. zip or prepare for upload).
- **Deploy**: For cPanel, deploy is often manual (upload via FTP/File Manager) or via a script (rsync/scp). Document the exact steps in this doc or a RUNBOOK.
- Do not run migrations automatically against production in CI unless intentional; prefer manual or a dedicated deploy step with backup verification.

---

## 5. Database Backups

- Rely on cPanel backup or hosting provider backups for PostgreSQL. Verify that backups run daily and include the database.
- Document how to restore from backup and where backups are stored.

---

## 6. Monitoring and Logging

- **Health**: Expand `/api/health` to check DB connectivity (e.g. `prisma.$queryRaw` or simple connect).
- **Logging**: Use structured logging (e.g. pino); avoid raw `console.log` in production.
- **Error tracking**: Integrate Sentry (or similar) for backend and frontend to capture unhandled errors and failed requests.

---

## 7. Related Documents

- [DATABASE_MIGRATIONS_AND_DATA_RETENTION.md](./DATABASE_MIGRATIONS_AND_DATA_RETENTION.md) – Migrations and data retention.
- [SECURITY_HARDENING.md](./SECURITY_HARDENING.md) – CORS, secrets, helmet, rate limiting.
