#!/usr/bin/env ts-node

import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { query, closePool } from '../config/database/connection';
import { config } from '../config/environment';

type ColumnInfo = {
  column_name: string;
  ordinal_position: number;
  is_nullable: 'YES' | 'NO';
  data_type: string;
  udt_name: string;
  character_maximum_length: number | null;
  numeric_precision: number | null;
  numeric_scale: number | null;
  datetime_precision: number | null;
  collation_name: string | null;
  column_default: string | null;
  is_identity: 'YES' | 'NO';
  identity_generation: 'ALWAYS' | 'BY DEFAULT' | null;
};

// Write exports to server/schema relative to this script's directory
const OUT_DIR = path.resolve(__dirname, '../../database/schemas');

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

async function listSchemas() {
  const res = await query(
    `SELECT nspname AS schema
     FROM pg_namespace
     WHERE nspname NOT IN ('pg_catalog','information_schema')
     ORDER BY nspname`
  );
  return res.rows.map((r: any) => r.schema) as string[];
}

async function listTables(schema = 'public') {
  const res = await query(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema=$1 AND table_type='BASE TABLE'
     ORDER BY table_name`,
    [schema]
  );
  return res.rows.map((r: any) => r.table_name) as string[];
}

async function getColumns(table: string, schema = 'public') {
  const res = await query(
    `SELECT column_name, ordinal_position, is_nullable, data_type, udt_name,
            character_maximum_length, numeric_precision, numeric_scale, datetime_precision,
            collation_name, column_default, is_identity, identity_generation
     FROM information_schema.columns
     WHERE table_schema=$1 AND table_name=$2
     ORDER BY ordinal_position`,
    [schema, table]
  );
  return res.rows as ColumnInfo[];
}

async function getTableConstraints(table: string, schema = 'public') {
  const res = await query(
    `SELECT tc.constraint_name, tc.constraint_type,
            kcu.column_name,
            ccu.table_name AS foreign_table_name,
            ccu.column_name AS foreign_column_name,
            pg_get_constraintdef(c.oid) AS definition
     FROM information_schema.table_constraints AS tc
     JOIN pg_constraint c ON c.conname = tc.constraint_name
     LEFT JOIN information_schema.key_column_usage AS kcu
       ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
     LEFT JOIN information_schema.constraint_column_usage AS ccu
       ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
     WHERE tc.table_schema=$1 AND tc.table_name=$2
     ORDER BY tc.constraint_type, tc.constraint_name, kcu.ordinal_position`,
    [schema, table]
  );
  return res.rows;
}

async function getIndexes(table: string, schema = 'public') {
  const res = await query(
    `SELECT indexname, indexdef
     FROM pg_indexes
     WHERE schemaname=$1 AND tablename=$2
     ORDER BY indexname`,
    [schema, table]
  );
  return res.rows;
}

async function getTriggers(schema = 'public') {
  const res = await query(
    `SELECT c.relname AS table_name,
            t.tgname AS trigger_name,
            pg_get_triggerdef(t.oid, true) AS definition,
            t.tgenabled AS enabled
     FROM pg_trigger t
     JOIN pg_class c ON t.tgrelid = c.oid
     JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname=$1 AND NOT t.tgisinternal
     ORDER BY c.relname, t.tgname`,
    [schema]
  );
  return res.rows;
}

async function getViews(schema = 'public') {
  const res = await query(
    `SELECT c.relname AS view_name,
            pg_get_viewdef(c.oid, true) AS definition
     FROM pg_class c
     JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname=$1 AND c.relkind='v'
     ORDER BY c.relname`,
    [schema]
  );
  return res.rows;
}

async function getMaterializedViews(schema = 'public') {
  const res = await query(
    `SELECT c.relname AS view_name,
            pg_get_viewdef(c.oid, true) AS definition
     FROM pg_class c
     JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname=$1 AND c.relkind='m'
     ORDER BY c.relname`,
    [schema]
  );
  return res.rows;
}

async function getFunctionsAndProcedures(schema = 'public') {
  const res = await query(
    `SELECT n.nspname AS schema,
            p.proname AS name,
            pg_get_function_identity_arguments(p.oid) AS signature,
            pg_get_functiondef(p.oid) AS definition,
            l.lanname AS language,
            p.prokind AS kind,
            p.provolatile AS volatility,
            p.proretset AS returns_set,
            pg_catalog.format_type(p.prorettype, NULL) AS return_type
     FROM pg_proc p
     JOIN pg_namespace n ON p.pronamespace = n.oid
     JOIN pg_language l ON l.oid = p.prolang
     WHERE n.nspname=$1
     ORDER BY p.proname, signature`,
    [schema]
  );
  return res.rows;
}

async function getEnums(schema = 'public') {
  const res = await query(
    `SELECT t.typname AS enum_name, e.enumsortorder, e.enumlabel
     FROM pg_type t
     JOIN pg_enum e ON t.oid = e.enumtypid
     JOIN pg_namespace n ON n.oid = t.typnamespace
     WHERE n.nspname=$1
     ORDER BY t.typname, e.enumsortorder`,
    [schema]
  );
  return res.rows;
}

async function getCompositeTypes(schema = 'public') {
  const res = await query(
    `SELECT t.typname AS type_name,
            a.attname AS attribute_name,
            a.attnum AS attribute_order,
            pg_catalog.format_type(a.atttypid, a.atttypmod) AS data_type
     FROM pg_type t
     JOIN pg_namespace n ON n.oid = t.typnamespace
     JOIN pg_class c ON c.oid = t.typrelid
     JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
     WHERE t.typtype='c' AND n.nspname=$1
     ORDER BY t.typname, a.attnum`,
    [schema]
  );
  return res.rows;
}

async function getDomainTypes(schema = 'public') {
  const res = await query(
    `SELECT t.typname AS domain_name,
            pg_catalog.format_type(t.typbasetype, t.typtypmod) AS base_type,
            t.typnotnull AS not_null,
            pg_catalog.pg_get_expr(t.typdefaultbin, 0) AS default_expr
     FROM pg_type t
     JOIN pg_namespace n ON n.oid = t.typnamespace
     WHERE t.typtype='d' AND n.nspname=$1
     ORDER BY t.typname`,
    [schema]
  );
  return res.rows;
}

async function getRangeTypes(schema = 'public') {
  const res = await query(
    `SELECT t.typname AS range_name,
            pg_catalog.format_type(r.rngsubtype, NULL) AS subtype
     FROM pg_range r
     JOIN pg_type t ON t.oid = r.rngtypid
     JOIN pg_namespace n ON n.oid = t.typnamespace
     WHERE n.nspname=$1
     ORDER BY t.typname`,
    [schema]
  );
  return res.rows;
}

async function getSequences(schema = 'public') {
  const res = await query(
    `SELECT sequence_name, data_type, start_value, minimum_value, maximum_value, increment, cycle_option
     FROM information_schema.sequences
     WHERE sequence_schema=$1
     ORDER BY sequence_name`,
    [schema]
  );
  return res.rows;
}

async function getExtensions() {
  const res = await query(
    `SELECT extname, extversion
     FROM pg_extension
     ORDER BY extname`
  );
  return res.rows;
}

function writeJSON(filePath: string, data: any) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function writeText(filePath: string, text: string) {
  fs.writeFileSync(filePath, text, 'utf8');
}

function dumpSchemaSQL(outFile: string) {
  const env = { ...process.env, PGPASSWORD: config.database.password };
  const args = [
    '--schema-only',
    '--no-owner',
    '--no-privileges',
    '-n', 'public',
    '-h', config.database.host,
    '-p', String(config.database.port),
    '-U', config.database.user,
    config.database.name,
  ];
  const result = spawnSync('pg_dump', args, { env, encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error(`pg_dump failed: ${result.stderr || result.stdout}`);
  }
  fs.writeFileSync(outFile, result.stdout, 'utf8');
}

function runMigraDelta(fromConn: string, toConn: string) {
  const migraBin = process.env.MIGRA_BIN || 'migra';
  const result = spawnSync(migraBin, [fromConn, toConn, '--unsafe'], { encoding: 'utf8' });
  if (result.status !== 0) return null;
  return result.stdout || '';
}

async function main() {
  ensureDir(OUT_DIR);

  const schemas = await listSchemas();
  const targetSchemas = schemas.includes('public') ? ['public'] : schemas;

  const snapshot: Record<string, any> = { generatedAt: new Date().toISOString(), database: config.database.name, schemas: {} };

  for (const schema of targetSchemas) {
    const schemaObj: any = { extensions: [], types: {}, tables: {}, views: [], materializedViews: [], functions: [], procedures: [], triggers: [], sequences: [] };

    schemaObj.extensions = await getExtensions();
    schemaObj.types.enums = await getEnums(schema);
    schemaObj.types.composite = await getCompositeTypes(schema);
    schemaObj.types.domains = await getDomainTypes(schema);
    schemaObj.types.ranges = await getRangeTypes(schema);
    schemaObj.sequences = await getSequences(schema);

    const tables = await listTables(schema);
    for (const table of tables) {
      const [columns, constraints, indexes] = await Promise.all([
        getColumns(table, schema),
        getTableConstraints(table, schema),
        getIndexes(table, schema),
      ]);
      schemaObj.tables[table] = { columns, constraints, indexes };
    }

    const [views, matviews, funcs] = await Promise.all([
      getViews(schema),
      getMaterializedViews(schema),
      getFunctionsAndProcedures(schema),
    ]);

    schemaObj.views = views;
    schemaObj.materializedViews = matviews;
    schemaObj.triggers = await getTriggers(schema);

    schemaObj.functions = funcs.filter((f: any) => f.kind === 'f');
    schemaObj.procedures = funcs.filter((f: any) => f.kind === 'p');

    snapshot.schemas[schema] = schemaObj;
  }

  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const jsonOut = path.join(OUT_DIR, `schema_live_${ts}.json`);
  writeJSON(jsonOut, snapshot);

  const functionsSql = (snapshot.schemas['public']?.functions || [])
    .map((f: any) => `${f.definition.trim()}\n`)
    .join('\n');
  writeText(path.join(OUT_DIR, `functions_live_${ts}.sql`), functionsSql);

  const proceduresSql = (snapshot.schemas['public']?.procedures || [])
    .map((p: any) => `${p.definition.trim()}\n`)
    .join('\n');
  writeText(path.join(OUT_DIR, `procedures_live_${ts}.sql`), proceduresSql);

  const viewsSql = (snapshot.schemas['public']?.views || [])
    .map((v: any) => `CREATE OR REPLACE VIEW "public"."${v.view_name}" AS\n${v.definition.trim().replace(/;\s*$/,'')};\n`)
    .join('\n');
  writeText(path.join(OUT_DIR, `views_live_${ts}.sql`), viewsSql);

  const matviewsSql = (snapshot.schemas['public']?.materializedViews || [])
    .map((v: any) => `-- Materialized view definition (no indexes/refresh policy)\nCREATE MATERIALIZED VIEW IF NOT EXISTS "public"."${v.view_name}" AS\n${v.definition.trim().replace(/;\s*$/,'')};\n`)
    .join('\n');
  writeText(path.join(OUT_DIR, `matviews_live_${ts}.sql`), matviewsSql);

  const prodSchemaSqlPath = path.join(OUT_DIR, `prod_schema_${ts}.sql`);
  dumpSchemaSQL(prodSchemaSqlPath);

  const baselinePath = path.resolve(__dirname, '../../database/schemas/01_initial_schema_documentation_aligned.sql');
  if (fs.existsSync(baselinePath)) {
    const diffOut = path.join(OUT_DIR, `diff_unified_${ts}.sql`);
    const diff = spawnSync('diff', ['-u', baselinePath, prodSchemaSqlPath], { encoding: 'utf8' });
    fs.writeFileSync(diffOut, (diff.stdout || diff.stderr || '').trim(), 'utf8');

    const conn = (u: string, p: string, h: string, po: number, d: string) => `postgresql://${encodeURIComponent(u)}:${encodeURIComponent(p)}@${h}:${po}/${d}`;
    const liveCstr = conn(config.database.user, config.database.password, config.database.host, config.database.port, config.database.name);

    const fromConn = process.env.MIGRA_FROM_CONN;
    if (fromConn) {
      const deltaFromBaseline = runMigraDelta(fromConn, liveCstr);
      if (deltaFromBaseline) writeText(path.join(OUT_DIR, `delta_baseline_to_live_${ts}.sql`), deltaFromBaseline);
    }
  }
}

main()
  .catch((err) => {
    console.error('Export live schema failed:', err instanceof Error ? err.message : String(err));
    process.exit(1);
  })
  .finally(async () => {
    await closePool();
  });


