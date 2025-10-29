#!/usr/bin/env ts-node

import fs from 'fs';
import path from 'path';

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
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

function main() {
  const latest = findLatestProdSchema();
  if (!latest) {
    console.error('No exported prod_schema_*.sql found in server/database/schemas. Run db:export-schema first.');
    process.exit(1);
  }

  const destDir = path.resolve(__dirname, '../../database/schemas');
  ensureDir(destDir);
  const mainSchemaPath = path.join(destDir, 'main-schema.sql');
  fs.copyFileSync(latest, mainSchemaPath);
  console.log(`✅ main-schema.sql updated from ${path.basename(latest)}`);
}

main();


