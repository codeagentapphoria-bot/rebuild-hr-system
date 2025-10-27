# Database Cleanup Script - Delete Requests

## Overview

The `db:delete-requests` script is a comprehensive database cleanup utility that permanently deletes all request-related data from the HR Management System. This script is useful for:

- **Testing**: Clean up test data between test runs
- **Development**: Reset the system to a clean state
- **Maintenance**: Remove old or unwanted request data
- **Troubleshooting**: Clear problematic data

## Usage

```bash
npm run db:delete-requests
```

## What Gets Deleted

The script deletes the following data in the correct order to maintain referential integrity:

### 1. Notifications
- All notifications related to leave requests, overtime requests, and time correction requests
- Query: `DELETE FROM notifications WHERE related_entity_type IN ('leave_request', 'time_correction_request', 'overtime_request')`

### 2. Audit Logs
- All audit logs related to request tables
- Query: `DELETE FROM audit_logs WHERE table_name IN ('leave_requests', 'overtime_requests', 'time_correction_requests')`

### 3. Attendance Records
- Attendance records that reference leave requests
- Query: `DELETE FROM attendance_records WHERE leave_request_id IS NOT NULL`

### 4. Time Correction Requests
- All time correction requests
- Query: `DELETE FROM time_correction_requests`

### 5. Overtime Requests
- All overtime requests
- Query: `DELETE FROM overtime_requests`

### 6. Leave Requests
- All leave requests
- Query: `DELETE FROM leave_requests`

## Safety Features

### Transaction Safety
- All deletions are performed within a database transaction
- If any error occurs, all changes are rolled back
- Ensures data consistency

### Confirmation Prompt
- Script requires explicit confirmation before proceeding
- User must type "yes" to confirm deletion
- Prevents accidental data loss

### Verification
- After deletion, script verifies all data was removed
- Reports any remaining records
- Provides detailed statistics

## Output Example

```
🚀 HR Management System - Database Cleanup Script
==================================================
⚠️  WARNING: This will permanently delete all request data!
   - Leave requests
   - Overtime requests
   - Time correction requests
   - Related notifications
   - Related attendance records
   - Related audit logs
==================================================
Are you sure you want to proceed? (yes/no): yes
🗑️  Starting database cleanup...
=====================================
📧 Deleting notifications...
   ✅ Deleted 6 notifications
📋 Deleting audit logs...
   ✅ Deleted 0 audit logs
⏰ Deleting attendance records with leave references...
   ✅ Deleted 0 attendance records
🕐 Deleting time correction requests...
   ✅ Deleted 0 time correction requests
⏰ Deleting overtime requests...
   ✅ Deleted 0 overtime requests
🏖️  Deleting leave requests...
   ✅ Deleted 2 leave requests
=====================================
✅ Database cleanup completed successfully!
=====================================
📊 Deletion Summary:
   🏖️  Leave Requests: 2
   ⏰ Overtime Requests: 0
   🕐 Time Correction Requests: 0
   📧 Notifications: 6
   ⏰ Attendance Records: 0
   📋 Audit Logs: 0
   📊 Total Records Deleted: 8
=====================================
🔍 Verifying cleanup...
📊 Verification Results:
   🏖️  Leave Requests: 0
   ⏰ Overtime Requests: 0
   🕐 Time Correction Requests: 0
   📧 Related Notifications: 0
   ⏰ Related Attendance Records: 0
   📋 Related Audit Logs: 0
✅ Verification passed: All request-related data has been deleted
🎉 Database cleanup script completed successfully!
```

## What's NOT Deleted

The script only deletes request-related data. The following data remains intact:

- **Users**: All user accounts and profiles
- **Departments**: Department information
- **Leave Types**: Leave type definitions
- **Benefit Types**: Benefit type definitions
- **Deduction Types**: Deduction type definitions
- **Employee Leave Balances**: Leave balance records
- **Employee Benefits**: Benefit assignments
- **Employee Deductions**: Deduction assignments
- **Payroll Data**: Payroll periods and records
- **Basic Attendance**: Attendance records not related to leave requests

## Error Handling

- **Database Connection Errors**: Script will fail gracefully with clear error messages
- **Transaction Errors**: All changes are rolled back if any error occurs
- **Permission Errors**: Script will report if database permissions are insufficient

## Prerequisites

- Database connection must be properly configured
- User must have DELETE permissions on all relevant tables
- Node.js and TypeScript must be installed

## Related Scripts

- `npm run db:delete-attendance` - Delete attendance records
- `npm run db:delete-payroll` - Delete payroll data
- `npm run db:reset` - Complete database reset
- `npm run db:seed` - Repopulate with initial data

## Use Cases

### Development Testing
```bash
# Clean up test data
npm run db:delete-requests

# Run tests
npm test

# Clean up again
npm run db:delete-requests
```

### System Reset
```bash
# Clean requests
npm run db:delete-requests

# Reset attendance
npm run db:delete-attendance

# Reset payroll
npm run db:delete-payroll

# Reseed with fresh data
npm run db:seed
```

### Troubleshooting
```bash
# Clear problematic request data
npm run db:delete-requests

# Verify cleanup
npm run db:status
```

## Security Considerations

- **Production Use**: Use with extreme caution in production environments
- **Backup**: Always backup data before running cleanup scripts
- **Permissions**: Ensure only authorized users can run this script
- **Audit**: Consider logging when this script is executed

## File Location

- **Script**: `server/src/scripts/delete-requests.ts`
- **Package.json**: Added to scripts section as `db:delete-requests`
- **Documentation**: `server/database/DELETE_REQUESTS_DOCUMENTATION.md`

## Version History

- **v1.0.0** (2025-01-27): Initial implementation
  - Added comprehensive request deletion functionality
  - Included transaction safety and verification
  - Added confirmation prompt and detailed logging
