import { query } from '../config/database/connection';
import { config } from '../config/environment';

async function runMigration() {
  try {
    console.log('🔄 Running migration: Update notifications for overtime requests');
    
    // Drop the old CHECK constraint on type
    await query(`ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;`);
    console.log('✅ Dropped old type constraint');
    
    // Add new CHECK constraint that includes overtime_request
    await query(`
      ALTER TABLE notifications 
      ADD CONSTRAINT notifications_type_check 
      CHECK (type IN ('leave_request', 'overtime_request', 'time_correction', 'payroll', 'system', 'info', 'success', 'warning', 'error'));
    `);
    console.log('✅ Added new type constraint with overtime_request');
    
    // Drop the old CHECK constraint on related_entity_type
    await query(`ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_related_entity_type_check;`);
    console.log('✅ Dropped old related_entity_type constraint');
    
    // Add new CHECK constraint that includes overtime_request
    await query(`
      ALTER TABLE notifications 
      ADD CONSTRAINT notifications_related_entity_type_check 
      CHECK (related_entity_type IN ('leave_request', 'overtime_request', 'time_correction_request', 'payroll_record', 'employee', 'department') OR related_entity_type IS NULL);
    `);
    console.log('✅ Added new related_entity_type constraint with overtime_request');
    
    console.log('✅ Migration completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

runMigration();

