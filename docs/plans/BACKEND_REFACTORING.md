# Backend Refactoring

This document specifies standardized API response envelope, pagination, role migration, and API versioning for the Copier Meter System backend.

---

## 1. Standardized API Response Envelope

Every API response should use a consistent shape so clients can handle success and errors uniformly.

### Success (with optional meta for lists)

```json
{
  "success": true,
  "data": { ... }
}
```

For list endpoints with pagination:

```json
{
  "success": true,
  "data": [ ... ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

### Error

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      { "path": "email", "message": "Invalid email format" }
    ]
  }
}
```

Suggested error codes: `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `UNAUTHORIZED`, `FORBIDDEN`, `INTERNAL_ERROR`.

### Implementation

- Add `core/utils/response.js` with helpers, e.g.:
  - `success(res, data, statusCode = 200)`
  - `successWithMeta(res, data, meta, statusCode = 200)`
  - `error(res, code, message, details = null, statusCode)` (statusCode derived from code if not provided)
- In the global error handler, map thrown errors (e.g. `ValidationError`, `NotFoundError`) to the error envelope and set status code.
- Controllers call `success(res, result)` or `successWithMeta(res, list, meta)` instead of `res.json(result)`.

---

## 2. Standardized Pagination

All list endpoints should accept the same query parameters and return the same meta shape.

### Query parameters

| Param     | Type   | Default | Description                    |
|----------|--------|---------|--------------------------------|
| `page`   | number | 1       | Page number (1-based).         |
| `limit`  | number | 20      | Items per page (cap at 100).  |
| `sortBy` | string | (varies)| Sort field.                    |
| `sortOrder` | string | `asc` | `asc` or `desc`.               |

### Meta object

- `page`, `limit`, `total`, `totalPages` (totalPages = ceil(total / limit)).

### Implementation

- Add `core/utils/pagination.js`:
  - `parsePagination(query)` -> `{ page, limit, skip, sortBy, sortOrder }` with defaults and caps.
  - `paginationMeta(total, page, limit)` -> `{ page, limit, total, totalPages }`.
- Add `core/schemas/common.schema.js` with a Zod schema for pagination query (page, limit, sortBy, sortOrder) and reuse in route validation.
- Repositories that support pagination accept `{ skip, take, orderBy }`; services use `parsePagination` and `paginationMeta` and return `{ data, meta }`.

---

## 3. Role Migration (Remove Legacy Enum)

Currently `User` has both `role` (enum) and `roleId` (FK to AppRole). The target state is only `roleId` (required).

### Steps (order matters; retain existing data)

1. **Backfill** (data migration, tracked in DataMigration table):
   - For every user where `roleId` is null, set `roleId` from a mapping of `User.role` enum -> existing `AppRole.id` (e.g. by matching AppRole.name to the enum value).
   - Run once per environment and record in DataMigration.

2. **Schema** (Prisma migration):
   - Make `User.roleId` required (non-nullable).
   - Remove `User.role` column and the `Role` enum from the schema.
   - Run after the backfill has been applied everywhere.

3. **Code**:
   - Remove all use of `User.role` and the `Role` enum from services, middleware, and seed.
   - Remove `requireAdmin`, `requireMeterOrAdmin`, `requireMeterUserOrAdmin`; use only `requirePermission(functionKey, level)`.
   - Remove `LEGACY_ROLE_PERMISSIONS` from constants; permission resolution uses only `user.appRole.permissions`.
   - Update seed to create only AppRoles and assign users via `roleId`.

---

## 4. API Versioning

- Prefix all API routes with a version: `/api/v1/`.
- Mount the module loader at `/api/v1` (e.g. `await registerModules(app, '/api/v1')`).
- Health and root can remain at `/api/health` and `/` if desired, or be under `/api/v1` for consistency.
- Document the version in the root response and in DEVOPS/API docs. Future breaking changes can introduce `/api/v2/` without changing v1.

---

## 5. Other Fixes (from plan)

- Wrap `unlockMonth` in `asyncHandler` in the reading controller.
- Remove dead `fibre_orders` cleanup code in `UserService.deleteUser()`.
- Remove or use `backend/src/middleware/permissions.js`; if unused, delete.
- Standardize branch null handling across services (document whether null means "all branches" or "none" and apply consistently).
- Ensure all DB access goes through repositories (no direct Prisma in services).

---

## 6. Related Documents

- [MODULAR_ARCHITECTURE.md](./MODULAR_ARCHITECTURE.md) – Module loader and structure.
- [DATABASE_MIGRATIONS_AND_DATA_RETENTION.md](./DATABASE_MIGRATIONS_AND_DATA_RETENTION.md) – Data migration and backfill rules.
- [SECURITY_HARDENING.md](./SECURITY_HARDENING.md) – Auth and CORS.
