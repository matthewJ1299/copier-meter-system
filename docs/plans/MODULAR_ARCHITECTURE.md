# Modular Architecture

This document defines the target folder structure, module interface, and auto-loader design for the Copier Meter System so new modules can be added without editing core route or app code.

---

## 1. Goal

Each business domain module is a self-contained unit. Adding a module (e.g. Inventory, Ticketing) requires:

1. Create a folder under `modules/`
2. Implement the standard files (controller, service, repository, routes, schema)
3. Export the module manifest from `index.js`
4. Add any new Prisma models to the schema
5. No changes to `app.js` or a central route index

Shared infrastructure (auth, audit, error handling, validation) lives in `core/`.

---

## 2. Backend Folder Structure (Target)

```
backend/src/
  core/                          # Shared platform infrastructure
    config/
      index.js                   # Env config
      database.js                # Prisma client
    middleware/
      authenticate.js            # JWT verification
      authorize.js               # Permission checks
      validate.js                # Zod validation
      errorHandler.js            # Global error handler
      rateLimiter.js             # Rate limiting
      requestLogger.js           # Request logging
    utils/
      errors.js                  # Custom error classes
      permissions.js             # Permission resolution
      pagination.js              # Standardized pagination
      response.js                # Response envelope helper
    repositories/
      base.repository.js         # Base repository class
    schemas/
      common.schema.js           # Shared Zod schemas (pagination, UUID, etc.)
    constants/
      permissions.js             # Permission function keys

  modules/                       # Business domain modules
    auth/
      auth.controller.js
      auth.service.js
      auth.routes.js
      auth.schema.js
      index.js
    users/
      user.controller.js
      user.service.js
      user.repository.js
      user.routes.js
      user.schema.js
      index.js
    roles/
      role.controller.js
      role.service.js
      role.repository.js
      role.routes.js
      role.schema.js
      index.js
    customers/
      customer.controller.js
      customer.service.js
      customer.repository.js
      customer.routes.js
      customer.schema.js
      index.js
    machines/
      machine.controller.js
      machine.service.js
      machine.repository.js
      machine.routes.js
      machine.schema.js
      makeModel.controller.js
      makeModel.service.js
      makeModel.routes.js
      makeModel.schema.js
      index.js
    meter-readings/
      reading.controller.js
      reading.service.js
      reading.repository.js
      reading.routes.js
      reading.schema.js
      submission.repository.js
      export.service.js
      validation.service.js
      import.controller.js
      index.js
    consumables/
      consumable.controller.js
      consumable.service.js
      consumable.routes.js
      consumable.schema.js
      modelPart.repository.js
      partReplacement.repository.js
      import.controller.js
      index.js
    audit/
      audit.controller.js
      audit.service.js
      audit.routes.js
      index.js
    dashboard/
      dashboard.controller.js
      dashboard.service.js
      dashboard.routes.js
      index.js

  moduleLoader.js                 # Auto-discovers and registers modules
  app.js                          # Express app setup
```

---

## 3. Module Interface

Each module exposes a manifest via `index.js`. The loader uses this to mount routes and optionally to expose metadata (e.g. for a dashboard or admin UI).

### Manifest shape

```javascript
// modules/meter-readings/index.js
import readingRoutes from './reading.routes.js';

export default {
  id: 'meter-readings',
  name: 'Meter Readings',
  description: 'Capture and manage copier meter readings',
  routePrefix: '/readings',
  routes: readingRoutes,
  permissions: ['meters'],
  category: 'Operations',
};
```

| Field | Required | Description |
|-------|----------|-------------|
| `id` | Yes | Unique kebab-case identifier. |
| `routePrefix` | Yes | API path under `/api` (e.g. `/readings` -> `/api/readings`). |
| `routes` | Yes | Express Router instance. |
| `name` | No | Display name. |
| `description` | No | Short description. |
| `permissions` | No | Permission function keys this module uses (e.g. `['meters']`). |
| `category` | No | For grouping in UI (e.g. Operations, Admin). |

### Modules that mount multiple route prefixes

Some domains (e.g. machines + makes/models) need more than one prefix. Two options:

**Option A – Single module, router that mounts sub-routes:**

```javascript
// modules/machines/index.js
import { Router } from 'express';
import machineRoutes from './machine.routes.js';
import makeModelRoutes from './makeModel.routes.js';

const router = Router();
router.use('/machines', machineRoutes);
router.use('/', makeModelRoutes);  // /api/makes, /api/models

export default {
  id: 'machines',
  name: 'Machines',
  routePrefix: '',           // Mount at /api
  routes: router,
  permissions: ['copiers', 'machine_config'],
};
```

Then in `app.js` you mount modules with a non-empty `routePrefix` at `/api${routePrefix}`, and the "machines" module is mounted at `/api` (with care to avoid overwriting other modules). So the loader may treat empty `routePrefix` as "mount at /api" and the module's router itself defines `/machines`, `/makes`, `/models`.

**Option B – One manifest per logical module, but multiple route files:**  
Keep one `index.js` per domain and export a single router that mounts all related routes (as in Option A). The loader only needs one manifest per directory.

Recommended: **Option A**. Each module directory has one `index.js` exporting one `routes` object (a Router). If the module needs `/api/machines`, `/api/makes`, `/api/models`, its internal router mounts those paths and the module's `routePrefix` is `''` so it gets mounted at `/api`.

---

## 4. Module Loader Design

### moduleLoader.js

```javascript
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Load all modules from backend/src/modules and return their route configs.
 * Each module must export default { routePrefix, routes, ... }.
 * @returns {Promise<Array<{ routePrefix: string, routes: import('express').Router }>>}
 */
export async function loadModules() {
  const modulesDir = path.join(__dirname, 'modules');
  const entries = fs.readdirSync(modulesDir, { withFileTypes: true });
  const modules = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const modulePath = path.join(modulesDir, entry.name, 'index.js');
    if (!fs.existsSync(modulePath)) continue;

    const mod = await import(path.join(modulesDir, entry.name, 'index.js'));
    const def = mod.default;
    if (def && def.routes && typeof def.routePrefix === 'string') {
      modules.push({
        routePrefix: def.routePrefix,
        routes: def.routes,
        id: def.id,
        name: def.name,
      });
    }
  }

  return modules;
}

/**
 * Register all module routes on the Express app under /api (or /api/v1).
 * @param {import('express').Express} app
 * @param {string} apiPrefix - e.g. '/api' or '/api/v1'
 */
export async function registerModules(app, apiPrefix = '/api') {
  const modules = await loadModules();
  for (const { routePrefix, routes } of modules) {
    const mountPath = routePrefix ? `${apiPrefix}${routePrefix}` : apiPrefix;
    app.use(mountPath, routes);
  }
  return modules;
}
```

### App startup (app.js)

```javascript
import express from 'express';
import cors from 'cors';
import { config } from './core/config/index.js';
import { registerModules } from './moduleLoader.js';
import prisma from './core/config/database.js';
import { errorHandler } from './core/middleware/errorHandler.js';
import { NotFoundError } from './core/utils/errors.js';

const app = express();

app.use(cors({ /* ... */ }));
app.use(express.json());

app.get('/', (req, res) => { /* ... */ });

// Mount all modules under /api (or /api/v1)
await registerModules(app, '/api');

// Optional: health at /api/health from a core route or first module
app.use('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

app.use((req, res, next) => next(new NotFoundError('Route')));
app.use(errorHandler);

// start server...
```

Startup must be async (or use a top-level await if supported) so that `registerModules` can run before `app.listen`.

---

## 5. Frontend Folder Structure (Target)

```
frontend/src/
  core/
    components/
      Layout.jsx
      ProtectedRoute.jsx
      ErrorBoundary.jsx
      DataTable.jsx
      Modal.jsx
      SearchInput.jsx
      Pagination.jsx
      LoadingSpinner.jsx
      EmptyState.jsx
    context/
      AuthContext.jsx
    hooks/
      usePermissions.js
      usePagination.js
      useDebouncedSearch.js
    services/
      api.js
    utils/
      csv.js
      format.js
    constants/
      permissions.js

  modules/
    auth/
      pages/
        Login.jsx
    dashboard/
      pages/
        HomeDashboard.jsx
    meter-readings/
      pages/
        Dashboard.jsx
        Capture.jsx
        History.jsx
        ImportReadings.jsx
      services/
        readingsApi.js
    machines/
      pages/
        Machines.jsx
        MachineConfiguration.jsx
      components/
        MachineModal.jsx
        MeterBlocks.jsx
      services/
        machinesApi.js
        makesModelsApi.js
    customers/
      pages/
        Customers.jsx
        CustomerDetail.jsx
      services/
        customersApi.js
    consumables/
      pages/
        ConsumableOrders.jsx
        ConsumablesSummary.jsx
        ConsumableMachineDetail.jsx
        PartsPricing.jsx
        ModelParts.jsx
      services/
        consumablesApi.js
    users/
      pages/
        Users.jsx
        Roles.jsx
      services/
        usersApi.js
        rolesApi.js
    audit/
      pages/
        TransactionHistory.jsx
      services/
        auditApi.js

  App.jsx
  main.jsx
  index.css
```

Frontend modules are not auto-loaded by a runtime loader; routes are still declared in `App.jsx`. The modular layout is for clarity and consistency. Route definitions can be centralized in one place that imports from `modules/*/pages`, or derived from a static config that lists module routes and permissions.

---

## 6. Adding a New Backend Module (Checklist)

1. Create directory `backend/src/modules/<module-id>/`.
2. Add controller, service, repository (if needed), routes, schema.
3. Create `index.js` that exports `{ id, name, routePrefix, routes, permissions }`.
4. Add Prisma models and run `prisma migrate dev` if the module introduces new entities.
5. No edits to `app.js` or a central routes file; the loader picks up the new folder.

---

## 7. Related Documents

- [ARCHITECTURE_OVERVIEW.md](./ARCHITECTURE_OVERVIEW.md) – ERD, layers, module list.
- [BACKEND_REFACTORING.md](./BACKEND_REFACTORING.md) – Response envelope, pagination, API versioning.
