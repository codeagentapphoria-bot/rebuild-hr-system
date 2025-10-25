#!/usr/bin/env ts-node

/**
 * Database Status Script
 * 
 * This script shows the current status of the database including
 * migration status, seeding status, and connection health.
 * 
 * Usage:
 *   npm run db:status
 *   ts-node src/scripts/status.ts
 */

import { 
  getMigrationStatus, 
  getSeedStatus, 
  healthCheck 
} from '../config/database';

async function main() {
  try {
    console.log('📊 Checking database status...\n');
    
    // Check connection health
    console.log('🔗 Connection Health:');
    const health = await healthCheck();
    console.log(`   Status: ${health.status}`);
    console.log(`   Response Time: ${health.responseTime}`);
    if (health.pool) {
      console.log(`   Pool Stats: ${JSON.stringify(health.pool)}`);
    }
    console.log('');
    
    // Check migration status
    console.log('🔄 Migration Status:');
    const migrationStatus = await getMigrationStatus();
    console.log(`   Current Version: ${migrationStatus.currentVersion || 'none'}`);
    console.log(`   Applied Migrations: ${migrationStatus.appliedMigrations}`);
    console.log(`   Pending Migrations: ${migrationStatus.pendingMigrations}`);
    console.log(`   Total Migrations: ${migrationStatus.totalMigrations}`);
    console.log('');
    
    // Check seeding status
    console.log('🌱 Seeding Status:');
    const seedStatus = await getSeedStatus();
    console.log(`   Is Seeded: ${seedStatus.isSeeded ? 'Yes' : 'No'}`);
    console.log(`   Users: ${seedStatus.userCount}`);
    console.log(`   Departments: ${seedStatus.departmentCount}`);
    console.log(`   Leave Types: ${seedStatus.leaveTypeCount}`);
    console.log(`   Benefit Types: ${seedStatus.benefitTypeCount}`);
    console.log(`   Deduction Types: ${seedStatus.deductionTypeCount}`);
    console.log('');
    
    // Overall status
    const isHealthy = health.status === 'healthy';
    const isUpToDate = migrationStatus.pendingMigrations === 0;
    const isSeeded = seedStatus.isSeeded;
    
    console.log('📋 Overall Status:');
    console.log(`   Database: ${isHealthy ? '✅ Healthy' : '❌ Unhealthy'}`);
    console.log(`   Migrations: ${isUpToDate ? '✅ Up to date' : '⚠️  Pending'}`);
    console.log(`   Seeding: ${isSeeded ? '✅ Seeded' : '⚠️  Not seeded'}`);
    
    if (isHealthy && isUpToDate && isSeeded) {
      console.log('\n🎉 Database is ready for use!');
    } else {
      console.log('\n⚠️  Database needs attention. Run the appropriate commands:');
      if (!isUpToDate) console.log('   npm run db:migrate');
      if (!isSeeded) console.log('   npm run db:seed');
      if (!isHealthy) console.log('   Check your database connection');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Failed to check database status:', error);
    process.exit(1);
  }
}

// Run the status check
main();
