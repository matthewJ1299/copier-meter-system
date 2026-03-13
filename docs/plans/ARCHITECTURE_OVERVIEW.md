# Architecture Overview

This document describes the high-level architecture of the Copier Meter System: database ERD, layer diagram, and module boundaries.

**Production deployment (cPanel):** Frontend `https://copiermeter.triadtech.co.za` | Backend API `https://copiermeterapi.triadtech.co.za`

---

## 1. System Context

- **Backend:** Express.js with layered architecture (Routes -> Controllers -> Services -> Repositories -> Prisma/PostgreSQL).
- **Frontend:** React 18 + Vite + Tailwind + React Query.
- **Auth:** JWT with configurable roles (AppRole) and permission-based access.
- **Deployment:** cPanel; frontend and API on separate subdomains.

---

## 2. Database ERD

```mermaid
erDiagram
    AppRole ||--o{ User : "has many"
    User ||--o{ Reading : "captures"
    User ||--o{ Submission : "submits"
    User ||--o{ AuditLog : "generates"
    User ||--o{ PartReplacement : "records"

    Customer ||--o{ Machine : "owns"
    Make ||--o{ Model : "has many"
    Model ||--o{ Machine : "defines"
    Model ||--o{ ModelPart : "has many"

    Machine ||--o{ Reading : "has many"
    Machine ||--o{ PartReplacement : "has many"
    ModelPart ||--o{ PartReplacement : "tracks"

    AppRole {
        uuid id PK
        string name UK
        json permissions
    }

    User {
        uuid id PK
        string email UK
        string passwordHash
        string name
        enum role
        uuid roleId FK
        enum branch
    }

    Customer {
        uuid id PK
        string name
        string contactName
        string email
        string phone
        string address
        enum branch
        boolean isArchived
    }

    Make {
        uuid id PK
        string name UK
    }

    Model {
        uuid id PK
        uuid makeId FK
        string name
        enum paperSize
        enum modelType
        int machineLife
    }

    Machine {
        uuid id PK
        string machineSerialNumber UK
        uuid modelId FK
        uuid customerId FK
        string contractReference
        boolean monoEnabled
        boolean colourEnabled
        boolean scanEnabled
        boolean isActive
        boolean isDecommissioned
        enum branch
    }

    Reading {
        uuid id PK
        uuid machineId FK
        int year
        int month
        int monoReading
        int colourReading
        int scanReading
        int monoUsage
        int colourUsage
        int scanUsage
        string note
        enum branch
        uuid capturedBy FK
    }

    Submission {
        uuid id PK
        int year
        int month
        enum branch
        uuid submittedBy FK
    }

    AuditLog {
        uuid id PK
        uuid userId FK
        string action
        string entityType
        string entityId
        json details
    }

    ModelPart {
        uuid id PK
        uuid modelId FK
        string partName
        string itemCode
        enum partType
        enum tonerColor
        int expectedYield
        decimal costRand
        enum meterType
        enum branch
        boolean isActive
    }

    PartReplacement {
        uuid id PK
        uuid machineId FK
        uuid modelPartId FK
        datetime orderDate
        int priorReading
        int currentReading
        int usage
        float remainingTonerPercent
        boolean yieldMet
        int shortfallClicks
        int adjustedShortfallClicks
        decimal costPerClick
        decimal displayChargeRand
        int expectedYieldSnapshot
        decimal costRandSnapshot
        enum branch
        uuid capturedBy FK
    }

    DataMigration {
        string name UK
        datetime appliedAt
    }
```

**Note:** Prisma maintains `_prisma_migrations` for schema migration tracking. The `DataMigration` table is for application-level data migration scripts (e.g. backfills).

---

## 3. Backend Layer Diagram

```mermaid
flowchart TB
    subgraph client [Client]
        Browser[Browser]
    end

    subgraph api [API Layer]
        Routes[Routes]
        Middleware[Auth / Validate / CORS / Rate Limit]
    end

    subgraph app [Application Layers]
        Controllers[Controllers]
        Services[Services]
        Repositories[Repositories]
    end

    subgraph data [Data]
        Prisma[Prisma ORM]
        DB[(PostgreSQL)]
    end

    Browser --> Routes
    Routes --> Middleware
    Middleware --> Controllers
    Controllers --> Services
    Services --> Repositories
    Repositories --> Prisma
    Prisma --> DB
```

**Layer responsibilities:**

| Layer | Responsibility |
|-------|----------------|
| **Routes** | Mount endpoints; apply middleware (auth, validation). |
| **Controllers** | HTTP request/response only; delegate to services; use asyncHandler. |
| **Services** | Business logic and orchestration; use repositories; throw custom errors. |
| **Repositories** | Data access only; extend BaseRepository; no business logic. |
| **Prisma** | ORM; schema and migrations. |

---

## 4. Module Boundaries

### Backend modules (target)

| Module | Route prefix | Responsibility |
|--------|--------------|----------------|
| **auth** | `/api/auth` | Login, token refresh, /me. |
| **users** | `/api/users` | User CRUD. |
| **roles** | `/api/roles` | Role and permission matrix. |
| **customers** | `/api/customers` | Customer CRUD, archive. |
| **machines** | `/api/machines`, `/api/makes`, `/api/models` | Machines, makes, models. |
| **meter-readings** | `/api/readings` | Readings, submission lock, export, import. |
| **consumables** | `/api/consumables` | Model parts, part orders, toner alerts. |
| **audit** | `/api/audit` | Audit log history. |
| **dashboard** | `/api/dashboard` | Dashboard data. |

### Shared core (backend)

- **core/config** – Env, database client.
- **core/middleware** – Authenticate, authorize, validate, errorHandler, rateLimiter, requestLogger.
- **core/utils** – errors, permissions, pagination, response envelope.
- **core/repositories** – base.repository.js.
- **core/schemas** – common Zod schemas.
- **core/constants** – permissions (function keys).

### Frontend modules (target)

| Module | Route(s) | Responsibility |
|--------|----------|----------------|
| **auth** | `/login` | Login page. |
| **dashboard** | `/` | Home dashboard with module cards. |
| **meter-readings** | `/meter-readings`, `/capture`, `/history`, `/import-readings` | Readings UI. |
| **machines** | `/machines`, `/admin/machine-config` | Machines, make/model config. |
| **customers** | `/copier-service`, `/customers`, `/customers/:id` | Customers. |
| **consumables** | `/consumables/*` | Consumables orders, summary, parts. |
| **users** | `/users`, `/roles` | Users and roles. |
| **audit** | `/transaction-history` | Audit log viewer. |

### Shared core (frontend)

- **core/components** – Layout, ProtectedRoute, ErrorBoundary, DataTable, Modal, etc.
- **core/context** – AuthContext.
- **core/hooks** – usePermissions, usePagination, useDebouncedSearch.
- **core/services** – api.js (Axios instance).
- **core/utils** – csv, format.
- **core/constants** – permissions.

---

## 5. Data Flow Summary

1. **Request:** Browser -> API (copiermeterapi.triadtech.co.za) -> CORS, rate limit, auth, validate -> Controller.
2. **Business:** Controller -> Service -> Repository(ies) -> Prisma -> PostgreSQL.
3. **Response:** Service result -> Controller -> standardized envelope (`success`, `data`, `meta`/`error`) -> Browser.
4. **Frontend:** React app (copiermeter.triadtech.co.za) uses VITE_API_URL to call API; AuthContext holds user and permissions; ProtectedRoute and permission checks guard routes and UI.

---

## 6. Related Documents

- [MODULAR_ARCHITECTURE.md](./MODULAR_ARCHITECTURE.md) – Folder structure, module interface, auto-loader.
- [BACKEND_REFACTORING.md](./BACKEND_REFACTORING.md) – Response envelope, pagination, API versioning.
- [DATABASE_MIGRATIONS_AND_DATA_RETENTION.md](./DATABASE_MIGRATIONS_AND_DATA_RETENTION.md) – Migrations table, data retention.
- [DEVOPS_AND_PRODUCTION.md](./DEVOPS_AND_PRODUCTION.md) – cPanel deploy, env, CORS, SSL.
