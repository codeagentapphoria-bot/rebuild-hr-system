#!/usr/bin/env ts-node

/**
 * Database Migration Script
 * 
 * This script runs database migrations to ensure the database schema
 * is up to date with the latest version.
 * 
 * Usage:
 *   npm run db:migrate
 *   ts-node src/scripts/migrate.ts
 */

import { runMigrations } from '../config/database';

async function main() {
  try {
    console.log('🚀 Starting database migration...');
    await runMigrations();
    console.log('✅ Database migration completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database migration failed:', error);
    process.exit(1);
  }
}

// Run the migration
main();
