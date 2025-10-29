#!/usr/bin/env ts-node

/**
 * Delete Assigned Benefit Script
 *
 * Hard-deletes benefit assignments from employee_benefits.
 *
 * Usage examples:
 *   # Delete by assignment ID
 *   npm run db:delete-assigned-benfit -- --assignment-id=<assignment_uuid> --yes
 *
 *   # Delete by user and benefit type
 *   npm run db:delete-assigned-benfit -- --user-id=<user_uuid> --benefit-type-id=<benefit_type_uuid> --yes
 *
 *   # Delete ALL assignments for a user
 *   npm run db:delete-assigned-benfit -- --user-id=<user_uuid> --all --yes
 */

import { query } from '../config/database/connection';

interface Args {
  assignmentId?: string;
  userId?: string;
  benefitTypeId?: string;
  all?: boolean;
  yes?: boolean;
}

function parseArgs(argv: string[]): Args {
  const args: Args = {};
  for (const arg of argv.slice(2)) {
    if (arg.startsWith('--assignment-id=')) args.assignmentId = arg.split('=')[1];
    else if (arg.startsWith('--user-id=')) args.userId = arg.split('=')[1];
    else if (arg.startsWith('--benefit-type-id=')) args.benefitTypeId = arg.split('=')[1];
    else if (arg === '--all') args.all = true;
    else if (arg === '--yes' || arg === '-y') args.yes = true;
  }
  return args;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv);

  console.log('🚀 Delete Assigned Benefit Script');
  console.log('=================================');

  // If no args provided, run interactive mode
  if (!args.assignmentId && !args.userId) {
    await interactiveMode();
    process.exit(0);
  }

  // Validate combinations for non-interactive mode
  if (args.userId && !args.all && !args.benefitTypeId) {
    console.log('❌ When using --user-id without --all, you must provide --benefit-type-id.');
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
      const res = await query('DELETE FROM employee_benefits WHERE id = $1', [args.assignmentId]);
      rowCount = res.rowCount || 0;
      console.log(`🗑️  Deleted assignments by id: ${rowCount}`);
    } else if (args.userId && args.all) {
      const res = await query('DELETE FROM employee_benefits WHERE user_id = $1', [args.userId]);
      rowCount = res.rowCount || 0;
      console.log(`🗑️  Deleted ALL assignments for user ${args.userId}: ${rowCount}`);
    } else if (args.userId && args.benefitTypeId) {
      const res = await query(
        'DELETE FROM employee_benefits WHERE user_id = $1 AND benefit_type_id = $2',
        [args.userId, args.benefitTypeId]
      );
      rowCount = res.rowCount || 0;
      console.log(`🗑️  Deleted assignment for user ${args.userId} and benefit ${args.benefitTypeId}: ${rowCount}`);
    }

    await query('COMMIT');

    if (rowCount === 0) {
      console.log('ℹ️  No matching assignments found.');
    } else {
      console.log('✅ Deletion completed successfully.');
    }
  } catch (err) {
    await query('ROLLBACK');
    console.error('❌ Error deleting assigned benefit(s):', err);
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
    console.log('  2) By user and benefit type');
    console.log('  3) All assignments for a user');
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

      const benefitIdentifier = await ask('Enter benefit (name or UUID): ');
      const benefitTypeId = await resolveBenefitTypeId(benefitIdentifier);
      if (!benefitTypeId) throw new Error('Benefit type not found.');
      args.benefitTypeId = benefitTypeId;

      console.log(`Resolved user_id=${args.userId}, benefit_type_id=${args.benefitTypeId}`);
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
  // Try direct UUID match
  if (isUuid(identifier)) {
    const resUuid = await query('SELECT id FROM users WHERE id = $1', [identifier]);
    if (resUuid.rows.length > 0) return resUuid.rows[0].id;
  }

  // Try by email
  let res = await query('SELECT id FROM users WHERE email = $1', [identifier]);
  if (res.rows.length > 0) return res.rows[0].id;

  // Try by employee_id
  res = await query('SELECT id FROM users WHERE employee_id = $1', [identifier]);
  if (res.rows.length > 0) return res.rows[0].id;

  return null;
}

async function resolveBenefitTypeId(identifier: string): Promise<string | null> {
  // Try direct UUID match
  if (isUuid(identifier)) {
    const resUuid = await query('SELECT id FROM benefit_types WHERE id = $1', [identifier]);
    if (resUuid.rows.length > 0) return resUuid.rows[0].id;
  }

  // Try by exact name (case-insensitive)
  let res = await query('SELECT id FROM benefit_types WHERE LOWER(name) = LOWER($1)', [identifier]);
  if (res.rows.length > 0) return res.rows[0].id;

  return null;
}

function isUuid(value: string): boolean {
  return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(value);
}


