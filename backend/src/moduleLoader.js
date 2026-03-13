import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Load all modules from src/modules and return their route configs.
 * Each module must export default { routePrefix, routes, ... }.
 * @returns {Promise<Array<{ routePrefix: string, routes: import('express').Router, id?: string, name?: string }>>}
 */
export async function loadModules() {
  const modulesDir = path.join(__dirname, 'modules');
  const entries = fs.readdirSync(modulesDir, { withFileTypes: true });
  const modules = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const modulePath = path.join(modulesDir, entry.name, 'index.js');
    if (!fs.existsSync(modulePath)) continue;

    const mod = await import(pathToFileURL(modulePath).href);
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
 * Register all module routes on the Express app under the given API prefix.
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
