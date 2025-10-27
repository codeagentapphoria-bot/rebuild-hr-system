#!/usr/bin/env ts-node

/**
 * Database Cleanup Script - Delete Requests and Related Data
 * 
 * This script deletes leave requests, overtime requests, time correction requests
 * and all related data including notifications, attendance records, and audit logs.
 * 
 * Usage: npm run db:delete-requests
 */

import { query } from '../config/database/connection';

interface DeletionStats {
  leaveRequests: number;
  overtimeRequests: number;
  timeCorrectionRequests: number;
  notifications: number;
  attendanceRecords: number;
  auditLogs: number;
  totalDeleted: number;
}

async function deleteRequestsAndRelatedData(): Promise<DeletionStats> {
  const stats: DeletionStats = {
    leaveRequests: 0,
    overtimeRequests: 0,
    timeCorrectionRequests: 0,
    notifications: 0,
    attendanceRecords: 0,
    auditLogs: 0,
    totalDeleted: 0
  };

  try {
    console.log('🗑️  Starting database cleanup...');
    console.log('=====================================');

    // Start transaction
    await query('BEGIN');

    // 1. Delete notifications related to requests
    console.log('📧 Deleting notifications...');
    const notificationResult = await query(`
      DELETE FROM notifications 
      WHERE related_entity_type IN ('leave_request', 'time_correction_request', 'overtime_request')
    `);
    stats.notifications = notificationResult.rowCount || 0;
    console.log(`   ✅ Deleted ${stats.notifications} notifications`);

    // 2. Delete audit logs related to requests
    console.log('📋 Deleting audit logs...');
    const auditResult = await query(`
      DELETE FROM audit_logs 
      WHERE table_name IN ('leave_requests', 'overtime_requests', 'time_correction_requests')
    `);
    stats.auditLogs = auditResult.rowCount || 0;
    console.log(`   ✅ Deleted ${stats.auditLogs} audit logs`);

    // 3. Delete attendance records that reference leave requests
    console.log('⏰ Deleting attendance records with leave references...');
    const attendanceResult = await query(`
      DELETE FROM attendance_records 
      WHERE leave_request_id IS NOT NULL
    `);
    stats.attendanceRecords = attendanceResult.rowCount || 0;
    console.log(`   ✅ Deleted ${stats.attendanceRecords} attendance records`);

    // 4. Delete time correction requests
    console.log('🕐 Deleting time correction requests...');
    const timeCorrectionResult = await query('DELETE FROM time_correction_requests');
    stats.timeCorrectionRequests = timeCorrectionResult.rowCount || 0;
    console.log(`   ✅ Deleted ${stats.timeCorrectionRequests} time correction requests`);

    // 5. Delete overtime requests
    console.log('⏰ Deleting overtime requests...');
    const overtimeResult = await query('DELETE FROM overtime_requests');
    stats.overtimeRequests = overtimeResult.rowCount || 0;
    console.log(`   ✅ Deleted ${stats.overtimeRequests} overtime requests`);

    // 6. Delete leave requests
    console.log('🏖️  Deleting leave requests...');
    const leaveResult = await query('DELETE FROM leave_requests');
    stats.leaveRequests = leaveResult.rowCount || 0;
    console.log(`   ✅ Deleted ${stats.leaveRequests} leave requests`);

    // Commit transaction
    await query('COMMIT');

    // Calculate total
    stats.totalDeleted = stats.leaveRequests + stats.overtimeRequests + 
                        stats.timeCorrectionRequests + stats.notifications + 
                        stats.attendanceRecords + stats.auditLogs;

    console.log('=====================================');
    console.log('✅ Database cleanup completed successfully!');
    console.log('=====================================');
    console.log('📊 Deletion Summary:');
    console.log(`   🏖️  Leave Requests: ${stats.leaveRequests}`);
    console.log(`   ⏰ Overtime Requests: ${stats.overtimeRequests}`);
    console.log(`   🕐 Time Correction Requests: ${stats.timeCorrectionRequests}`);
    console.log(`   📧 Notifications: ${stats.notifications}`);
    console.log(`   ⏰ Attendance Records: ${stats.attendanceRecords}`);
    console.log(`   📋 Audit Logs: ${stats.auditLogs}`);
    console.log(`   📊 Total Records Deleted: ${stats.totalDeleted}`);
    console.log('=====================================');

    return stats;

  } catch (error) {
    // Rollback transaction on error
    await query('ROLLBACK');
    console.error('❌ Error during cleanup:', error);
    throw error;
  }
}

async function verifyCleanup(): Promise<void> {
  try {
    console.log('🔍 Verifying cleanup...');
    
    const counts = await Promise.all([
      query('SELECT COUNT(*) as count FROM leave_requests'),
      query('SELECT COUNT(*) as count FROM overtime_requests'),
      query('SELECT COUNT(*) as count FROM time_correction_requests'),
      query('SELECT COUNT(*) as count FROM notifications WHERE related_entity_type IN (\'leave_request\', \'time_correction_request\', \'overtime_request\')'),
      query('SELECT COUNT(*) as count FROM attendance_records WHERE leave_request_id IS NOT NULL'),
      query('SELECT COUNT(*) as count FROM audit_logs WHERE table_name IN (\'leave_requests\', \'overtime_requests\', \'time_correction_requests\')')
    ]);

    const [leaveCount, overtimeCount, timeCorrectionCount, notificationCount, attendanceCount, auditCount] = counts;

    console.log('📊 Verification Results:');
    console.log(`   🏖️  Leave Requests: ${leaveCount.rows[0].count}`);
    console.log(`   ⏰ Overtime Requests: ${overtimeCount.rows[0].count}`);
    console.log(`   🕐 Time Correction Requests: ${timeCorrectionCount.rows[0].count}`);
    console.log(`   📧 Related Notifications: ${notificationCount.rows[0].count}`);
    console.log(`   ⏰ Related Attendance Records: ${attendanceCount.rows[0].count}`);
    console.log(`   📋 Related Audit Logs: ${auditCount.rows[0].count}`);

    const totalRemaining = parseInt(leaveCount.rows[0].count) + 
                          parseInt(overtimeCount.rows[0].count) + 
                          parseInt(timeCorrectionCount.rows[0].count) + 
                          parseInt(notificationCount.rows[0].count) + 
                          parseInt(attendanceCount.rows[0].count) + 
                          parseInt(auditCount.rows[0].count);

    if (totalRemaining === 0) {
      console.log('✅ Verification passed: All request-related data has been deleted');
    } else {
      console.log(`⚠️  Warning: ${totalRemaining} records still remain`);
    }

  } catch (error) {
    console.error('❌ Error during verification:', error);
  }
}

async function main(): Promise<void> {
  try {
    console.log('🚀 HR Management System - Database Cleanup Script');
    console.log('==================================================');
    console.log('⚠️  WARNING: This will permanently delete all request data!');
    console.log('   - Leave requests');
    console.log('   - Overtime requests');
    console.log('   - Time correction requests');
    console.log('   - Related notifications');
    console.log('   - Related attendance records');
    console.log('   - Related audit logs');
    console.log('==================================================');

    // Confirm deletion
    const readline = require('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    const answer = await new Promise<string>((resolve) => {
      rl.question('Are you sure you want to proceed? (yes/no): ', resolve);
    });

    rl.close();

    if (answer.toLowerCase() !== 'yes') {
      console.log('❌ Operation cancelled by user');
      process.exit(0);
    }

    // Perform cleanup
    await deleteRequestsAndRelatedData();
    
    // Verify cleanup
    await verifyCleanup();

    console.log('🎉 Database cleanup script completed successfully!');

  } catch (error) {
    console.error('💥 Script failed:', error);
    process.exit(1);
  } finally {
    // Close database connection
    process.exit(0);
  }
}

// Run the script
if (require.main === module) {
  main().catch((error) => {
    console.error('💥 Unhandled error:', error);
    process.exit(1);
  });
}

export { deleteRequestsAndRelatedData, verifyCleanup };
