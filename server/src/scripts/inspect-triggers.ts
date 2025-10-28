#!/usr/bin/env ts-node

import { query, closePool } from '../config/database/connection';

async function main() {
  const triggerNames = [
    'update_users_updated_at',
    'update_departments_updated_at',
    'update_leave_types_updated_at',
    'update_benefit_categories_updated_at',
    'update_deduction_categories_updated_at',
    'update_benefit_types_updated_at',
    'update_deduction_types_updated_at',
  ];

  const res = await query(
    `SELECT t.tgname AS trigger_name, c.relname AS table_name
     FROM pg_trigger t
     JOIN pg_class c ON t.tgrelid = c.oid
     WHERE t.tgname = ANY($1)
     ORDER BY t.tgname`,
    [triggerNames]
  );

  console.log(JSON.stringify(res.rows, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await closePool();
  });


