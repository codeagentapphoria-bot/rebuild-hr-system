# Database Schema Updates

## Employee Leave Balances - Soft Delete Implementation

### Overview
Added soft delete functionality to the `employee_leave_balances` table to match the pattern used in other tables like `employee_benefits` and `employee_deductions`.

### Changes Made

#### 1. Database Schema Updates
**File**: `database/schemas/01_initial_schema_documentation_aligned.sql`

Added the following fields to `employee_leave_balances` table:
- `is_active BOOLEAN DEFAULT TRUE` - Tracks if the balance is active
- `deleted_by UUID` - User who deactivated the balance
- `deleted_at TIMESTAMP` - When the balance was deactivated
- `deletion_reason TEXT` - Reason for deactivation
- `reactivated_by UUID` - User who reactivated the balance
- `reactivated_at TIMESTAMP` - When the balance was reactivated

#### 2. Foreign Key Constraints
Added foreign key constraints:
- `fk_employee_leave_balances_deleted_by` - References `users(id)`
- `fk_employee_leave_balances_reactivated_by` - References `users(id)`

#### 3. Data Integrity Constraint
Added check constraint:
- `check_employee_leave_balances_soft_delete` - Ensures data consistency

#### 4. Migration Script
**File**: `database/migrations/002_add_soft_delete_to_employee_leave_balances.sql`

Created migration script to apply changes to existing databases.

#### 5. TypeScript Type Updates
**Backend**: `src/types/leave.ts`
**Frontend**: `client/src/types/index.ts`

Updated `EmployeeLeaveBalance` interface to include soft delete fields.

### API Endpoints Added

#### Soft Delete (Deactivate)
- **Method**: `DELETE /api/employee-leave-balances/:id`
- **Body**: `{ "deletion_reason": "string" }`
- **Result**: Sets `is_active = FALSE`, records deletion details

#### Hard Delete (Permanent)
- **Method**: `DELETE /api/employee-leave-balances/:id/permanent`
- **Result**: Permanently removes record from database

#### Reactivate
- **Method**: `PATCH /api/employee-leave-balances/:id/reactivate`
- **Result**: Sets `is_active = TRUE`, clears deletion fields, records reactivation

### Frontend Integration

#### UI Updates
- **Delete Modal**: Two-step confirmation process (soft/hard delete)
- **Status Display**: Active/Inactive badges
- **Action Buttons**: Conditional display based on balance status
- **Reactivate Button**: Shows for inactive balances

#### State Management
- Added mutations for soft delete, hard delete, and reactivate operations
- Proper loading states and error handling
- Query invalidation for real-time updates

### Benefits

1. **Data Preservation**: Soft delete preserves historical data
2. **Audit Trail**: Tracks who deleted/reactivated and when
3. **Reversibility**: Inactive balances can be reactivated
4. **Consistency**: Matches pattern used in benefits and deductions systems
5. **User Experience**: Clear distinction between deactivation and permanent deletion

### Testing

All functionality has been tested and verified:
- ✅ Soft delete (deactivate) with reason tracking
- ✅ Reactivate previously deactivated balances
- ✅ Hard delete (permanent removal)
- ✅ Frontend UI integration
- ✅ API endpoint functionality
- ✅ Database constraint validation

### Migration Instructions

To apply these changes to an existing database:

1. Run the migration script:
   ```sql
   \i database/migrations/002_add_soft_delete_to_employee_leave_balances.sql
   ```

2. Verify the changes:
   ```sql
   \d employee_leave_balances
   ```

3. Test the API endpoints with HR user credentials.

### Rollback Instructions

To rollback these changes:

1. Drop the added constraints:
   ```sql
   ALTER TABLE employee_leave_balances DROP CONSTRAINT check_employee_leave_balances_soft_delete;
   ALTER TABLE employee_leave_balances DROP CONSTRAINT fk_employee_leave_balances_deleted_by;
   ALTER TABLE employee_leave_balances DROP CONSTRAINT fk_employee_leave_balances_reactivated_by;
   ```

2. Drop the added columns:
   ```sql
   ALTER TABLE employee_leave_balances DROP COLUMN is_active, deleted_by, deleted_at, deletion_reason, reactivated_by, reactivated_at;
   ```

**Note**: This will permanently lose any soft delete data that has been recorded.

## Database Cleanup Scripts

### Delete Requests Script

Added comprehensive cleanup script for request-related data:

#### Script: `npm run db:delete-requests`

**Purpose**: Permanently deletes all request-related data including:
- Leave requests
- Overtime requests  
- Time correction requests
- Related notifications
- Related attendance records
- Related audit logs

**Features**:
- Transaction safety with rollback on errors
- Confirmation prompt to prevent accidental deletion
- Detailed deletion statistics and verification
- Maintains referential integrity

**Usage**:
```bash
npm run db:delete-requests
```

**Safety**: 
- Requires explicit "yes" confirmation
- All operations within database transaction
- Comprehensive verification after deletion

**Documentation**: See `DELETE_REQUESTS_DOCUMENTATION.md` for complete details.

