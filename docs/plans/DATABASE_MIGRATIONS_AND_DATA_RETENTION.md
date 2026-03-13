# Database Migrations and Data Retention

This document defines how schema and data migrations are tracked and how to retain existing data when changing the database.

---

## 1. Schema Migrations (Prisma)

- Prisma maintains the **`_prisma_migrations`** table automatically. It records every applied migration (name, checksum, applied_at, etc.).
- **Do not** disable or bypass this table.
- **Do:**
  - Use `prisma migrate dev` in development to create and apply migrations.
  - Use `prisma migrate deploy` in production (or as part of deploy) to apply pending migrations.
- **Do not:**
  - Use `db push` in production; it does not update the migrations table and can cause schema drift.
  - Edit a migration file after it has been applied in any environment. To fix a mistake, add a new migration.

---

## 2. Application-Level Data Migrations (DataMigration Table)

- For **one-off data migrations** (e.g. backfilling `User.roleId` from the legacy `User.role` enum), use an application-level tracking table so each script runs once per environment.
- **Table**: `data_migrations` (or `DataMigration` in Prisma).
  - Columns: `id` (e.g. UUID or serial), `name` (string, unique), `applied_at` (timestamp).
- **Runner**: A small script or startup step that:
  1. Reads a list of migration names (e.g. from a directory or a config array).
  2. For each name, checks if it exists in `data_migrations`.
  3. If not, runs the corresponding migration function (e.g. `backfill_user_role_id()`), then inserts the name and `applied_at` into `data_migrations`.
- This keeps **schema** in Prisma and **data backfills** in app code, both tracked and repeatable without re-running already-applied steps.

---

## 3. Data Retention Rules

- **Existing data must be retained** unless explicitly archived or purged by a documented process.
- **Schema changes that affect existing rows** must be backward-compatible or preceded by a data migration:
  - **Example – Role migration:** First run a data migration that sets `User.roleId` for every user (from a mapping of `User.role` enum to `AppRole.id`). Only after that migration has been applied everywhere, add a Prisma migration that makes `roleId` required and removes the `role` column and enum.
- **No destructive migrations without a prior step:** Do not drop columns or tables that contain user data until data has been migrated or archived elsewhere.
- **Backups:** Take a backup (or confirm an automated backup exists) before running any migration in production. Prefer running migrations during a maintenance window.

---

## 4. Documenting and Running Migrations

- Document this policy and the list of data migrations (and their order) in this file or a linked RUNBOOK.
- In CI/CD or deploy docs, state that production migrations run only after backup check or during maintenance; do not run them blindly on every deploy unless that is an explicit, safe choice.

---

## 5. Related Documents

- [BACKEND_REFACTORING.md](./BACKEND_REFACTORING.md) – Role migration steps.
- [DEVOPS_AND_PRODUCTION.md](./DEVOPS_AND_PRODUCTION.md) – Deploy and backups.
