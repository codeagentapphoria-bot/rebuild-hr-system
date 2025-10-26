/**
 * Test Payroll Scheduler Script
 * 
 * This script tests the payroll scheduler functionality by manually triggering it.
 */

import { payrollSchedulerService } from '../services/payroll-scheduler.service';
import { config } from '../config/environment';

async function testPayrollScheduler() {
  console.log('🧪 Testing Payroll Scheduler...');
  console.log('📋 Configuration:');
  console.log(`   • Auto Generate: ${config.payroll.autoGenerate}`);
  console.log(`   • Generation Time: ${config.payroll.generationTime}`);
  console.log(`   • Cutoff Day: ${config.payroll.cutoffDay}`);
  
  try {
    // Test scheduler status
    const status = payrollSchedulerService.getStatus();
    console.log('\n📊 Scheduler Status:');
    console.log(`   • Is Running: ${status.isRunning}`);
    console.log(`   • Next Execution: ${status.nextExecution?.toLocaleString() || 'Not scheduled'}`);
    
    // Start the scheduler
    console.log('\n🚀 Starting scheduler...');
    payrollSchedulerService.start();
    
    // Check status again
    const newStatus = payrollSchedulerService.getStatus();
    console.log('\n📊 Updated Status:');
    console.log(`   • Is Running: ${newStatus.isRunning}`);
    console.log(`   • Next Execution: ${newStatus.nextExecution?.toLocaleString() || 'Not scheduled'}`);
    
    // Test manual trigger
    console.log('\n🔧 Testing manual trigger...');
    await payrollSchedulerService.triggerManualGeneration();
    
    console.log('\n✅ Payroll scheduler test completed successfully!');
    
  } catch (error) {
    console.error('❌ Error testing payroll scheduler:', error);
    process.exit(1);
  }
}

// Run the test
testPayrollScheduler()
  .then(() => {
    console.log('✅ Test completed successfully.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Test failed:', error);
    process.exit(1);
  });

