/**
 * Employee Controller
 * 
 * This controller handles employee management requests for the HR Management System.
 */

import { Request, Response, NextFunction } from 'express';
import { employeeService } from '../services/employee.service';
import { notificationService } from '../services/notification.service';
import { CreateEmployeeRequest, UpdateEmployeeRequest } from '../types/employee';
import { CustomError } from '../utils/errors';
import { query } from '../config/database/connection';

export class EmployeeController {
  /**
   * Create a new employee
   */
  async createEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const createData: CreateEmployeeRequest = req.body;

      // Validate required fields
      if (!createData.email || createData.email.trim() === '') {
        throw new CustomError('Email is required', 400);
      }

      if (!createData.full_name || createData.full_name.trim() === '') {
        throw new CustomError('Full name is required', 400);
      }

      if (!createData.role) {
        throw new CustomError('Role is required', 400);
      }

      // Validate role
      if (!['hr', 'department_head', 'employee'].includes(createData.role)) {
        throw new CustomError('Invalid role. Must be hr, department_head, or employee', 400);
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(createData.email)) {
        throw new CustomError('Invalid email format', 400);
      }

      // Validate gender if provided
      if (createData.gender && !['male', 'female'].includes(createData.gender)) {
        throw new CustomError('Invalid gender. Must be male or female', 400);
      }

      // Validate monthly salary for employees
      if (createData.role === 'employee' && createData.monthly_salary && createData.monthly_salary < 0) {
        throw new CustomError('Monthly salary cannot be negative', 400);
      }

      // Validate email verification status
      if (createData.email_verified && typeof createData.email_verified !== 'boolean') {
        throw new CustomError('Email verification status must be a boolean', 400);
      }

      // Validate user activation status
      if (createData.is_active && typeof createData.is_active !== 'boolean') {
        throw new CustomError('User activation status must be a boolean', 400);
      }

      console.log('Controller: About to call employeeService.createEmployee with:', createData);
      
      const result = await employeeService.createEmployee(createData);
      
      console.log('Controller: Employee service result:', result);

      if (!result.success) {
        console.log('Controller: Employee creation failed:', result.message);
        throw new CustomError(result.message, 400);
      }

      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all employees
   */
  async getAllEmployees(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await employeeService.getAllEmployees();

      if (!result.success) {
        throw new CustomError(result.message, 500);
      }

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get employee by ID
   */
  async getEmployeeById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      if (!id) {
        throw new CustomError('Employee ID is required', 400);
      }

      const result = await employeeService.getEmployeeById(id);

      if (!result.success) {
        throw new CustomError(result.message, 404);
      }

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update employee
   */
  async updateEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const updateData: UpdateEmployeeRequest = req.body;

      if (!id) {
        throw new CustomError('Employee ID is required', 400);
      }

      // Validate that at least one field is being updated
      if (!updateData.full_name && !updateData.position && !updateData.gender && !updateData.department_id && 
          updateData.monthly_salary === undefined && updateData.is_active === undefined) {
        throw new CustomError('At least one field must be provided for update', 400);
      }

      // Validate full name if provided
      if (updateData.full_name && updateData.full_name.trim() === '') {
        throw new CustomError('Full name cannot be empty', 400);
      }

      // Validate gender if provided
      if (updateData.gender && !['male', 'female'].includes(updateData.gender)) {
        throw new CustomError('Invalid gender. Must be male or female', 400);
      }

      // Validate email verification status if provided
      if (updateData.email_verified && typeof updateData.email_verified !== 'boolean') {
        throw new CustomError('Email verification status must be a boolean', 400);
      }

      // Validate user activation status if provided
      if (updateData.is_active && typeof updateData.is_active !== 'boolean') {
        throw new CustomError('User activation status must be a boolean', 400);
      }

      // Validate monthly salary if provided
      if (updateData.monthly_salary !== undefined && updateData.monthly_salary < 0) {
        throw new CustomError('Monthly salary cannot be negative', 400);
      }

      const result = await employeeService.updateEmployee(id, updateData);

      if (!result.success) {
        throw new CustomError(result.message, result.message.includes('not found') ? 404 : 400);
      }

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete employee
   */
  async deleteEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      console.log('Delete employee controller called with ID:', id);

      if (!id) {
        console.log('No employee ID provided');
        throw new CustomError('Employee ID is required', 400);
      }

      console.log('Calling employee service delete method');
      const result = await employeeService.deleteEmployee(id);
      console.log('Employee service delete result:', result);

      if (!result.success) {
        console.log('Employee service delete failed:', result.message);
        throw new CustomError(result.message, result.message.includes('not found') ? 404 : 400);
      }

      console.log('Employee deleted successfully, sending response');
      res.status(200).json(result);
    } catch (error) {
      console.error('Error in deleteEmployee controller:', error);
      next(error);
    }
  }

  /**
   * Reactivate employee
   */
  async reactivateEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      console.log('Reactivate employee controller called with ID:', id);

      if (!id) {
        console.log('No employee ID provided');
        throw new CustomError('Employee ID is required', 400);
      }

      console.log('Calling employee service reactivate method');
      const result = await employeeService.reactivateEmployee(id);
      console.log('Employee service reactivate result:', result);

      if (!result.success) {
        console.log('Employee service reactivate failed:', result.message);
        throw new CustomError(result.message, 400);
      }

      console.log('Employee reactivated successfully, sending response');
      res.status(200).json(result);
    } catch (error) {
      console.error('Error in reactivateEmployee controller:', error);
      next(error);
    }
  }

  /**
   * Hard delete employee (permanent deletion)
   */
  async hardDeleteEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      console.log('Hard delete employee controller called with ID:', id);

      if (!id) {
        console.log('No employee ID provided');
        throw new CustomError('Employee ID is required', 400);
      }

      console.log('Calling employee service hard delete method');
      const result = await employeeService.hardDeleteEmployee(id);
      console.log('Employee service hard delete result:', result);

      if (!result.success) {
        console.log('Employee service hard delete failed:', result.message);
        throw new CustomError(result.message, 400);
      }

      console.log('Employee hard deleted successfully, sending response');
      res.status(200).json(result);
    } catch (error) {
      console.error('Error in hardDeleteEmployee controller:', error);
      next(error);
    }
  }

  /**
   * Get employees by department
   */
  async getEmployeesByDepartment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { departmentId } = req.params;

      if (!departmentId) {
        throw new CustomError('Department ID is required', 400);
      }

      const result = await employeeService.getEmployeesByDepartment(departmentId);

      if (!result.success) {
        throw new CustomError(result.message, 500);
      }

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get employee dashboard data
   */
  async getDashboardData(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      console.log('getDashboardData called with req.user:', req.user);
      const userId = req.user?.userId;
      
      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }
      
      console.log('User ID:', userId);

      // Get basic user info
      const userResult = await query(
        `SELECT u.*, d.name as department_name 
         FROM users u 
         LEFT JOIN departments d ON u.department_id = d.id 
         WHERE u.id = $1`,
        [userId]
      );

      if (userResult.rows.length === 0) {
        throw new CustomError('User not found', 404);
      }

      const user = userResult.rows[0];
      console.log('User found:', user.full_name);

      // Get today's attendance
      const today = new Date().toISOString().split('T')[0];
      console.log('Fetching attendance for date:', today);
      
      const attendanceResult = await query(
        `SELECT * FROM attendance_records 
         WHERE user_id = $1 AND date = $2`,
        [userId, today]
      );

      const todayAttendance = attendanceResult.rows[0] || null;
      console.log('Today attendance:', todayAttendance);

      // Get recent activities (last 5)
      console.log('Fetching recent activities');
      const activitiesResult = await query(
        `SELECT 'attendance' as type, 'Clock in recorded' as description, date as created_at
         FROM attendance_records 
         WHERE user_id = $1 AND morning_login_time IS NOT NULL
         UNION ALL
         SELECT 'leave' as type, 'Leave request submitted' as description, created_at
         FROM leave_requests 
         WHERE user_id = $1
         UNION ALL
         SELECT 'overtime' as type, 'Overtime request submitted' as description, created_at
         FROM overtime_requests 
         WHERE user_id = $1
         ORDER BY created_at DESC 
         LIMIT 5`,
        [userId]
      );
      console.log('Recent activities:', activitiesResult.rows.length);

      const dashboardData = {
        user: {
          full_name: user.full_name,
          email: user.email,
          position: user.position,
          department_name: user.department_name,
          employee_id: user.employee_id
        },
        today_attendance: todayAttendance,
        recent_activities: activitiesResult.rows
      };

      res.status(200).json({
        success: true,
        message: 'Dashboard data retrieved successfully',
        data: dashboardData,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error in getDashboardData:', error);
      if (error instanceof Error) {
        console.error('Error message:', error.message);
        console.error('Error stack:', error.stack);
      }
      next(error);
    }
  }

  /**
   * Get employee attendance summary
   */
  async getAttendanceSummary(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      console.log('getAttendanceSummary called with req.user:', req.user);
      const userId = req.user?.userId;
      
      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }
      
      console.log('User ID:', userId);

      const today = new Date().toISOString().split('T')[0];
      const currentMonth = new Date().toISOString().slice(0, 7);

      // Get today's attendance
      const todayResult = await query(
        `SELECT * FROM attendance_records 
         WHERE user_id = $1 AND date = $2`,
        [userId, today]
      );

      const todayAttendance = todayResult.rows[0];

      // Get monthly hours
      const monthlyResult = await query(
        `SELECT COALESCE(SUM(total_hours_worked), 0) as monthly_hours
         FROM attendance_records 
         WHERE user_id = $1 AND TO_CHAR(date, 'YYYY-MM') = $2`,
        [userId, currentMonth]
      );

      const monthlyHours = monthlyResult.rows[0]?.monthly_hours || 0;

      // Determine today's status
      let todayStatus = 'Not Clocked In';
      if (todayAttendance) {
        if (todayAttendance.morning_login_time && todayAttendance.morning_logout_time && 
            todayAttendance.afternoon_login_time && todayAttendance.afternoon_logout_time) {
          todayStatus = 'Completed';
        } else if (todayAttendance.morning_login_time) {
          todayStatus = 'In Progress';
        }
      }

      // Get recent attendance (last 5 records)
      const recentResult = await query(
        `SELECT date, 
                morning_login_time,
                morning_logout_time,
                afternoon_login_time,
                afternoon_logout_time,
                total_hours_worked,
                status
         FROM attendance_records 
         WHERE user_id = $1 AND date <= $2
         ORDER BY date DESC 
         LIMIT 5`,
        [userId, today]
      );

      console.log('Recent attendance query result:', recentResult.rows);
      console.log('Number of records:', recentResult.rows.length);

      const summary = {
        today_status: todayStatus,
        today_hours: todayAttendance?.total_hours_worked || 0,
        monthly_hours: monthlyHours,
        recent_attendance: recentResult.rows
      };

      console.log('Summary being sent:', summary);

      res.status(200).json({
        success: true,
        message: 'Attendance summary retrieved successfully',
        data: summary,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error in getAttendanceSummary:', error);
      if (error instanceof Error) {
        console.error('Error message:', error.message);
        console.error('Error stack:', error.stack);
      }
      next(error);
    }
  }

  /**
   * Get employee leave balance
   */
  async getLeaveBalance(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;
      
      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Get leave balances with leave type information
      const balanceResult = await query(
        `SELECT elb.*, lt.name as leave_type_name, lt.description as leave_type_description,
                lt.is_unlimited as leave_type_is_unlimited, lt.default_days as leave_type_default_days
         FROM employee_leave_balances elb
         JOIN leave_types lt ON elb.leave_type_id = lt.id
         WHERE elb.user_id = $1 AND elb.is_active = true
         ORDER BY lt.name`,
        [userId]
      );

      console.log('Leave balance query result:', balanceResult.rows);
      console.log('Number of leave balances:', balanceResult.rows.length);

      // Transform data to match frontend expectations
      const transformedData = {
        total_remaining: balanceResult.rows.reduce((sum: number, row: any) => sum + (parseFloat(row.remaining_days) || 0), 0),
        vacation_remaining: balanceResult.rows.find((row: any) => row.leave_type_name?.toLowerCase().includes('vacation'))?.remaining_days || 0,
        sick_remaining: balanceResult.rows.find((row: any) => row.leave_type_name?.toLowerCase().includes('sick'))?.remaining_days || 0,
        emergency_remaining: balanceResult.rows.find((row: any) => row.leave_type_name?.toLowerCase().includes('emergency'))?.remaining_days || 0,
        maternity_remaining: balanceResult.rows.find((row: any) => row.leave_type_name?.toLowerCase().includes('maternity'))?.remaining_days || 0,
        paternity_remaining: balanceResult.rows.find((row: any) => row.leave_type_name?.toLowerCase().includes('paternity'))?.remaining_days || 0,
        balances: balanceResult.rows
      };

      console.log('Transformed leave balance data:', transformedData);

      res.status(200).json({
        success: true,
        message: 'Leave balance retrieved successfully',
        data: transformedData,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      next(error);
    }
  }

  /**
   * Get employee pending requests
   */
  async getPendingRequests(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;
      
      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Get pending leave requests
      const leaveRequests = await query(
        `SELECT 'leave' as type, id, created_at, status
         FROM leave_requests 
         WHERE user_id = $1 AND status IN ('pending_department_head', 'approved_department_head')
         ORDER BY created_at DESC`,
        [userId]
      );

      // Get pending overtime requests
      const overtimeRequests = await query(
        `SELECT 'overtime' as type, id, created_at, status
         FROM overtime_requests 
         WHERE user_id = $1 AND status IN ('pending')
         ORDER BY created_at DESC`,
        [userId]
      );

      // Get pending time correction requests
      const timeCorrections = await query(
        `SELECT 'time_correction' as type, id, created_at, status
         FROM time_correction_requests 
         WHERE user_id = $1 AND status IN ('pending')
         ORDER BY created_at DESC`,
        [userId]
      );

      const allRequests = [
        ...leaveRequests.rows,
        ...overtimeRequests.rows,
        ...timeCorrections.rows
      ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      res.status(200).json({
        success: true,
        message: 'Pending requests retrieved successfully',
        data: allRequests,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      next(error);
    }
  }

  /**
   * Get employee overtime requests
   */
  async getOvertimeRequests(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;
      
      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      const result = await query(
        `SELECT * FROM overtime_requests 
         WHERE user_id = $1 
         ORDER BY created_at DESC`,
        [userId]
      );

      res.status(200).json({
        success: true,
        message: 'Overtime requests retrieved successfully',
        data: result.rows,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      next(error);
    }
  }

  /**
   * Submit overtime request
   */
  async submitOvertimeRequest(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;
      const { date, requested_hours, start_time, end_time, reason } = req.body;

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      const result = await query(
        `INSERT INTO overtime_requests (user_id, date, requested_hours, start_time, end_time, reason, status, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, 'pending', CURRENT_TIMESTAMP)
         RETURNING *`,
        [userId, date, requested_hours, start_time, end_time, reason]
      );

      res.status(201).json({
        success: true,
        message: 'Overtime request submitted successfully',
        data: result.rows[0],
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      next(error);
    }
  }

  /**
   * Update overtime request
   */
  async updateOvertimeRequest(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;
      const { id } = req.params;
      const { date, requested_hours, start_time, end_time, reason } = req.body;

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Verify the request belongs to the user and is pending
      const existingRequest = await query(
        `SELECT * FROM overtime_requests WHERE id = $1 AND user_id = $2`,
        [id, userId]
      );

      if (existingRequest.rows.length === 0) {
        throw new CustomError('Overtime request not found', 404);
      }

      if (existingRequest.rows[0].status !== 'pending') {
        throw new CustomError('Only pending requests can be updated', 400);
      }

      const result = await query(
        `UPDATE overtime_requests 
         SET date = $1, requested_hours = $2, start_time = $3, end_time = $4, reason = $5, updated_at = CURRENT_TIMESTAMP
         WHERE id = $6 AND user_id = $7
         RETURNING *`,
        [date, requested_hours, start_time, end_time, reason, id, userId]
      );

      res.status(200).json({
        success: true,
        message: 'Overtime request updated successfully',
        data: result.rows[0],
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      next(error);
    }
  }

  /**
   * Cancel overtime request
   */
  async cancelOvertimeRequest(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;
      const { id } = req.params;

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Verify the request belongs to the user and is pending
      const existingRequest = await query(
        `SELECT * FROM overtime_requests WHERE id = $1 AND user_id = $2`,
        [id, userId]
      );

      if (existingRequest.rows.length === 0) {
        throw new CustomError('Overtime request not found', 404);
      }

      if (existingRequest.rows[0].status !== 'pending') {
        throw new CustomError('Only pending requests can be cancelled', 400);
      }

      // Hard delete the request
      await query(
        `DELETE FROM overtime_requests WHERE id = $1 AND user_id = $2`,
        [id, userId]
      );

      res.status(200).json({
        success: true,
        message: 'Overtime request cancelled successfully',
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      next(error);
    }
  }

  /**
   * Get employee time corrections
   */
  async getTimeCorrections(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;
      
      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      const result = await query(
        `SELECT 
           tcr.*,
           ar.date
         FROM time_correction_requests tcr
         JOIN attendance_records ar ON tcr.attendance_record_id = ar.id
         WHERE tcr.user_id = $1 
         ORDER BY tcr.created_at DESC`,
        [userId]
      );

      res.status(200).json({
        success: true,
        message: 'Time corrections retrieved successfully',
        data: result.rows,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      next(error);
    }
  }

  /**
   * Submit time correction request
   */
  async submitTimeCorrectionRequest(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      console.log('Time correction request received:', req.body);
      const userId = req.user?.userId;
      const { date, correction_type, requested_time, reason } = req.body;

      console.log('User ID:', userId);
      console.log('Request data:', { date, correction_type, requested_time, reason });

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Validate required fields
      if (!date || !correction_type || !requested_time || !reason) {
        throw new CustomError('Missing required fields: date, correction_type, requested_time, reason', 400);
      }

      // Validate correction type
      if (!['morning_in', 'morning_out', 'afternoon_in', 'afternoon_out'].includes(correction_type)) {
        throw new CustomError('Invalid correction type', 400);
      }

      console.log('Looking for attendance record for user:', userId, 'date:', date);
      
      // Find the attendance record for the given date and user
      const attendanceRecord = await query(
        'SELECT id FROM attendance_records WHERE user_id = $1 AND date = $2',
        [userId, date]
      );

      console.log('Attendance record query result:', attendanceRecord.rows);

      if (attendanceRecord.rows.length === 0) {
        throw new CustomError('No attendance record found for the specified date', 404);
      }

      const attendanceRecordId = attendanceRecord.rows[0].id;
      console.log('Found attendance record ID:', attendanceRecordId);

      // Check if a time correction request already exists for this attendance record and correction type
      const existingRequest = await query(
        'SELECT id FROM time_correction_requests WHERE user_id = $1 AND attendance_record_id = $2 AND correction_type = $3',
        [userId, attendanceRecordId, correction_type]
      );

      console.log('Existing request check result:', existingRequest.rows);

      if (existingRequest.rows.length > 0) {
        throw new CustomError('A time correction request already exists for this date and correction type', 409);
      }

      console.log('Inserting time correction request...');
      const result = await query(
        `INSERT INTO time_correction_requests (user_id, attendance_record_id, correction_type, requested_time, reason, status, created_at)
         VALUES ($1, $2, $3, $4, $5, 'pending', CURRENT_TIMESTAMP)
         RETURNING *`,
        [userId, attendanceRecordId, correction_type, requested_time, reason]
      );

      console.log('Time correction request inserted successfully:', result.rows[0]);

      // Send notification to department head
      try {
        await notificationService.sendTimeCorrectionNotification(result.rows[0]);
      } catch (notificationError) {
        console.error('Failed to send time correction notification:', notificationError);
        // Don't fail the request if notification fails
      }

      res.status(201).json({
        success: true,
        message: 'Time correction request submitted successfully',
        data: result.rows[0],
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error in submitTimeCorrectionRequest:', error);
      next(error);
    }
  }

  // Clock in/out methods removed - only available through kiosk system
  // Employees should use the kiosk terminal for attendance recording

  /**
   * Get employee attendance history
   */
  async getAttendanceHistory(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;
      const { start_date, end_date } = req.query;
      
      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      let queryText = `SELECT * FROM attendance_records WHERE user_id = $1`;
      let params = [userId];

      if (start_date && end_date) {
        queryText += ` AND date BETWEEN $2 AND $3`;
        params.push(start_date, end_date);
      }

      queryText += ` ORDER BY date DESC`;

      const result = await query(queryText, params);

      res.status(200).json({
        success: true,
        message: 'Attendance history retrieved successfully',
        data: result.rows,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      next(error);
    }
  }

  /**
   * Get employee payroll records
   */
  async getPayrollRecords(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;
      
      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      const result = await query(
        `SELECT pr.*, pp.period_name, pp.start_date, pp.end_date
         FROM payroll_records pr
         JOIN payroll_periods pp ON pr.payroll_period_id = pp.id
         WHERE pr.user_id = $1
         ORDER BY pp.start_date DESC`,
        [userId]
      );

      res.status(200).json({
        success: true,
        message: 'Payroll records retrieved successfully',
        data: result.rows,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      next(error);
    }
  }

  /**
   * Get employee payroll summary
   */
  async getPayrollSummary(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;
      
      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Get current year payroll summary
      const currentYear = new Date().getFullYear();
      const result = await query(
        `SELECT 
           COUNT(*) as total_periods,
           COALESCE(SUM(pr.gross_pay), 0) as total_gross_pay,
           COALESCE(SUM(pr.net_pay), 0) as total_net_pay,
           COALESCE(AVG(pr.gross_pay), 0) as average_gross_pay,
           COALESCE(AVG(pr.net_pay), 0) as average_net_pay
         FROM payroll_records pr
         JOIN payroll_periods pp ON pr.payroll_period_id = pp.id
         WHERE pr.user_id = $1 AND EXTRACT(YEAR FROM pp.start_date) = $2`,
        [userId, currentYear]
      );

      const summary = result.rows[0] || {
        total_periods: 0,
        total_gross_pay: 0,
        total_net_pay: 0,
        average_gross_pay: 0,
        average_net_pay: 0
      };

      // Get latest/current payroll period record for the employee to populate dashboard tiles
      const latestResult = await query(
        `SELECT pp.period_name,
                pr.gross_pay,
                pr.net_pay
         FROM payroll_records pr
         JOIN payroll_periods pp ON pr.payroll_period_id = pp.id
         WHERE pr.user_id = $1
         ORDER BY pp.start_date DESC
         LIMIT 1`,
        [userId]
      );

      const latest = latestResult.rows[0] || null;

      const responseData = {
        ...summary,
        current_period: latest?.period_name || null,
        current_gross_pay: latest?.gross_pay || 0,
        current_net_pay: latest?.net_pay || 0
      };

      res.status(200).json({
        success: true,
        message: 'Payroll summary retrieved successfully',
        data: responseData,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      next(error);
    }
  }

  /**
   * Download paystub
   */
  async downloadPaystub(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;
      const { id } = req.params;
      
      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Verify the payroll record belongs to the user
      const recordResult = await query(
        `SELECT * FROM payroll_records WHERE id = $1 AND user_id = $2`,
        [id, userId]
      );

      if (recordResult.rows.length === 0) {
        throw new CustomError('Payroll record not found or access denied', 404);
      }

      // Get benefits and deductions for this payroll record
      const benefitsResult = await query(
        `SELECT * FROM payroll_benefits WHERE payroll_record_id = $1`,
        [id]
      );

      const deductionsResult = await query(
        `SELECT * FROM payroll_deductions WHERE payroll_record_id = $1`,
        [id]
      );

      // Attach benefits and deductions to the record
      const record = {
        ...recordResult.rows[0],
        benefits: benefitsResult.rows,
        deductions: deductionsResult.rows
      };

      res.status(200).json({
        success: true,
        message: 'Paystub data retrieved successfully',
        data: record,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      next(error);
    }
  }

  /**
   * Bulk import employees from CSV data
   */
  async bulkImportEmployees(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const employeesData: CreateEmployeeRequest[] = (req.body as any).employees || req.body;

      if (!Array.isArray(employeesData) || employeesData.length === 0) {
        throw new CustomError('Invalid request. Expected an array of employee data.', 400);
      }

      // Validate each employee data
      const errors: any[] = [];
      employeesData.forEach((emp, index) => {
        if (!emp.email || !emp.full_name) {
          errors.push({
            row: index + 1,
            error: 'Missing required fields: email and full_name are required'
          });
        }
      });

      if (errors.length > 0) {
        throw new CustomError('Validation failed. Please check the employee data.', 400);
      }

      // Call service to bulk create employees
      const result = await employeeService.bulkCreateEmployees(employeesData);

      res.status(200).json({
        success: result.success,
        message: result.message,
        data: result.data,
        errors: result.errors,
        summary: {
          total: employeesData.length,
          success: result.data?.length || 0,
          failed: result.errors?.length || 0
        },
        timestamp: result.timestamp
      });

    } catch (error) {
      next(error);
    }
  }
}
