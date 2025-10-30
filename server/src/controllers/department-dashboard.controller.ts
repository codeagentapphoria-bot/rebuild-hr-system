import { Request, Response, NextFunction } from 'express';
import { query } from '../config/database/connection';
import { CustomError } from '../utils/errors';
import { LeaveRequestService } from '../services/leave-request.service';
import { OvertimeService } from '../services/overtime.service';
import { PayrollPeriodService } from '../services/payroll-period.service';
import { PayrollRecordService } from '../services/payroll-record.service';
import { notificationService } from '../services/notification.service';

export class DepartmentDashboardController {
  /**
   * Get department statistics
   */
  async getDepartmentStats(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Get department head's department
      const userResult = await query(
        'SELECT department_id FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        throw new CustomError('User not found', 404);
      }

      const departmentId = userResult.rows[0].department_id;

      if (!departmentId) {
        throw new CustomError('Department not assigned', 400);
      }

      // Get statistics - using separate queries to avoid complex joins
      const [totalEmployees, presentToday, pendingLeave, pendingOvertime] = await Promise.all([
        // Total active employees
        query(
          `SELECT COUNT(*) as count FROM users WHERE department_id = $1 AND role = 'employee' AND is_active = true`,
          [departmentId]
        ),
        // Present today
        query(
          `SELECT COUNT(DISTINCT ar.user_id) as count FROM attendance_records ar 
           JOIN users u ON ar.user_id = u.id 
           WHERE u.department_id = $1 AND u.role = 'employee' AND ar.date = CURRENT_DATE`,
          [departmentId]
        ),
        // Pending leave requests
        query(
          `SELECT COUNT(*) as count FROM leave_requests lr 
           JOIN users u ON lr.user_id = u.id 
           WHERE u.department_id = $1 AND u.role = 'employee' 
           AND lr.status IN ('pending_department_head', 'approved_department_head')`,
          [departmentId]
        ),
        // Pending overtime
        query(
          `SELECT COUNT(*) as count FROM overtime_requests ot 
           JOIN users u ON ot.user_id = u.id 
           WHERE u.department_id = $1 AND u.role = 'employee' AND ot.status = 'pending'`,
          [departmentId]
        )
      ]);

      const totalEmp = parseInt(totalEmployees.rows[0].count) || 0;
      const present = parseInt(presentToday.rows[0].count) || 0;
      const attendanceRate = totalEmp > 0 ? Math.round((present / totalEmp) * 100) : 0;

      res.json({
        success: true,
        data: {
          total_employees: totalEmp,
          present_today: present,
          active_today: present, // Alias for frontend
          attendance_rate: attendanceRate,
          pending_leave_requests: parseInt(pendingLeave.rows[0].count) || 0,
          pending_overtime: parseInt(pendingOvertime.rows[0].count) || 0,
          pending_overtime_requests: parseInt(pendingOvertime.rows[0].count) || 0 // Alias for frontend
        },
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get department information
   */
  async getDepartmentInfo(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Get department head's department
      const userResult = await query(
        'SELECT department_id FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        throw new CustomError('User not found', 404);
      }

      const departmentId = userResult.rows[0].department_id;

      if (!departmentId) {
        throw new CustomError('Department not assigned', 400);
      }

      // Get department information with department head
      const deptResult = await query(
        `SELECT 
          d.id, 
          d.name, 
          d.description, 
          d.created_at,
          u.full_name as department_head_name,
          u.email as department_head_email
        FROM departments d
        LEFT JOIN users u ON d.id = u.department_id AND u.role = 'department_head'
        WHERE d.id = $1`,
        [departmentId]
      );

      if (deptResult.rows.length === 0) {
        throw new CustomError('Department not found', 404);
      }

      const departmentData = deptResult.rows[0];

      res.json({
        success: true,
        data: {
          ...departmentData,
          department_head: departmentData.department_head_name || 'Not assigned'
        },
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get department employees
   */
  async getDepartmentEmployees(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Get department head's department
      const userResult = await query(
        'SELECT department_id FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        throw new CustomError('User not found', 404);
      }

      const departmentId = userResult.rows[0].department_id;

      if (!departmentId) {
        throw new CustomError('Department not assigned', 400);
      }

      // Get department employees
      const employeesResult = await query(
        `SELECT 
          id, 
          email, 
          full_name, 
          position, 
          employee_id, 
          is_active,
          created_at
        FROM users 
        WHERE department_id = $1 AND role = 'employee'
        ORDER BY full_name`,
        [departmentId]
      );

      res.json({
        success: true,
        data: employeesResult.rows,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get department attendance
   */
  async getDepartmentAttendance(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;
      const { date, employeeId } = req.query;

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Get department head's department
      const userResult = await query(
        'SELECT department_id FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        throw new CustomError('User not found', 404);
      }

      const departmentId = userResult.rows[0].department_id;

      if (!departmentId) {
        throw new CustomError('Department not assigned', 400);
      }

      // Build query based on filters
      let attendanceQuery = `
        SELECT 
          ar.*,
          u.full_name as employee_name,
          u.employee_id,
          u.position
        FROM attendance_records ar
        JOIN users u ON ar.user_id = u.id
        WHERE u.department_id = $1 AND u.role = 'employee'
      `;

      const queryParams = [departmentId];

      // Filter by date if provided
      if (date) {
        attendanceQuery += ` AND ar.date = $${queryParams.length + 1}`;
        queryParams.push(date as string);
      }

      // Filter by employee if provided
      if (employeeId) {
        attendanceQuery += ` AND u.id = $${queryParams.length + 1}`;
        queryParams.push(employeeId as string);
      }

      attendanceQuery += ` ORDER BY ar.date DESC, u.full_name`;

      const attendanceResult = await query(attendanceQuery, queryParams);

      res.json({
        success: true,
        data: attendanceResult.rows,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get pending leave requests for the department
   */
  async getLeaveRequests(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Get department head's department
      const userResult = await query(
        'SELECT department_id FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        throw new CustomError('User not found', 404);
      }

      const departmentId = userResult.rows[0].department_id;

      if (!departmentId) {
        throw new CustomError('Department not assigned', 400);
      }

      // Get pending leave requests from department employees
      const leaveRequestsResult = await query(
        `SELECT 
          lr.id,
          lr.user_id,
          lr.leave_type_id,
          lt.name as leave_type_name,
          lr.start_date,
          lr.end_date,
          lr.total_days,
          lr.reason,
          lr.status,
          lr.department_head_comments,
          lr.hr_comments,
          lr.created_at,
          u.full_name as employee_name,
          u.employee_id,
          u.position
        FROM leave_requests lr
        JOIN users u ON lr.user_id = u.id
        LEFT JOIN leave_types lt ON lr.leave_type_id = lt.id
        WHERE u.department_id = $1 
        AND lr.status IN ('pending_department_head', 'approved_department_head', 'denied_department_head')
        ORDER BY lr.created_at DESC`,
        [departmentId]
      );

      res.json({
        success: true,
        data: leaveRequestsResult.rows,
        timestamp: new Date().toISOString()
      });
    } catch (error: any) {
      console.error('Error in getLeaveRequests:', error);
      console.error('Error details:', error.message, error.stack);
      next(error);
    }
  }

  /**
   * Get pending overtime requests for the department
   */
  async getPendingOvertimeRequests(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Get department head's department
      const userResult = await query(
        'SELECT department_id FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        throw new CustomError('User not found', 404);
      }

      const departmentId = userResult.rows[0].department_id;

      if (!departmentId) {
        throw new CustomError('Department not assigned', 400);
      }

      // Get pending overtime requests from department employees
      const overtimeRequestsResult = await query(
        `SELECT 
          ot.id,
          ot.user_id,
          ot.date,
          ot.requested_hours,
          ot.approved_hours,
          ot.start_time,
          ot.end_time,
          ot.reason,
          ot.status,
          ot.approval_notes,
          ot.created_at,
          u.full_name as employee_name,
          u.employee_id,
          u.position
        FROM overtime_requests ot
        JOIN users u ON ot.user_id = u.id
        WHERE u.department_id = $1 
        AND ot.status IN ('pending', 'approved', 'denied')
        ORDER BY ot.created_at DESC`,
        [departmentId]
      );

      res.json({
        success: true,
        data: overtimeRequestsResult.rows,
        timestamp: new Date().toISOString()
      });
    } catch (error: any) {
      console.error('Error in getPendingOvertimeRequests:', error);
      console.error('Error details:', error.message, error.stack);
      next(error);
    }
  }

  /**
   * Get pending time correction requests for the department
   */
  async getPendingTimeCorrectionRequests(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Get department head's department
      const userResult = await query(
        'SELECT department_id FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        throw new CustomError('User not found', 404);
      }

      const departmentId = userResult.rows[0].department_id;

      if (!departmentId) {
        throw new CustomError('Department not assigned', 400);
      }

      // Get pending time correction requests from department employees
      const timeCorrectionRequestsResult = await query(
        `SELECT 
          tcr.id,
          tcr.user_id,
          tcr.attendance_record_id,
          tcr.correction_type,
          tcr.requested_time,
          tcr.reason,
          tcr.approved_time,
          tcr.status,
          tcr.approval_comments,
          tcr.created_at,
          u.full_name as employee_name,
          u.employee_id,
          u.position,
          ar.date as attendance_date
        FROM time_correction_requests tcr
        JOIN users u ON tcr.user_id = u.id
        LEFT JOIN attendance_records ar ON tcr.attendance_record_id = ar.id
        WHERE u.department_id = $1 
        AND tcr.status IN ('pending', 'approved', 'denied')
        ORDER BY tcr.created_at DESC`,
        [departmentId]
      );

      res.json({
        success: true,
        data: timeCorrectionRequestsResult.rows,
        timestamp: new Date().toISOString()
      });
    } catch (error: any) {
      console.error('Error in getPendingTimeCorrectionRequests:', error);
      console.error('Error details:', error.message, error.stack);
      next(error);
    }
  }

  /**
   * Approve a leave request by department head
   */
  async approveLeaveRequest(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const leaveRequestService = new LeaveRequestService();

      const { id } = req.params;
      const { comments } = req.body;
      const userId = req.user?.userId;

      if (!id) {
        throw new CustomError('Leave request ID is required', 400);
      }

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      const result = await leaveRequestService.approveByDepartmentHead(
        id,
        userId,
        comments
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error: any) {
      next(error);
    }
  }

  /**
   * Deny a leave request by department head
   */
  async denyLeaveRequest(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const leaveRequestService = new LeaveRequestService();

      const { id } = req.params;
      const { comments } = req.body;
      const userId = req.user?.userId;

      if (!id) {
        throw new CustomError('Leave request ID is required', 400);
      }

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      const result = await leaveRequestService.denyByDepartmentHead(
        id,
        userId,
        comments
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error: any) {
      next(error);
    }
  }

  /**
   * Approve an overtime request by department head
   */
  async approveOvertimeRequest(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const overtimeService = new OvertimeService();

      const { id } = req.params;
      const { comments, approved_hours } = req.body;
      const userId = req.user?.userId;

      if (!id) {
        throw new CustomError('Overtime request ID is required', 400);
      }

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      const result = await overtimeService.approveOvertimeRequest(
        id,
        userId,
        approved_hours || 0,
        comments
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error: any) {
      next(error);
    }
  }

  /**
   * Deny an overtime request by department head
   */
  async denyOvertimeRequest(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const overtimeService = new OvertimeService();

      const { id } = req.params;
      const { comments } = req.body;
      const userId = req.user?.userId;

      if (!id) {
        throw new CustomError('Overtime request ID is required', 400);
      }

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      const result = await overtimeService.denyOvertimeRequest(
        id,
        userId,
        comments
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error: any) {
      next(error);
    }
  }

  /**
   * Get payroll periods for department head review
   */
  async getPayrollPeriods(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Find this department id
      const userResult = await query(
        'SELECT department_id FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        throw new CustomError('User not found', 404);
      }

      const departmentId = userResult.rows[0].department_id;
      if (!departmentId) {
        throw new CustomError('Department not assigned', 400);
      }

      // Get payroll periods visible to this department head that still need action
      const periodsResult = await query(`
        SELECT DISTINCT pp.*
        FROM payroll_periods pp
        JOIN payroll_records pr ON pp.id = pr.payroll_period_id
        JOIN users u ON pr.user_id = u.id
        WHERE u.department_id = $1
          AND pp.status IN ('department_review', 'hr_review')
          AND pr.status IN ('pending', 'hr_review_requested')
        ORDER BY pp.start_date DESC
      `, [departmentId]);

      res.status(200).json({
        success: true,
        data: periodsResult.rows,
        message: 'Payroll periods pending department action retrieved successfully',
        timestamp: new Date().toISOString()
      });
    } catch (error: any) {
      next(error);
    }
  }

  /**
   * Get approved payroll periods for department head
   */
  async getApprovedPayrollPeriods(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Get department head's department
      const userResult = await query(
        'SELECT department_id FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        throw new CustomError('User not found', 404);
      }

      const departmentId = userResult.rows[0].department_id;

      if (!departmentId) {
        throw new CustomError('Department not assigned', 400);
      }

      // Get payroll periods where this department has all payroll records approved
      const result = await query(`
        WITH dept_records AS (
          SELECT 
            pp.id as period_id,
            COUNT(pr.id) as total_employees,
            COUNT(CASE WHEN pr.status = 'approved_by_department' THEN 1 END) as approved_employees,
            SUM(pr.gross_pay) as total_gross_pay,
            SUM(pr.total_benefits) as total_benefits,
            SUM(pr.total_deductions) as total_deductions,
            SUM(pr.net_pay) as total_net_pay
          FROM payroll_periods pp
          JOIN payroll_records pr ON pp.id = pr.payroll_period_id
          JOIN users u ON pr.user_id = u.id
          WHERE u.department_id = $1
          GROUP BY pp.id
        )
        SELECT 
          pp.id,
          pp.period_name,
          pp.start_date,
          pp.end_date,
          pp.status,
          pp.generated_at,
          pp.completed_at,
          dr.total_employees,
          dr.total_gross_pay,
          dr.total_benefits,
          dr.total_deductions,
          dr.total_net_pay
        FROM payroll_periods pp
        JOIN dept_records dr ON dr.period_id = pp.id
        WHERE dr.total_employees = dr.approved_employees
        ORDER BY pp.start_date DESC
      `, [departmentId]);

      res.json({
        success: true,
        data: result.rows,
        message: 'Approved payroll periods retrieved successfully',
        timestamp: new Date().toISOString()
      });
    } catch (error: any) {
      next(error);
    }
  }

  /**
   * Get department payroll records for a specific period
   */
  async getDepartmentPayroll(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;
      const { period_id } = req.query;

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      if (!period_id) {
        throw new CustomError('Period ID is required', 400);
      }

      // Get department head's department
      const userResult = await query(
        'SELECT department_id FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        throw new CustomError('User not found', 404);
      }

      const departmentId = userResult.rows[0].department_id;

      if (!departmentId) {
        throw new CustomError('Department not assigned', 400);
      }

      // Get payroll records for the department in the specified period
      // Restrict visibility to periods submitted for review or later
      const payrollRecordsResult = await query(`
        SELECT 
          pr.*,
          u.full_name as employee_name,
          u.employee_id as employee_id_number,
          u.position,
          pp.period_name,
          pp.start_date,
          pp.end_date
        FROM payroll_records pr
        JOIN users u ON pr.user_id = u.id
        JOIN payroll_periods pp ON pr.payroll_period_id = pp.id
        WHERE u.department_id = $1 
        AND pr.payroll_period_id = $2
        AND pp.status IN ('department_review', 'hr_review', 'approved', 'distributed', 'completed')
        ORDER BY u.full_name
      `, [departmentId, period_id]);

      const records = payrollRecordsResult.rows;

      // Calculate summary totals
      const summary = {
        totalGrossPay: records.reduce((sum: number, record: any) => sum + (Number(record.gross_pay) || 0), 0),
        totalBenefits: records.reduce((sum: number, record: any) => sum + (Number(record.total_benefits) || 0), 0),
        totalDeductions: records.reduce((sum: number, record: any) => sum + (Number(record.total_deductions) || 0), 0),
        totalNetPay: records.reduce((sum: number, record: any) => sum + (Number(record.net_pay) || 0), 0),
        totalEmployees: records.length
      };

      res.json({
        success: true,
        data: records,
        summary: summary,
        timestamp: new Date().toISOString()
      });
    } catch (error: any) {
      next(error);
    }
  }

  /**
   * Approve payroll for department
   */
  async approvePayroll(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const { period_id, notes } = req.body;
      const userId = req.user?.userId;

      if (!period_id) {
        throw new CustomError('Period ID is required', 400);
      }

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Get department head's department
      const userResult = await query(
        'SELECT department_id FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        throw new CustomError('User not found', 404);
      }

      const departmentId = userResult.rows[0].department_id;

      if (!departmentId) {
        throw new CustomError('Department not assigned', 400);
      }

      // Keep payroll period status as department_review (don't change it)
      const periodResult = await query(
        'SELECT * FROM payroll_periods WHERE id = $1',
        [period_id]
      );

      if (periodResult.rows.length === 0) {
        throw new CustomError('Payroll period not found', 404);
      }

      // Update all payroll records in the period for this department to approved
      const recordsResult = await query(`
        UPDATE payroll_records 
        SET status = 'approved_by_department', 
            department_head_approved_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE payroll_period_id = $1 
        AND user_id IN (
          SELECT id FROM users WHERE department_id = $2
        )
        RETURNING *
      `, [period_id, departmentId]);

      // Check if all departments have approved their payroll
      const departmentsResult = await query(`
        SELECT 
          pr.department_name,
          COUNT(pr.id) as total_employees,
          COUNT(CASE WHEN pr.status = 'approved_by_department' THEN 1 END) as approved_employees
        FROM payroll_records pr
        WHERE pr.payroll_period_id = $1
        GROUP BY pr.department_name
      `, [period_id]);

      const departments = departmentsResult.rows;
      const allApproved = departments.every((dept: any) => 
        parseInt(dept.total_employees) === parseInt(dept.approved_employees)
      );

      let periodStatus = 'department_review';
      let autoDistributed = false;

      // If all departments have approved, automatically distribute the payroll (per new requirement)
      if (allApproved) {
        // Update payroll period status to distributed
        await query(
          'UPDATE payroll_periods SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          ['distributed', period_id]
        );

        // Update all payroll records to distributed
        await query(`
          UPDATE payroll_records 
          SET status = 'distributed', 
              distributed_at = CURRENT_TIMESTAMP,
              updated_at = CURRENT_TIMESTAMP
          WHERE payroll_period_id = $1
        `, [period_id]);

        periodStatus = 'distributed';
        autoDistributed = true;

        // Notify employees of distribution
        try {
          const periodName = periodResult.rows[0]?.period_name || '';
          await notificationService.notifyEmployeesOfPayrollDistribution(period_id, periodName);
        } catch (e) {
          console.error('Failed to notify employees on distribution:', e);
        }
      }

      // Notify HR users that this department approved payroll
      try {
        const departmentName = (await query('SELECT name FROM departments WHERE id = $1', [departmentId])).rows[0]?.name || 'Department';
        const periodName = periodResult.rows[0]?.period_name || '';
        await notificationService.notifyHRUsers(
          'Department Payroll Approved',
          periodName
            ? `${departmentName} approved payroll for ${periodName}`
            : `${departmentName} approved payroll`,
          'payroll',
          { action_url: '/hr/payroll', action_text: 'Review Payroll' }
        );
      } catch (e) {
        console.error('Failed to notify HR on department approval:', e);
      }

      res.json({
        success: true,
          message: autoDistributed
            ? 'Payroll approved and automatically distributed to employees'
            : 'Payroll approved by department head',
        data: {
          period: { ...periodResult.rows[0], status: periodStatus },
          approved_records: recordsResult.rows.length,
          auto_distributed: autoDistributed,
          all_departments_approved: allApproved
        },
        timestamp: new Date().toISOString()
      });
    } catch (error: any) {
      next(error);
    }
  }

  /**
   * Get pending approvals summary
   */
  async getPendingApprovals(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Get department head's department
      const userResult = await query(
        'SELECT department_id FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        throw new CustomError('User not found', 404);
      }

      const departmentId = userResult.rows[0].department_id;

      if (!departmentId) {
        throw new CustomError('Department not assigned', 400);
      }

      // Get pending approvals counts
      const [pendingLeave, pendingOvertime, pendingTimeCorrections] = await Promise.all([
        // Pending leave requests
        query(
          `SELECT COUNT(*) as count FROM leave_requests lr 
           JOIN users u ON lr.user_id = u.id 
           WHERE u.department_id = $1 AND lr.status = 'pending_department_head'`,
          [departmentId]
        ),
        // Pending overtime requests
        query(
          `SELECT COUNT(*) as count FROM overtime_requests ot 
           JOIN users u ON ot.user_id = u.id 
           WHERE u.department_id = $1 AND ot.status = 'pending'`,
          [departmentId]
        ),
        // Pending time correction requests
        query(
          `SELECT COUNT(*) as count FROM time_correction_requests tcr 
           JOIN users u ON tcr.user_id = u.id 
           WHERE u.department_id = $1 AND tcr.status = 'pending'`,
          [departmentId]
        )
      ]);

      const result = {
        pending_leave_requests: parseInt(pendingLeave.rows[0].count),
        pending_overtime_requests: parseInt(pendingOvertime.rows[0].count),
        pending_time_corrections: parseInt(pendingTimeCorrections.rows[0].count),
        total_pending: parseInt(pendingLeave.rows[0].count) + parseInt(pendingOvertime.rows[0].count) + parseInt(pendingTimeCorrections.rows[0].count)
      };

      res.status(200).json({
        success: true,
        message: 'Pending approvals retrieved successfully',
        data: result,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      next(error);
    }
  }

  /**
   * Get recent activities
   */
  async getRecentActivities(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Get department head's department
      const userResult = await query(
        'SELECT department_id FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        throw new CustomError('User not found', 404);
      }

      const departmentId = userResult.rows[0].department_id;

      if (!departmentId) {
        throw new CustomError('Department not assigned', 400);
      }

      // Get recent activities (last 7 days)
      const activities = await query(
        `SELECT 
           'leave_request' as type,
           lr.id,
           u.full_name as employee_name,
           lt.name as leave_type_name,
           lr.status,
           lr.created_at,
           lr.start_date,
           lr.end_date
         FROM leave_requests lr
         JOIN users u ON lr.user_id = u.id
         JOIN leave_types lt ON lr.leave_type_id = lt.id
         WHERE u.department_id = $1 AND lr.created_at >= CURRENT_DATE - INTERVAL '7 days'
         
         UNION ALL
         
         SELECT 
           'overtime_request' as type,
           ot.id,
           u.full_name as employee_name,
           'Overtime' as leave_type_name,
           ot.status,
           ot.created_at,
           ot.date as start_date,
           ot.date as end_date
         FROM overtime_requests ot
         JOIN users u ON ot.user_id = u.id
         WHERE u.department_id = $1 AND ot.created_at >= CURRENT_DATE - INTERVAL '7 days'
         
         UNION ALL
         
         SELECT 
           'time_correction' as type,
           tcr.id,
           u.full_name as employee_name,
           'Time Correction' as leave_type_name,
           tcr.status,
           tcr.created_at,
           ar.date as start_date,
           ar.date as end_date
         FROM time_correction_requests tcr
         JOIN users u ON tcr.user_id = u.id
         JOIN attendance_records ar ON tcr.attendance_record_id = ar.id
         WHERE u.department_id = $1 AND tcr.created_at >= CURRENT_DATE - INTERVAL '7 days'
         
         ORDER BY created_at DESC
         LIMIT 20`,
        [departmentId]
      );

      res.status(200).json({
        success: true,
        message: 'Recent activities retrieved successfully',
        data: activities.rows,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      next(error);
    }
  }

  /**
   * Request HR review for payroll
   */
  async requestHRReview(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const { period_id, notes } = req.body;
      const userId = req.user?.userId;

      if (!period_id) {
        throw new CustomError('Period ID is required', 400);
      }

      if (!userId) {
        throw new CustomError('User ID not found', 401);
      }

      // Get department head's department
      const userResult = await query(
        'SELECT department_id FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        throw new CustomError('User not found', 404);
      }

      const departmentId = userResult.rows[0].department_id;

      if (!departmentId) {
        throw new CustomError('Department not assigned', 400);
      }

      // Get department name for notes
      const deptResult = await query(
        'SELECT name FROM departments WHERE id = $1',
        [departmentId]
      );
      const departmentName = deptResult.rows[0]?.name || 'Unknown Department';
      
      // Append department review request note (do not change global period status)
      const formattedNotes = notes 
        ? `[${departmentName}] ${notes}` 
        : `[${departmentName}] Department head requested HR review`;
      
      // Get existing notes and append new note
      const existingPeriod = await query(
        'SELECT notes FROM payroll_periods WHERE id = $1',
        [period_id]
      );
      
      const existingNotes = existingPeriod.rows[0]?.notes || '';
      const updatedNotes = existingNotes 
        ? `${existingNotes}\n${formattedNotes}` 
        : formattedNotes;
      
      const periodResult = await query(
        'UPDATE payroll_periods SET notes = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
        [updatedNotes, period_id]
      );

      if (periodResult.rows.length === 0) {
        throw new CustomError('Payroll period not found', 404);
      }

      // Update all payroll records in the period for this department to request HR review
      const recordsResult = await query(`
        UPDATE payroll_records 
        SET status = 'hr_review_requested', 
            department_head_notes = $1,
            updated_at = CURRENT_TIMESTAMP
        WHERE payroll_period_id = $2 
        AND user_id IN (
          SELECT id FROM users WHERE department_id = $3
        )
        RETURNING *
      `, [notes || 'Department head requested HR review', period_id, departmentId]);

      // Notify HR users that department head requested HR review
      try {
        const periodName = periodResult.rows[0]?.period_name || '';
        await notificationService.notifyHRUsers(
          'Payroll Review Requested',
          periodName
            ? `${departmentName} requested HR review for payroll period ${periodName}`
            : `${departmentName} requested HR review for payroll`,
          'payroll',
          { action_url: `/hr/payroll?tab=corrections&period_id=${period_id}`, action_text: 'Review Payroll' }
        );
      } catch (e) {
        console.error('Failed to notify HR on review request:', e);
      }

      res.json({
        success: true,
        message: 'HR review requested for payroll',
        data: {
          period: periodResult.rows[0],
          reviewed_records: recordsResult.rows.length
        },
        timestamp: new Date().toISOString()
      });
    } catch (error: any) {
      next(error);
    }
  }
}
