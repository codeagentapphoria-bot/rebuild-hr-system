#!/usr/bin/env ts-node

import { query, closePool } from '../config/database/connection';

async function main() {
  const pairs: Array<{ table: string; column: string }> = [
    { table: 'users', column: 'email' },
    { table: 'users', column: 'password_hash' },
    { table: 'users', column: 'full_name' },
    { table: 'users', column: 'position' },
    { table: 'users', column: 'role' },
    { table: 'users', column: 'gender' },
    { table: 'users', column: 'employee_id' },
    { table: 'departments', column: 'name' },
    { table: 'leave_types', column: 'name' },
    { table: 'leave_types', column: 'applicable_gender' },
    { table: 'benefit_types', column: 'name' },
    { table: 'benefit_types', column: 'frequency' },
    { table: 'deduction_types', column: 'name' },
    { table: 'payroll_records', column: 'employee_name' },
    { table: 'payroll_records', column: 'employee_id_number' },
    { table: 'payroll_records', column: 'department_name' },
    { table: 'payroll_records', column: 'status' },
    { table: 'payroll_periods', column: 'period_name' },
    { table: 'payroll_periods', column: 'status' },
    { table: 'notifications', column: 'type' },
    { table: 'notifications', column: 'related_entity_type' },
    { table: 'notifications', column: 'title' },
    { table: 'notifications', column: 'action_text' },
    { table: 'notifications', column: 'action_url' },
    { table: 'id_cards', column: 'qr_code_data' },
    { table: 'id_cards', column: 'qr_code_image_path' },
    { table: 'id_cards', column: 'id_card_image_path' },
  ];

  const tables = Array.from(new Set(pairs.map((p) => p.table)));

  const res = await query(
    `SELECT table_name, column_name, character_maximum_length
     FROM information_schema.columns
     WHERE table_schema='public' AND table_name = ANY($1)
     ORDER BY table_name, column_name`,
    [tables]
  );

  const set = new Set(pairs.map((p) => `${p.table}|${p.column}`));
  const filtered = res.rows.filter((r: any) => set.has(`${r.table_name}|${r.column_name}`));
  console.log(JSON.stringify(filtered, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await closePool();
  });


