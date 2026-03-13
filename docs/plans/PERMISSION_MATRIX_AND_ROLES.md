# Configurable Roles and Read/Write Permission Matrix

## Goal

- **Roles are configurable**: When adding a role, you set a **role name** and then choose permissions from a **matrix by function** (Meters, Copiers, Customers, etc.).
- **Read vs Write per function**: Each function has **Read** and **Write**. Selecting **Write** automatically grants **Read** (UI and backend).
- **Users get a role**: Assign one role to a user; they get exactly that set of permissions.
- **UI and routing**: Users do **not** see sidebar items or reach pages for which they lack permission. Direct URL access to forbidden pages redirects to **home** (authenticated) or **login** (unauthenticated).

---

## 1. Permission Matrix by Function

Functions (areas) and their permissions:

| Function | Read | Write | Notes |
|----------|------|--------|------|
| **Meters** | View capture, history, readings | Submit/capture readings, export | Import readings / delete / unlock can be Write or a separate "Import" flag; recommend part of Meters Write for simplicity. |
| **Copiers** | List/view machines | Create, edit, decommission, delete, import machines | |
| **Customers** | List/view customers | Create, edit, archive, delete customers | |
| **Consumables** | View orders, summary, machine consumable history | Record part orders | Model parts CRUD (Parts & Pricing) can be same Write or separate; recommend **Consumables config** as separate function below. |
| **Consumables config** | View model parts, makes/models used by consumables | Create/edit/delete model parts, import part orders, delete order records | "Parts & Pricing" admin area. |
| **Machine config** | View makes and models | Create/edit/delete makes and models | Dropdowns for machine form. |
| **Users** | List/view users | Create, edit, delete users, assign roles | |
| **Audit** | View transaction history | N/A | Read-only function. |
| **Dashboard** | View home dashboard | N/A | Implicit for any logged-in user with at least one read permission. |

**Rule**: For every function, if a role has **Write**, it is treated as having **Read** as well (enforced in backend and when building sidebar).

---

## 2. Data Model

### 2.1 New model: `Role`

- **Role** (table `roles`):
  - `id` (UUID, PK)
  - `name` (String, unique) – e.g. "Branch Manager", "Read-only Analyst"
  - `permissions` (Json) – structure below
  - `createdAt`, `updatedAt`

**Recommended `permissions` JSON shape** (easy to add functions later):

```json
{
  "meters": { "read": true, "write": true },
  "copiers": { "read": true, "write": true },
  "customers": { "read": true, "write": false },
  "consumables": { "read": true, "write": true },
  "consumables_config": { "read": true, "write": false },
  "machine_config": { "read": true, "write": false },
  "users": { "read": true, "write": true },
  "audit": { "read": true }
}
```

- **User** table changes:
  - Add `roleId` (String?, FK to `roles`). **Nullable** so existing rows are valid without change.
  - **Keep existing `role` (enum) permanently** for the migration period; do not drop or nullify it. All existing data stays intact.

---

### 2.2 Backwards-compatible migration (no data loss)

**Principles**:
- Only **add** new tables and columns; **do not** drop columns, remove enums, or delete user data.
- Existing `User.role` (enum) remains in the schema and is never cleared. It stays as the source of truth for users who do not yet have `roleId`, and as a fallback if `roleId` is null.
- Application logic supports **both** `roleId` (new) and `role` (legacy) so every existing user continues to work with no downtime.

**Migration steps** (in order):

1. **Create new structures only**
   - Add `Role` model (table `roles`) with `id`, `name`, `permissions` (Json), `createdAt`, `updatedAt`.
   - Add `User.roleId` (String?, optional, FK to `roles.id`). No default; existing users keep `roleId = null`.
   - Do **not** remove or alter `User.role` or the `Role` enum.

2. **Seed roles that mirror current behaviour**
   - Create one seeded role per current enum value, with a **stable name** used only for mapping (e.g. "admin", "management", "meter_user", "capturer", "user", "sales_agent"). Use the same string as the enum value so mapping is trivial.
   - Define each role’s `permissions` JSON to match current app behaviour (e.g. admin = all read+write; capturer = meters read+write only; etc.).
   - Run seed (or a one-off migration script) so these rows exist before any backfill.

3. **Backfill `User.roleId` from existing `User.role`**
   - For each user where `roleId IS NULL`, set `roleId` to the seeded role whose `name` equals the user’s current `role` enum value (e.g. user.role = 'meter_user' -> roleId = id of role where name = 'meter_user').
   - Do this in a **data migration** (e.g. Prisma migrate or a script that runs after the schema migration). Use a single UPDATE per enum value to avoid N+1 and to keep the migration reversible (you can set `roleId` back to NULL if needed).
   - After backfill, every user has both `role` and `roleId` set; no rows are deleted or left invalid.

4. **Application logic: resolve permissions with fallback**
   - When loading the current user (login, getMe, or on each request):
     - If `user.roleId` is set: load `Role` by `roleId` and use `Role.permissions` as the source of truth.
     - If `user.roleId` is null (e.g. a new deployment that hasn’t run backfill yet, or an edge case): **fallback** to the legacy `user.role` enum and use a **fixed mapping** (e.g. in code: enum `admin` -> full permissions, `meter_user` -> meters/copiers/customers/consumables read+write, etc.) so behaviour is unchanged and no user loses access.
   - New user create/update: set both `roleId` (from the role dropdown) and, for backwards compatibility, keep writing `role` from a mapping (e.g. "Admin" role -> enum `admin`) so that if something still reads the enum, it works. Alternatively, only set `roleId` and treat `role` as deprecated read-only for legacy; either way, no data loss.

5. **Optional later cleanup (do not do in initial migration)**
   - Only after the new permission system has been live for a long time and all code paths use `roleId` + permissions: consider making `roleId` required (add a default to the "meter_user" role for any nulls, then alter column to NOT NULL) and then, in a **separate** future migration, drop the `role` column and possibly the enum. This is not required for backwards compatibility or for the new feature set.

**Data integrity checklist**:
- No `DELETE` on `users` or other app data.
- No `DROP COLUMN` on `users.role`.
- No `ALTER COLUMN role` to nullable or default that changes existing values.
- Backfill only **sets** `users.roleId`; it does not clear `users.role`.
- If backfill fails partway, re-running it is idempotent (only update where `roleId IS NULL`).

---

## 3. Backend

### 3.1 Resolving permissions

- **Login / getMe**: Load user with `role: { select: { id, name, permissions: true } }` when `user.roleId` is set. Include in response a **resolved permissions** object (e.g. `permissions: { meters: { read: true, write: true }, ... }`). Do **not** send raw role ID/name to client if you want to hide role names; sending permissions is enough.
- **Backwards compatibility**: If `user.roleId` is null, **do not** load from `Role`. Instead, compute permissions from `user.role` (legacy enum) using a fixed mapping in code (e.g. `admin` -> full permissions, `meter_user` -> meters/copiers/customers/consumables read+write, `capturer` -> meters only, etc.) so existing users and any rows not yet backfilled keep the same access. This ensures no data loss and no broken access after deploy.
- **JWT**: Either store `roleId` (and load permissions per request) or store a short list of permission keys in the token. Recommendation: load role and permissions on each request from `user.roleId` when set; when `roleId` is null, use the same legacy enum mapping so behaviour is identical.
- **Middleware**: Create `requirePermission(functionKey, 'read' | 'write')`. Implementation: resolve permissions from role (via `roleId` + Role.permissions) or from legacy enum mapping when `roleId` is null. If user has no role or no permissions for the key, deny. For write, require `write === true` (read is implied). If check fails, return 403.

### 3.2 Route-to-permission mapping

| Route area | Read permission | Write permission |
|------------|------------------|-------------------|
| Dashboard | (any authenticated) | - |
| Readings (meters) | meters | meters |
| Machines (copiers) | copiers | copiers |
| Customers | customers | customers |
| Consumables (orders, summary, history) | consumables | consumables |
| Consumables (model parts, import/delete orders) | consumables_config | consumables_config |
| Makes/Models | machine_config | machine_config |
| Users | users | users |
| Audit | audit | - |

Apply `requirePermission` (or a small wrapper per route file) so every endpoint checks the correct permission. Remove legacy role-based middleware (`requireAdmin`, `requireMeterOrAdmin`, etc.) in favour of permission checks.

### 3.3 Roles API (admin-only by permission)

- **List roles**: `GET /api/roles` – require `users` read (or write).
- **Create role**: `POST /api/roles` – require `users` write. Body: `{ name, permissions }`. Validate structure; ensure write implies read when saving.
- **Update role**: `PUT /api/roles/:id` – require `users` write.
- **Delete role**: `DELETE /api/roles/:id` – require `users` write. Reject if any user has this role (or reassign to a default role first).

When creating/updating a role, **enforce in backend**: for each function, if `write === true` then set `read = true` in stored permissions.

---

## 4. Frontend

### 4.1 Permissions in context

- **AuthContext** (or equivalent): After login / getMe, store `user` and `permissions` (the resolved object from API). Expose helpers, e.g.:
  - `canRead(functionKey)`
  - `canWrite(functionKey)` (implies canRead for that function)
- Use these everywhere instead of `isAdmin`, `isCapturer`, etc.

### 4.2 Role management UI (Users area)

- **Roles list**: New page or section under Users: list roles with name and a short summary of permissions (e.g. "Meters R/W, Customers R, …"). Only visible if `canRead('users')`.
- **Add/Edit role**:
  - Field: Role name.
  - **Matrix**: One row per function (Meters, Copiers, Customers, Consumables, Consumables config, Machine config, Users, Audit). Columns: Read, Write (checkboxes). Rule: when user checks **Write**, automatically check **Read** and disable Read (or keep Read checked and readonly) so Write always implies Read.
  - Save: send `{ name, permissions }` to API.
- **User form** (create/edit user): **Role** dropdown listing roles (by name). User gets exactly that role’s permissions. Only if `canWrite('users')`.

### 4.3 Sidebar (navigation)

- **Build nav from permissions**: Do not hardcode by role name. For each menu item (Meters, Copiers, Customers, Consumables, Machine config, Users, Audit), show the item only if `canRead(<corresponding function>)`. Children (e.g. Monthly Capture, History under Meters) follow the same function’s read permission.
- Home/Dashboard: show if user is authenticated (or if they have at least one read permission).
- No menu item for a function the user cannot read.

### 4.4 Route protection and redirects

- **Authenticated**: User has valid token but hits a route that requires a permission they don’t have.
  - **Behaviour**: Redirect to **home** (`/`) and optionally show a short message (e.g. "You don’t have access to that page").
- **Unauthenticated**: No token or invalid/expired.
  - **Behaviour**: Redirect to **login** (`/login`), with `state.from` so after login they can be sent back to the intended URL if they then have permission.
- **Implementation**:
  - **ProtectedRoute** (or a wrapper): Accept a permission, e.g. `requiredPermission="meters.read"`. If not logged in → redirect to `/login`. If logged in but `!canRead('meters')` (or canRead for that route’s function) → redirect to `/`.
  - Apply `requiredPermission` (or equivalent) to every route that corresponds to a function so direct URL entry is enforced.

### 4.5 Page-level consistency

- On each page, hide actions (buttons/links) that require write when `!canWrite(functionKey)`. Even if someone tampers with the UI, the API will return 403 for write operations without permission.

---

## 5. Implementation Order

1. **Schema migration (backwards-compatible)**
   - Add `Role` model only; add `User.roleId` as nullable FK. Do not remove or change `User.role` or the Role enum.
   - Run Prisma migrate so the new table and column exist; existing user rows are unchanged.
2. **Seed and backfill**
   - Seed one role per legacy enum value (admin, management, meter_user, capturer, user, sales_agent) with matching `permissions` JSON.
   - Run a one-off backfill: `UPDATE users SET role_id = <role id> WHERE role = '<enum>' AND role_id IS NULL` (or equivalent per enum value). After this, every user has `roleId` set; `role` column is left intact.
3. **Backend**
   - Permissions resolution: when `roleId` is set use Role.permissions; when null use legacy enum mapping (no data loss, same behaviour).
   - `requirePermission` middleware; replace role checks with permission checks on all routes; add Roles CRUD API with `users` write permission.
4. **Frontend**
   - Auth context with `permissions` and `canRead`/`canWrite`; sidebar built from permissions; route guard with redirect to home (no permission) or login (not authenticated); role management UI (matrix with write => read); user form role dropdown.
5. **Optional later cleanup**
   - Only after the new system is stable: consider making `roleId` required and, in a separate migration, dropping `User.role` and the enum. Not required for the new feature set.

---

## 6. Summary

- **Roles** are named and have a **permission matrix** by function (Meters, Copiers, Customers, Consumables, Consumables config, Machine config, Users, Audit), each with Read and optionally Write; **Write implies Read**.
- **Users** are assigned one role and get that role’s permissions.
- **Sidebar** shows only items for which the user has at least Read; **direct URL** to a forbidden page redirects to **home** (if authenticated) or **login** (if not).
- Backend and frontend consistently use the same permission keys and rules.
- **Migration is backwards compatible**: only new table and nullable `User.roleId` are added; existing `User.role` is kept and never dropped or cleared. Permissions are resolved from `roleId` when set, and from the legacy `role` enum when `roleId` is null, so no user loses access and no data is lost.
