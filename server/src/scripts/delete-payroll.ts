/**
 * Delete All Payroll Data Script
 * 
 * This script deletes all payroll-related data from the database:
 * - Payroll benefits
 * - Payroll deductions  
 * - Payroll history
 * - Payroll records
 * - Payroll periods
 * 
 * Use with caution - this operation cannot be undone!
 */

import { query } from '../config/database/connection';
import * as readline from 'readline';

async function deletePayrollData() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  // Prompt for confirmation
  const answer = await new Promise<string>((resolve) => {
    rl.question('⚠️  WARNING: This will delete ALL payroll data including:\n' +
                '   • Payroll benefits\n' +
                '   • Payroll deductions\n' +
                '   • Payroll history\n' +
                '   • Payroll records\n' +
                '   • Payroll periods\n\n' +
                'This cannot be undone!\n' +
                'Are you sure you want to proceed? (yes/no): ', resolve);
  });

  if (answer.toLowerCase() !== 'yes') {
    console.log('❌ Operation cancelled.');
    rl.close();
    process.exit(0);
  }

  try {
    console.log('\n🔄 Starting deletion of all payroll data...');

    // Get counts before deletion
    const counts = await Promise.all([
      query('SELECT COUNT(*) FROM payroll_benefits'),
      query('SELECT COUNT(*) FROM payroll_deductions'),
      query('SELECT COUNT(*) FROM payroll_history'),
      query('SELECT COUNT(*) FROM payroll_records'),
      query('SELECT COUNT(*) FROM payroll_periods')
    ]);

    const [benefitsCount, deductionsCount, historyCount, recordsCount, periodsCount] = counts.map(result => result.rows[0].count);

    console.log('📊 Found the following records to delete:');
    console.log(`   • Payroll benefits: ${benefitsCount}`);
    console.log(`   • Payroll deductions: ${deductionsCount}`);
    console.log(`   • Payroll history: ${historyCount}`);
    console.log(`   • Payroll records: ${recordsCount}`);
    console.log(`   • Payroll periods: ${periodsCount}`);

    const totalRecords = parseInt(benefitsCount) + parseInt(deductionsCount) + parseInt(historyCount) + parseInt(recordsCount) + parseInt(periodsCount);
    console.log(`\n📊 Total records to delete: ${totalRecords}`);

    if (totalRecords === 0) {
      console.log('✅ No payroll data found to delete.');
      rl.close();
      process.exit(0);
    }

    // Delete in correct order to respect foreign key constraints
    console.log('\n🔄 Deleting payroll data in order...');

    // 1. Delete payroll benefits (depends on payroll_records)
    if (parseInt(benefitsCount) > 0) {
      console.log('   🗑️  Deleting payroll benefits...');
      const benefitsResult = await query('DELETE FROM payroll_benefits RETURNING id');
      console.log(`   ✅ Deleted ${benefitsResult.rows.length} payroll benefits`);
    }

    // 2. Delete payroll deductions (depends on payroll_records)
    if (parseInt(deductionsCount) > 0) {
      console.log('   🗑️  Deleting payroll deductions...');
      const deductionsResult = await query('DELETE FROM payroll_deductions RETURNING id');
      console.log(`   ✅ Deleted ${deductionsResult.rows.length} payroll deductions`);
    }

    // 3. Delete payroll history (depends on payroll_periods)
    if (parseInt(historyCount) > 0) {
      console.log('   🗑️  Deleting payroll history...');
      const historyResult = await query('DELETE FROM payroll_history RETURNING id');
      console.log(`   ✅ Deleted ${historyResult.rows.length} payroll history records`);
    }

    // 4. Delete payroll records (depends on payroll_periods and users)
    if (parseInt(recordsCount) > 0) {
      console.log('   🗑️  Deleting payroll records...');
      const recordsResult = await query('DELETE FROM payroll_records RETURNING id');
      console.log(`   ✅ Deleted ${recordsResult.rows.length} payroll records`);
    }

    // 5. Delete payroll periods (independent)
    if (parseInt(periodsCount) > 0) {
      console.log('   🗑️  Deleting payroll periods...');
      const periodsResult = await query('DELETE FROM payroll_periods RETURNING id');
      console.log(`   ✅ Deleted ${periodsResult.rows.length} payroll periods`);
    }

    console.log('\n✅ All payroll data has been successfully deleted!');

    // Verify deletion
    console.log('\n🔍 Verifying deletion...');
    const verifyCounts = await Promise.all([
      query('SELECT COUNT(*) FROM payroll_benefits'),
      query('SELECT COUNT(*) FROM payroll_deductions'),
      query('SELECT COUNT(*) FROM payroll_history'),
      query('SELECT COUNT(*) FROM payroll_records'),
      query('SELECT COUNT(*) FROM payroll_periods')
    ]);

    const [verifyBenefits, verifyDeductions, verifyHistory, verifyRecords, verifyPeriods] = verifyCounts.map(result => result.rows[0].count);

    const totalRemaining = parseInt(verifyBenefits) + parseInt(verifyDeductions) + parseInt(verifyHistory) + parseInt(verifyRecords) + parseInt(verifyPeriods);

    if (totalRemaining === 0) {
      console.log('✅ Verification: All payroll data has been successfully deleted.');
    } else {
      console.log('⚠️  Warning: Some records still remain:');
      if (parseInt(verifyBenefits) > 0) console.log(`   • Payroll benefits: ${verifyBenefits}`);
      if (parseInt(verifyDeductions) > 0) console.log(`   • Payroll deductions: ${verifyDeductions}`);
      if (parseInt(verifyHistory) > 0) console.log(`   • Payroll history: ${verifyHistory}`);
      if (parseInt(verifyRecords) > 0) console.log(`   • Payroll records: ${verifyRecords}`);
      if (parseInt(verifyPeriods) > 0) console.log(`   • Payroll periods: ${verifyPeriods}`);
    }

  } catch (error) {
    console.error('❌ Error deleting payroll data:', error);
    process.exit(1);
  } finally {
    rl.close();
  }
}

// Run the script
deletePayrollData()
  .then(() => {
    console.log('✅ Script completed successfully.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Script failed:', error);
    process.exit(1);
  });

