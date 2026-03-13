# Frontend Refactoring

This document covers component extraction, form handling, shared utilities, and optional TypeScript migration for the Copier Meter System frontend.

---

## 1. Extract Reusable Components

Create shared components in `core/components/` and use them across modules to reduce duplication and keep UX consistent.

| Component | Purpose | Used in |
|-----------|---------|--------|
| **DataTable** | Sortable, filterable table with optional selection | Machines, Customers, Users, Readings, Consumables, Roles |
| **Modal** | Generic modal wrapper (overlay, title, body, footer, close) | Machine add/edit, User add/edit, Role edit, Import dialogs |
| **SearchInput** | Debounced search with clear button | List pages |
| **Pagination** | Page navigation (prev/next, page numbers, total) | Any paginated list |
| **LoadingSpinner** / **Skeleton** | Consistent loading states | All data-fetching views |
| **EmptyState** | "No data" message and optional action | Lists when empty |

Implementation notes:
- DataTable: accept columns config (key, label, sortKey?, render?), data array, loading, onSort, pagination meta, optional onSelect.
- Modal: controlled (open, onClose), title, children, optional footer; accessibility (focus trap, Escape to close).
- SearchInput: value, onChange, onClear, placeholder, debounce ms (e.g. 300).
- Pagination: meta (page, totalPages), onPageChange.

---

## 2. Form Handling

- Adopt **react-hook-form** with **Zod** for validation where possible.
- Benefits: declarative validation, less boilerplate than many useState fields, field-level errors.
- Use a shared resolver so Zod schemas can mirror backend rules (optionally share schema definitions if moving to a monorepo or shared package).
- Replace inline controlled components in Login, User create/edit, Role edit, Machine modal, and other forms with react-hook-form.

---

## 3. Extract Shared Utilities

- **CSV parsing**: Duplicated in ImportReadings and Machines. Extract to `core/utils/csv.js` (e.g. parseCSV(text), options for delimiter/headers) and use in both.
- **Formatting**: Extract to `core/utils/format.js` for dates (e.g. formatDate, formatDateTime) and numbers (e.g. formatNumber, formatCurrency) and use across components.

---

## 4. TypeScript Migration (Optional)

- Add `tsconfig.json` with `allowJs: true` for gradual migration.
- Prefer new files in `.tsx`/`.ts`; convert core first (api.js, AuthContext, ProtectedRoute, Layout), then modules.
- Use types for API responses (e.g. from openapi-typescript or hand-written types) to get type safety on API contracts.
- Do not block other refactors on TypeScript; treat as incremental improvement.

---

## 5. Error Handling

- Add error boundaries per major section or module (e.g. meter-readings, consumables) so one failure does not break the whole app.
- Standardize error toasts (e.g. message from API error envelope, fallback "Something went wrong").
- Configure React Query retry/retryDelay where appropriate.

---

## 6. Environment Configuration

- Centralize `VITE_*` env in a small module (e.g. `core/config.js` or `config.ts`) with defaults.
- Production build must set `VITE_API_URL=https://copiermeterapi.triadtech.co.za`; document in DEVOPS_AND_PRODUCTION.md.

---

## 7. Related Documents

- [ARCHITECTURE_OVERVIEW.md](./ARCHITECTURE_OVERVIEW.md) – Frontend module boundaries.
- [DEVOPS_AND_PRODUCTION.md](./DEVOPS_AND_PRODUCTION.md) – Build and env for cPanel.
