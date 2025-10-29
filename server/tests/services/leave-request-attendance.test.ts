import { LeaveRequestService } from '../../src/services/leave-request.service';
import { query } from '../../src/config/database/connection';

// Mock the database connection
jest.mock('../../src/config/database/connection', () => ({
  query: jest.fn()
}));

// Mock the employee leave balance service
jest.mock('../../src/services/employee-leave-balance.service', () => ({
  employeeLeaveBalanceService: {
    updateLeaveBalanceAfterApproval: jest.fn()
  }
}));

// Mock the notification service
jest.mock('../../src/services/notification.service', () => ({
  notificationService: {
    sendApprovalNotification: jest.fn(),
    sendDenialNotification: jest.fn(),
    sendHRReviewNotification: jest.fn()
  }
}));

describe('Leave Request Service - Attendance Record Creation', () => {
  let leaveRequestService: LeaveRequestService;
  const mockQuery = query as jest.MockedFunction<typeof query>;

  beforeEach(() => {
    jest.clearAllMocks();
    leaveRequestService = new LeaveRequestService();
  });

  describe('createAttendanceRecordsForLeave', () => {
    it('should create attendance records for approved leave with correct leave type name', async () => {
      // Mock leave request data
      const mockLeaveRequest = {
        id: 'leave-request-id',
        user_id: 'user-123',
        leave_type_id: 'leave-type-456',
        start_date: '2025-01-15',
        end_date: '2025-01-17', // 3 days (Wed-Fri, excluding weekend)
        total_days: 3,
        reason: 'Vacation',
        status: 'approved_hr',
        created_at: new Date(),
        updated_at: new Date()
      };

      // Mock leave type name lookup
      mockQuery.mockResolvedValueOnce({
        rows: [{ name: 'Vacation Leave' }]
      });

      // Mock existing attendance check (no existing records)
      mockQuery.mockResolvedValueOnce({ rows: [] }); // First day check
      mockQuery.mockResolvedValueOnce({ rows: [] }); // Second day check  
      mockQuery.mockResolvedValueOnce({ rows: [] }); // Third day check

      // Mock attendance record creation (3 times for 3 days)
      mockQuery.mockResolvedValue({ rows: [] });

      // Use reflection to access private method for testing
      const createAttendanceRecordsForLeave = (leaveRequestService as any).createAttendanceRecordsForLeave.bind(leaveRequestService);
      
      await createAttendanceRecordsForLeave(mockLeaveRequest);

      // Verify leave type name was fetched
      expect(mockQuery).toHaveBeenCalledWith(
        'SELECT name FROM leave_types WHERE id = $1',
        ['leave-type-456']
      );

      // Verify attendance records were created for each day
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO attendance_records'),
        expect.arrayContaining([
          'user-123',
          '2025-01-15',
          'leave-request-id',
          'Vacation Leave', // Should be the leave type name, not ID
          8, // morning_hours_worked
          0, // morning_late_deduction_hours
          0, // afternoon_hours_worked
          0, // afternoon_late_deduction_hours
          8, // total_hours_worked
          0, // total_late_deduction_hours
          'Leave: Vacation Leave' // Should contain leave type name
        ])
      );

      // Should create 3 records (Wed, Thu, Fri - excluding weekend)
      const insertCalls = mockQuery.mock.calls.filter(call => 
        call[0].includes('INSERT INTO attendance_records')
      );
      expect(insertCalls).toHaveLength(3);
    });

    it('should skip weekends when creating attendance records', async () => {
      const mockLeaveRequest = {
        id: 'leave-request-id',
        user_id: 'user-123',
        leave_type_id: 'leave-type-456',
        start_date: '2025-01-17', // Friday
        end_date: '2025-01-20',   // Monday (weekend in between)
        total_days: 2,
        reason: 'Sick Leave',
        status: 'approved_hr',
        created_at: new Date(),
        updated_at: new Date()
      };

      // Mock leave type name lookup
      mockQuery.mockResolvedValueOnce({
        rows: [{ name: 'Sick Leave' }]
      });

      // Mock existing attendance check (no existing records)
      mockQuery.mockResolvedValueOnce({ rows: [] }); // Friday check
      mockQuery.mockResolvedValueOnce({ rows: [] }); // Monday check

      // Mock attendance record creation
      mockQuery.mockResolvedValue({ rows: [] });

      const createAttendanceRecordsForLeave = (leaveRequestService as any).createAttendanceRecordsForLeave.bind(leaveRequestService);
      
      await createAttendanceRecordsForLeave(mockLeaveRequest);

      // Should create only 2 records (Friday and Monday, skipping weekend)
      const insertCalls = mockQuery.mock.calls.filter(call => 
        call[0].includes('INSERT INTO attendance_records')
      );
      expect(insertCalls).toHaveLength(2);

      // Verify the dates are correct (Friday and Monday)
      const fridayCall = insertCalls.find(call => call[1] && call[1][1] === '2025-01-17');
      const mondayCall = insertCalls.find(call => call[1] && call[1][1] === '2025-01-20');
      
      expect(fridayCall).toBeDefined();
      expect(mondayCall).toBeDefined();
    });

    it('should not create duplicate attendance records if they already exist', async () => {
      const mockLeaveRequest = {
        id: 'leave-request-id',
        user_id: 'user-123',
        leave_type_id: 'leave-type-456',
        start_date: '2025-01-15',
        end_date: '2025-01-15',
        total_days: 1,
        reason: 'Personal Leave',
        status: 'approved_hr',
        created_at: new Date(),
        updated_at: new Date()
      };

      // Mock leave type name lookup
      mockQuery.mockResolvedValueOnce({
        rows: [{ name: 'Personal Leave' }]
      });

      // Mock existing attendance record found
      mockQuery.mockResolvedValueOnce({
        rows: [{ id: 'existing-attendance-id' }]
      });

      const createAttendanceRecordsForLeave = (leaveRequestService as any).createAttendanceRecordsForLeave.bind(leaveRequestService);
      
      await createAttendanceRecordsForLeave(mockLeaveRequest);

      // Should not create any new attendance records
      const insertCalls = mockQuery.mock.calls.filter(call => 
        call[0].includes('INSERT INTO attendance_records')
      );
      expect(insertCalls).toHaveLength(0);
    });

    it('should throw error if leave type is not found', async () => {
      const mockLeaveRequest = {
        id: 'leave-request-id',
        user_id: 'user-123',
        leave_type_id: 'non-existent-leave-type',
        start_date: '2025-01-15',
        end_date: '2025-01-15',
        total_days: 1,
        reason: 'Test Leave',
        status: 'approved_hr',
        created_at: new Date(),
        updated_at: new Date()
      };

      // Mock leave type not found
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const createAttendanceRecordsForLeave = (leaveRequestService as any).createAttendanceRecordsForLeave.bind(leaveRequestService);
      
      await expect(createAttendanceRecordsForLeave(mockLeaveRequest))
        .rejects.toThrow('Leave type not found: non-existent-leave-type');
    });
  });

  describe('processApprovedLeaveRequest integration', () => {
    it('should call createAttendanceRecordsForLeave when HR approves leave', async () => {
      const mockLeaveRequest = {
        id: 'leave-request-id',
        user_id: 'user-123',
        leave_type_id: 'leave-type-456',
        start_date: '2025-01-15',
        end_date: '2025-01-15',
        total_days: 1,
        reason: 'Vacation',
        status: 'approved_department_head', // Must be approved by dept head first
        created_at: new Date(),
        updated_at: new Date()
      };

      // Mock the initial leave request fetch
      mockQuery.mockResolvedValueOnce({ rows: [mockLeaveRequest] });

      // Mock the update query
      mockQuery.mockResolvedValueOnce({ rows: [{ ...mockLeaveRequest, status: 'approved_hr' }] });

      // Mock leave balance update
      const { employeeLeaveBalanceService } = require('../../src/services/employee-leave-balance.service');
      employeeLeaveBalanceService.updateLeaveBalanceAfterApproval.mockResolvedValueOnce({});

      // Mock leave type lookup and attendance creation
      mockQuery.mockResolvedValueOnce({ rows: [{ name: 'Vacation Leave' }] });
      mockQuery.mockResolvedValueOnce({ rows: [] }); // No existing attendance
      mockQuery.mockResolvedValueOnce({ rows: [] }); // Create attendance record

      // Mock notification
      const { notificationService } = require('../../src/services/notification.service');
      notificationService.sendApprovalNotification.mockResolvedValueOnce({});

      // Test the approval process
      const result = await leaveRequestService.updateLeaveRequest('leave-request-id', {
        status: 'approved_hr',
        approved_by: 'hr-user-id',
        comments: 'Approved by HR'
      });

      expect(result.success).toBe(true);
      
      // Verify attendance record was created
      const insertCalls = mockQuery.mock.calls.filter(call => 
        call[0].includes('INSERT INTO attendance_records')
      );
      expect(insertCalls).toHaveLength(1);
    });
  });
});
