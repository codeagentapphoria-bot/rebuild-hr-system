#!/usr/bin/env ts-node

/**
 * Database Connection Test Script
 * 
 * This script tests the database connection and environment configuration
 * to ensure everything is properly set up for the HR Management System.
 * 
 * Usage: npm run test:connection
 */

import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { config } from '../config/environment';
import { testConnection, healthCheck, closePool } from '../config/database/connection';

/**
 * Test environment configuration
 */
function testEnvironmentConfig(): boolean {
  console.log('🔍 Testing Environment Configuration...\n');
  
  const requiredVars = [
    'DB_HOST',
    'DB_PORT', 
    'DB_NAME',
    'DB_USER',
    'DB_PASSWORD',
    'JWT_SECRET',
    'SMTP_HOST',
    'SMTP_USER',
    'SMTP_PASS'
  ];
  
  let allPresent = true;
  
  requiredVars.forEach(varName => {
    const value = process.env[varName];
    if (!value) {
      console.error(`❌ Missing required environment variable: ${varName}`);
      allPresent = false;
    } else {
      console.log(`✅ ${varName}: ${varName.includes('PASSWORD') || varName.includes('SECRET') ? '***hidden***' : value}`);
    }
  });
  
  if (allPresent) {
    console.log('\n✅ All required environment variables are present\n');
  } else {
    console.log('\n❌ Some required environment variables are missing\n');
  }
  
  return allPresent;
}

/**
 * Test configuration object
 */
function testConfigurationObject(): boolean {
  console.log('🔍 Testing Configuration Object...\n');
  
  try {
    // Test database configuration
    console.log('📊 Database Configuration:');
    console.log(`  Host: ${config.database.host}`);
    console.log(`  Port: ${config.database.port}`);
    console.log(`  Database: ${config.database.name}`);
    console.log(`  User: ${config.database.user}`);
    console.log(`  Password: ***hidden***`);
    console.log(`  SSL: ${config.database.ssl}`);
    console.log(`  Pool Min: ${config.database.pool.min}`);
    console.log(`  Pool Max: ${config.database.pool.max}`);
    
    // Test server configuration
    console.log('\n🌐 Server Configuration:');
    console.log(`  Port: ${config.server.port}`);
    console.log(`  Host: ${config.server.host}`);
    console.log(`  Environment: ${config.server.nodeEnv}`);
    
    // Test authentication configuration
    console.log('\n🔐 Authentication Configuration:');
    console.log(`  JWT Secret: ***hidden***`);
    console.log(`  JWT Expires In: ${config.auth.jwt.expiresIn}`);
    console.log(`  Bcrypt Rounds: ${config.auth.bcrypt.rounds}`);
    
    // Test email configuration
    console.log('\n📧 Email Configuration:');
    console.log(`  SMTP Host: ${config.email.smtp.host}`);
    console.log(`  SMTP Port: ${config.email.smtp.port}`);
    console.log(`  SMTP User: ${config.email.smtp.user}`);
    console.log(`  SMTP Password: ***hidden***`);
    
    // Test attendance configuration
    console.log('\n⏰ Attendance Configuration:');
    console.log(`  Work Start: ${config.attendance.workHours.start}`);
    console.log(`  Work End: ${config.attendance.workHours.end}`);
    console.log(`  Morning Session: ${config.attendance.workHours.morningStart} - ${config.attendance.workHours.morningEnd}`);
    console.log(`  Afternoon Session: ${config.attendance.workHours.afternoonStart} - ${config.attendance.workHours.afternoonEnd}`);
    console.log(`  Grace Period: ${config.attendance.gracePeriod.minutes} minutes`);
    
    console.log('\n✅ Configuration object loaded successfully\n');
    return true;
    
  } catch (error) {
    console.error('❌ Configuration object test failed:', error);
    return false;
  }
}

/**
 * Test database connection
 */
async function testDatabaseConnection(): Promise<boolean> {
  console.log('🔍 Testing Database Connection...\n');
  
  try {
    // Test basic connection
    const connectionResult = await testConnection();
    
    if (connectionResult) {
      console.log('✅ Basic database connection successful\n');
      
      // Test health check
      const health = await healthCheck();
      console.log('🏥 Database Health Check:');
      console.log(`  Status: ${health.status}`);
      console.log(`  Response Time: ${health.responseTime}`);
      
      if (health.pool) {
        console.log(`  Pool Total: ${health.pool.totalCount}`);
        console.log(`  Pool Idle: ${health.pool.idleCount}`);
        console.log(`  Pool Waiting: ${health.pool.waitingCount}`);
      }
      
      console.log('\n✅ Database connection test successful\n');
      return true;
    } else {
      console.log('❌ Basic database connection failed\n');
      return false;
    }
    
  } catch (error) {
    console.error('❌ Database connection test failed:', error);
    return false;
  }
}

/**
 * Test database schema
 */
async function testDatabaseSchema(): Promise<boolean> {
  console.log('🔍 Testing Database Schema...\n');
  
  try {
    const { query } = await import('../config/database/connection');
    
    // Test if schema_versions table exists (indicates schema is migrated)
    const schemaCheck = await query('SELECT COUNT(*) FROM schema_versions');
    console.log(`✅ Schema versions table found: ${schemaCheck.rows[0].count} versions`);
    
    // Test if core tables exist
    const coreTables = [
      'users',
      'departments', 
      'attendance_records',
      'leave_requests',
      'benefit_types',
      'deduction_types',
      'payroll_records'
    ];
    
    let allTablesExist = true;
    
    for (const table of coreTables) {
      try {
        const tableCheck = await query(`SELECT COUNT(*) FROM ${table}`);
        console.log(`✅ Table '${table}' exists: ${tableCheck.rows[0].count} records`);
      } catch (error) {
        console.log(`❌ Table '${table}' does not exist or is not accessible`);
        allTablesExist = false;
      }
    }
    
    if (allTablesExist) {
      console.log('\n✅ Database schema test successful\n');
      return true;
    } else {
      console.log('\n❌ Some database tables are missing\n');
      return false;
    }
    
  } catch (error) {
    console.error('❌ Database schema test failed:', error);
    return false;
  }
}

/**
 * Main test function
 */
async function runTests(): Promise<void> {
  console.log('🚀 Starting HR Management System Connection Tests\n');
  console.log('=' .repeat(60));
  
  let allTestsPassed = true;
  
  // Test 1: Environment Configuration
  const envTest = testEnvironmentConfig();
  allTestsPassed = allTestsPassed && envTest;
  
  // Test 2: Configuration Object
  const configTest = testConfigurationObject();
  allTestsPassed = allTestsPassed && configTest;
  
  // Test 3: Database Connection
  const dbTest = await testDatabaseConnection();
  allTestsPassed = allTestsPassed && dbTest;
  
  // Test 4: Database Schema (only if connection is successful)
  let schemaTest = false;
  if (dbTest) {
    schemaTest = await testDatabaseSchema();
    allTestsPassed = allTestsPassed && schemaTest;
  } else {
    console.log('⏭️  Skipping schema test due to connection failure\n');
  }
  
  console.log('=' .repeat(60));
  
  if (allTestsPassed) {
    console.log('🎉 All tests passed! System is ready for Phase 2.\n');
    console.log('📋 Next steps:');
    console.log('  1. Run database schema migration');
    console.log('  2. Seed initial data');
    console.log('  3. Continue with Phase 2 implementation');
  } else {
    console.log('❌ Some tests failed. Please fix the issues before proceeding.\n');
    console.log('🔧 Common issues:');
    console.log('  - Missing environment variables in .env file');
    console.log('  - Database server not running');
    console.log('  - Incorrect database credentials');
    console.log('  - Database schema not migrated');
  }
  
  // Close database pool
  await closePool();
  
  process.exit(allTestsPassed ? 0 : 1);
}

// Run tests if this script is executed directly
if (require.main === module) {
  runTests().catch(error => {
    console.error('💥 Test execution failed:', error);
    process.exit(1);
  });
}

export { runTests };
