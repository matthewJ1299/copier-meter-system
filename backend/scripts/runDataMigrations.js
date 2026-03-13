/**
 * Data migration runner.
 * Runs all pending data migrations (those not in data_migrations table) and records them.
 * Run after prisma migrate deploy (e.g. during deploy or manually).
 * Usage: node scripts/runDataMigrations.js
 */
import { PrismaClient } from '@prisma/client';
import { readdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const MIGRATIONS_DIR = join(__dirname, 'dataMigrations');

const prisma = new PrismaClient();

async function getAppliedNames() {
  const rows = await prisma.dataMigration.findMany({ select: { name: true } });
  return new Set(rows.map((r) => r.name));
}

async function run() {
  const applied = await getAppliedNames();
  const files = readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.js') && e.name !== 'index.js')
    .map((e) => e.name.replace(/\.js$/, ''))
    .sort();

  for (const name of files) {
    if (applied.has(name)) {
      console.log(`Skip (already applied): ${name}`);
      continue;
    }
    const modulePath = join(MIGRATIONS_DIR, `${name}.js`);
    if (!existsSync(modulePath)) continue;
    const mod = await import(pathToFileURL(modulePath).href);
    const fn = mod[name] || mod.default;
    if (typeof fn !== 'function') {
      console.warn(`No function export for migration: ${name}`);
      continue;
    }
    console.log(`Running data migration: ${name}`);
    try {
      await fn(prisma);
      await prisma.dataMigration.create({ data: { name } });
      console.log(`Applied: ${name}`);
    } catch (err) {
      console.error(`Failed: ${name}`, err);
      throw err;
    }
  }
}

run()
  .then(() => {
    console.log('Data migrations complete');
    process.exit(0);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
