# Performance Audit

Summary of N+1 query review and frontend bundle analysis for the Copier Meter System.

---

## 1. Backend – N+1 and query patterns

### Repositories reviewed

- **UserRepository**: `findAll` and `findByIdWithRole` use a single `findMany`/`findUnique` with `include: { appRole }`. No N+1.
- **MachineRepository**: `findActive` and `findMany` use `include: { model: { include: { make: true } }, customer: true }`. Single query.
- **ReadingRepository**: `findByYearMonth`, `findByMachineIdsAndYearMonth`, `findLatestByMachineIds` use batch `findMany` with `machineId: { in: machineIds }`. No per-row queries.
- **CustomerService.getCustomer**: One `findUnique` with `include: { machines: { include: { model: { include: { make: true } } } } }`, then one batched `findLatestByMachineIds(machineIds)`. No N+1.
- **ConsumableService.getConsumableSummary**: One paginated `findMany` for machines (with include), then one `partReplacement.findMany({ where: { machineId: { in: machineIds } } })`. Batched, no N+1.
- **ReadingService.getReadings**: Machines loaded with include; readings loaded via `findByYearMonth` (batch). Data combined in memory. No N+1.

### Conclusion

No N+1 patterns were found. Related data is loaded via Prisma `include` or batched `in` queries. For very large lists (e.g. consumables summary with 500 machines), consider cursor-based pagination or lower `take` if needed.

---

## 2. Frontend – bundle analysis

### How to run

- Build: `cd frontend && npm run build`
- Bundle report: set `ANALYZE=1` and run `npm run build` in the frontend directory (e.g. `ANALYZE=1 npm run build` on Unix, or `set ANALYZE=1 && npm run build` on Windows). Open `frontend/dist/stats.html` in a browser. Uses `rollup-plugin-visualizer` (see `frontend/vite.config.js`).

### Recommendations

- Use dynamic imports for heavy or route-specific modules (e.g. `React.lazy` for admin/consumables pages) to reduce initial bundle size.
- Ensure tree-shaking: prefer named imports from large libraries (e.g. `date-fns`) to keep bundle small.
- Optional: add `vite-plugin-visualizer` (or `rollup-plugin-visualizer`) to generate a size report and identify large dependencies.

---

## 3. Related docs

- [BACKEND_REFACTORING.md](./BACKEND_REFACTORING.md) – pagination and list endpoints
- [TESTING_STRATEGY.md](./TESTING_STRATEGY.md) – load testing and E2E
