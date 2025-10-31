#!/usr/bin/env ts-node

/**
 * Database Migration Script
 * 
 * This script runs database migrations to ensure the database schema
 * is up to date with the latest version.
 * 
 * NOTE: This script is for incremental migrations. If you're using
 * schema initialization (db:initialize or db:initialize:advanced),
 * migrations may not be needed unless you have migration files in
 * server/database/migrations/.
 * 
 * Usage:
 *   npm run db:migrate
 *   ts-node src/scripts/migrate.ts
 */

import { runMigrations } from '../config/database';
import fs from 'fs';
import path from 'path';

async function main() {
  try {
    // Check if migrations directory exists
    const migrationsPath = path.resolve(__dirname, '../../database/migrations');
    if (!fs.existsSync(migrationsPath)) {
      console.log('ℹ️  No migrations directory found at server/database/migrations');
      console.log('ℹ️  If you are using schema initialization, you may not need migrations.');
      console.log('ℹ️  Run "npm run db:initialize" or "npm run db:initialize:advanced" instead.');
      process.exit(0);
    }

    const migrationFiles = fs.readdirSync(migrationsPath).filter(f => f.endsWith('.sql'));
    if (migrationFiles.length === 0) {
      console.log('ℹ️  No migration files found in server/database/migrations');
      console.log('ℹ️  If you are using schema initialization, you may not need migrations.');
      console.log('ℹ️  Run "npm run db:initialize" or "npm run db:initialize:advanced" instead.');
      process.exit(0);
    }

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
