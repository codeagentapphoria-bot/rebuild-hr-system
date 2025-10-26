/**
 * Delete All Attendance Records Script
 * 
 * This script deletes all attendance records from the attendance_records table.
 * Use with caution - this operation cannot be undone!
 */

import { query } from '../config/database/connection';
import * as readline from 'readline';

async function deleteAttendanceRecords() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  // Prompt for confirmation
  const answer = await new Promise<string>((resolve) => {
    rl.question('⚠️  WARNING: This will delete ALL attendance records! This cannot be undone!\nAre you sure you want to proceed? (yes/no): ', resolve);
  });

  if (answer.toLowerCase() !== 'yes') {
    console.log('❌ Operation cancelled.');
    rl.close();
    process.exit(0);
  }

  try {
    console.log('\n🔄 Starting deletion of all attendance records...');

    // Get count of records before deletion
    const countResult = await query('SELECT COUNT(*) FROM attendance_records');
    const recordCount = countResult.rows[0].count;

    console.log(`📊 Found ${recordCount} attendance records to delete.`);

    // Delete all attendance records
    const deleteResult = await query('DELETE FROM attendance_records RETURNING id');

    console.log(`✅ Successfully deleted ${deleteResult.rows.length} attendance records.`);

    // Verify deletion
    const verifyResult = await query('SELECT COUNT(*) FROM attendance_records');
    const remainingRecords = verifyResult.rows[0].count;

    if (remainingRecords === '0') {
      console.log('✅ Verification: All attendance records have been deleted.');
    } else {
      console.log(`⚠️  Warning: ${remainingRecords} records still remain in the database.`);
    }

  } catch (error) {
    console.error('❌ Error deleting attendance records:', error);
    process.exit(1);
  } finally {
    rl.close();
  }
}

// Run the script
deleteAttendanceRecords()
  .then(() => {
    console.log('✅ Script completed successfully.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Script failed:', error);
    process.exit(1);
  });
