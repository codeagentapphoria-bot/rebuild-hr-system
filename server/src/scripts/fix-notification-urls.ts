import { query } from '../config/database/connection';

async function fixNotificationUrls() {
  try {
    console.log('🔄 Fixing notification URLs...');
    
    // Update all notifications with the old URL
    const result = await query(
      `UPDATE notifications 
       SET action_url = REPLACE(action_url, '/department-head/request-approvals', '/dept-head/approvals')
       WHERE action_url LIKE '%/department-head/request-approvals%'`
    );
    
    console.log('✅ Updated notification URLs:', result.rowCount);
    console.log('✅ Migration completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

fixNotificationUrls();

