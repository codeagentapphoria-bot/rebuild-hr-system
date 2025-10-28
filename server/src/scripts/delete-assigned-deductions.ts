#!/usr/bin/env ts-node

/**
 * Delete Assigned Deductions Script
 *
 * Hard-deletes deduction assignments from employee_deductions.
 *
 * Usage examples:
 *   # Delete by assignment ID
 *   npm run db:delete-assigned-deductions -- --assignment-id=<assignment_uuid> --yes
 *
 *   # Delete by user and deduction type
 *   npm run db:delete-assigned-deductions -- --user-id=<user_uuid> --deduction-type-id=<deduction_type_uuid> --yes
 *
 *   # Delete ALL deductions for a user
 *   npm run db:delete-assigned-deductions -- --user-id=<user_uuid> --all --yes
 */

import { query } from '../config/database/connection';

interface Args {
  assignmentId?: string;
  userId?: string;
  deductionTypeId?: string;
  all?: boolean;
  yes?: boolean;
}

function parseArgs(argv: string[]): Args {
  const args: Args = {};
  for (const arg of argv.slice(2)) {
    if (arg.startsWith('--assignment-id=')) args.assignmentId = arg.split('=')[1];
    else if (arg.startsWith('--user-id=')) args.userId = arg.split('=')[1];
    else if (arg.startsWith('--deduction-type-id=')) args.deductionTypeId = arg.split('=')[1];
    else if (arg === '--all') args.all = true;
    else if (arg === '--yes' || arg === '-y') args.yes = true;
  }
  return args;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv);

  console.log('🚀 Delete Assigned Deductions Script');
  console.log('====================================');

  // Interactive mode if no args
  if (!args.assignmentId && !args.userId) {
    await interactiveMode();
    process.exit(0);
  }

  // Validate non-interactive combos
  if (args.userId && !args.all && !args.deductionTypeId) {
    console.log('❌ When using --user-id without --all, you must provide --deduction-type-id.');
    process.exit(1);
  }

  if (!args.yes) {
    console.log('⚠️  Confirmation required. Re-run with --yes to proceed.');
    process.exit(0);
  }

  await performDeletion(args);
  process.exit(0);
}

if (require.main === module) {
  main();
}

export {};

async function performDeletion(args: Args): Promise<void> {
  try {
    await query('BEGIN');

    let rowCount = 0;
    if (args.assignmentId) {
      const res = await query('DELETE FROM employee_deductions WHERE id = $1', [args.assignmentId]);
      rowCount = res.rowCount || 0;
      console.log(`🗑️  Deleted assignments by id: ${rowCount}`);
    } else if (args.userId && args.all) {
      const res = await query('DELETE FROM employee_deductions WHERE user_id = $1', [args.userId]);
      rowCount = res.rowCount || 0;
      console.log(`🗑️  Deleted ALL deduction assignments for user ${args.userId}: ${rowCount}`);
    } else if (args.userId && args.deductionTypeId) {
      const res = await query(
        'DELETE FROM employee_deductions WHERE user_id = $1 AND deduction_type_id = $2',
        [args.userId, args.deductionTypeId]
      );
      rowCount = res.rowCount || 0;
      console.log(`🗑️  Deleted deduction assignment for user ${args.userId} and type ${args.deductionTypeId}: ${rowCount}`);
    }

    await query('COMMIT');

    if (rowCount === 0) {
      console.log('ℹ️  No matching assignments found.');
    } else {
      console.log('✅ Deletion completed successfully.');
    }
  } catch (err) {
    await query('ROLLBACK');
    console.error('❌ Error deleting assigned deduction(s):', err);
    process.exit(1);
  }
}

async function interactiveMode(): Promise<void> {
  const readline = require('readline');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = (q: string) => new Promise<string>((resolve) => rl.question(q, (a: string) => resolve(a.trim())));

  try {
    console.log('Select deletion mode:');
    console.log('  1) By assignment ID');
    console.log('  2) By user and deduction type');
    console.log('  3) All deduction assignments for a user');
    const mode = await ask('Enter choice (1/2/3): ');

    const args: Args = { yes: true };

    if (mode === '1') {
      args.assignmentId = await ask('Enter assignment ID (UUID): ');
      if (!args.assignmentId) throw new Error('Assignment ID is required.');
      console.log(`You entered assignment ID: ${args.assignmentId}`);
    } else if (mode === '2') {
      const userIdentifier = await ask('Enter user (email, employee_id, or UUID): ');
      const userId = await resolveUserId(userIdentifier);
      if (!userId) throw new Error('User not found.');
      args.userId = userId;

      const typeIdentifier = await ask('Enter deduction type (name or UUID): ');
      const deductionTypeId = await resolveDeductionTypeId(typeIdentifier);
      if (!deductionTypeId) throw new Error('Deduction type not found.');
      args.deductionTypeId = deductionTypeId;

      console.log(`Resolved user_id=${args.userId}, deduction_type_id=${args.deductionTypeId}`);
    } else if (mode === '3') {
      const userIdentifier = await ask('Enter user (email, employee_id, or UUID): ');
      const userId = await resolveUserId(userIdentifier);
      if (!userId) throw new Error('User not found.');
      args.userId = userId;
      args.all = true;
      console.log(`Resolved user_id=${args.userId}`);
    } else {
      throw new Error('Invalid mode selected.');
    }

    const confirm = await ask('Type YES to confirm deletion: ');
    if (confirm !== 'YES') {
      console.log('❌ Operation cancelled by user');
      rl.close();
      return;
    }

    rl.close();
    await performDeletion(args);
  } catch (err) {
    rl.close();
    const message = err instanceof Error ? err.message : String(err);
    console.error('❌', message);
    process.exit(1);
  }
}

async function resolveUserId(identifier: string): Promise<string | null> {
  if (isUuid(identifier)) {
    const resUuid = await query('SELECT id FROM users WHERE id = $1', [identifier]);
    if (resUuid.rows.length > 0) return resUuid.rows[0].id;
  }
  let res = await query('SELECT id FROM users WHERE email = $1', [identifier]);
  if (res.rows.length > 0) return res.rows[0].id;
  res = await query('SELECT id FROM users WHERE employee_id = $1', [identifier]);
  if (res.rows.length > 0) return res.rows[0].id;
  return null;
}

async function resolveDeductionTypeId(identifier: string): Promise<string | null> {
  if (isUuid(identifier)) {
    const resUuid = await query('SELECT id FROM deduction_types WHERE id = $1', [identifier]);
    if (resUuid.rows.length > 0) return resUuid.rows[0].id;
  }
  const res = await query('SELECT id FROM deduction_types WHERE LOWER(name) = LOWER($1)', [identifier]);
  if (res.rows.length > 0) return res.rows[0].id;
  return null;
}

function isUuid(value: string): boolean {
  return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(value);
}


