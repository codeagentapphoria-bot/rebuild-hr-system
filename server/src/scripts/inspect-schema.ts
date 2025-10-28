#!/usr/bin/env ts-node

import { query, closePool } from '../config/database/connection';

type ColumnInfo = {
  column_name: string;
  data_type: string;
  is_nullable: 'YES' | 'NO';
  column_default: string | null;
};

type CheckInfo = {
  conname: string;
  def: string;
};

type IndexInfo = {
  indexname: string;
  indexdef: string;
};

async function tableExists(table: string): Promise<boolean> {
  const res = await query(
    `SELECT EXISTS (
       SELECT 1 FROM information_schema.tables 
       WHERE table_schema='public' AND table_name=$1
     ) as exists`,
    [table]
  );
  return Boolean(res.rows[0]?.exists);
}

async function getColumns(table: string): Promise<ColumnInfo[]> {
  const res = await query(
    `SELECT column_name, data_type, is_nullable, column_default
     FROM information_schema.columns
     WHERE table_schema='public' AND table_name=$1
     ORDER BY ordinal_position`,
    [table]
  );
  return res.rows;
}

async function getChecks(table: string): Promise<CheckInfo[]> {
  const res = await query(
    `SELECT c.conname, pg_get_constraintdef(c.oid) as def
     FROM pg_constraint c
     JOIN pg_class cl ON c.conrelid = cl.oid
     JOIN pg_namespace n ON n.oid = cl.relnamespace
     WHERE n.nspname='public' AND cl.relname=$1 AND c.contype='c'`,
    [table]
  );
  return res.rows;
}

async function getIndexes(table: string): Promise<IndexInfo[]> {
  const res = await query(
    `SELECT indexname, indexdef
     FROM pg_indexes
     WHERE schemaname='public' AND tablename=$1
     ORDER BY indexname`,
    [table]
  );
  return res.rows;
}

async function main() {
  const tables = [
    'users',
    'departments',
    'attendance_records',
    'overtime_requests',
    'time_correction_requests',
    'employee_leave_balances',
    'leave_requests',
    'leave_types',
    'benefit_types',
    'benefit_categories',
    'employee_benefits',
    'deduction_types',
    'deduction_categories',
    'employee_deductions',
    'deduction_payments',
    'id_cards',
    'payroll_periods',
    'payroll_records',
    'payroll_benefits',
    'payroll_deductions',
    'payroll_history',
    'audit_logs',
    'system_logs',
    'notifications',
    'schema_versions',
  ];

  const output: Record<string, any> = {};

  for (const table of tables) {
    const exists = await tableExists(table);
    output[table] = { exists };
    if (!exists) continue;

    const [columns, checks, indexes] = await Promise.all([
      getColumns(table),
      getChecks(table),
      getIndexes(table),
    ]);

    output[table].columns = columns;
    output[table].checks = checks;
    output[table].indexes = indexes;
  }

  console.log(JSON.stringify(output, null, 2));
}

main()
  .catch((err) => {
    console.error('Schema inspection failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await closePool();
  });


