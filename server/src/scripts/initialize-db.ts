#!/usr/bin/env ts-node

import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { query, closePool } from '../config/database/connection';
import { config } from '../config/environment';

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

async function isDatabaseEmpty(): Promise<boolean> {
  const res = await query(
    `SELECT COUNT(*)::int AS cnt
     FROM information_schema.tables
     WHERE table_schema='public' AND table_type='BASE TABLE'`
  );
  const cnt = Number(res.rows[0]?.cnt || 0);
  return cnt === 0;
}

function findLatestProdSchema(): string | null {
  const candidates: string[] = [];
  const primaryDir = path.resolve(__dirname, '../../database/schemas');

  for (const dir of [primaryDir]) {
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      if (f.startsWith('prod_schema_') && f.endsWith('.sql')) {
        candidates.push(path.join(dir, f));
      }
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  return candidates[0];
}

async function ensureExtensions() {
  await query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`);
  await query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);
}

function applySchemaWithPsql(schemaFile: string, ignoreErrors = false) {
  const env = { ...process.env, PGPASSWORD: config.database.password } as NodeJS.ProcessEnv;
  const args = [
    '-h', config.database.host,
    '-p', String(config.database.port),
    '-U', config.database.user,
    '-d', config.database.name,
    '-f', schemaFile,
  ];
  const result = spawnSync('psql', args, { env, encoding: 'utf8' });
  if (result.status !== 0) {
    if (ignoreErrors) {
      console.warn('psql reported errors during apply, continuing (fallback mode).');
      console.warn((result.stderr || result.stdout || '').slice(0, 1000));
      return;
    }
    throw new Error(result.stderr || result.stdout || 'psql failed');
  }
}

async function recordInitialization(versionLabel: string) {
  const safeVersion = (versionLabel || '').slice(0, 20);
  await query(`
    CREATE TABLE IF NOT EXISTS schema_versions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      version VARCHAR(20) NOT NULL UNIQUE,
      description TEXT,
      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  await query(
    `INSERT INTO schema_versions (version, description)
     VALUES ($1, $2)
     ON CONFLICT (version) DO UPDATE SET description = EXCLUDED.description, applied_at = CURRENT_TIMESTAMP`,
    [safeVersion, 'Initialized from exported prod schema']
  );
}

async function main() {
  const empty = await isDatabaseEmpty();
  const destDir = path.resolve(__dirname, '../../database/schemas');
  ensureDir(destDir);
  const mainSchemaPath = path.join(destDir, 'main-schema.sql');

  if (!empty && process.env.FORCE_INIT !== 'true') {
    // Fallback reconcile: create missing objects by applying main-schema with errors ignored
    if (!fs.existsSync(mainSchemaPath)) {
      const latest = findLatestProdSchema();
      if (!latest) {
        console.error('No exported prod_schema_*.sql found in server/database/schemas. Run db:export-schema first.');
        process.exit(1);
      }
      fs.copyFileSync(latest, mainSchemaPath);
    }

    await ensureExtensions();
    console.log('Database not empty. Reconciling missing objects from main-schema (errors will be ignored)...');
    applySchemaWithPsql(mainSchemaPath, true);
    const ts = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
    await recordInitialization(`rec_${ts}`);
    console.log('✅ Reconciliation complete. Missing objects should now exist.');
    return;
  }

  const latest = findLatestProdSchema();
  if (!latest) {
    console.error('No exported prod_schema_*.sql found in server/database/schemas. Run db:export-schema first.');
    process.exit(1);
  }

  fs.copyFileSync(latest, mainSchemaPath);

  await ensureExtensions();
  applySchemaWithPsql(mainSchemaPath);

  const ts = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
  await recordInitialization(`init_${ts}`);
  console.log(`✅ Database initialized from ${path.basename(latest)} and recorded in schema_versions.`);
}

main()
  .catch(async (err) => {
    console.error('❌ db:initialize failed:', err instanceof Error ? err.message : String(err));
    process.exit(1);
  })
  .finally(async () => {
    await closePool();
  });


