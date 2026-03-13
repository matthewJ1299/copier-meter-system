# Testing Strategy

This document defines framework choices, test structure, coverage targets, and E2E approach for the Copier Meter System.

---

## 1. Backend Testing

- **Framework**: Vitest (ESM-native, fast, compatible with the stack).
- **Unit tests**: Services and utils; mock repositories so business logic and helpers are tested in isolation.
- **Integration tests**: Repositories against a real test database (e.g. Prisma test utils or a dedicated test DB); test queries and transactions.
- **API tests**: Use Supertest to hit endpoints; test auth, validation, permissions, and response shape (envelope, status codes).
- **Target**: Aim for ~80% coverage on services and utils; critical paths (auth, readings, permissions) fully covered.

---

## 2. Frontend Testing

- **Framework**: Vitest + React Testing Library (RTL).
- **Unit tests**: Utility functions (e.g. csv, format, permission helpers).
- **Component tests**: Core reusable components (DataTable, Modal, SearchInput, Pagination, LoadingSpinner, EmptyState) with minimal mocks.
- **Integration tests**: Page-level components with mocked API (e.g. MSW – Mock Service Worker) to test user flows without a real backend.

---

## 3. E2E Testing

- **Framework**: Playwright (recommended for speed and reliability).
- **Scope**: Critical flows only: login, meter reading capture, submit month, export, user/role management. Run against a dedicated test environment or local stack.
- **CI**: Run E2E on a schedule or on release; ensure test env uses production-like config (e.g. same API URL pattern) without touching production data.

---

## 4. Related Documents

- [BACKEND_REFACTORING.md](./BACKEND_REFACTORING.md) – API envelope and pagination (test contracts).
- [DEVOPS_AND_PRODUCTION.md](./DEVOPS_AND_PRODUCTION.md) – CI pipeline and test execution.
