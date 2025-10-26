import { Request, Response, NextFunction } from 'express';
import { query } from '../config/database/connection';
import { CustomError } from '../utils/errors';

export class ReportsController {
  /**
   * Get HR dashboard statistics
   */
  async getDashboardStats(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      // Only HR can access dashboard stats
      if (req.user?.role !== 'hr') {
        throw new CustomError('Forbidden: Only HR can access dashboard statistics', 403);
      }

      const today = new Date().toISOString().split('T')[0];

      // Get total employees (active only)
      const employeesResult = await query(
        `SELECT COUNT(*) as count FROM users WHERE role = 'employee' AND is_active = true`
      );
      const totalEmployees = parseInt(employeesResult.rows[0].count) || 0;

      // Get total departments
      const departmentsResult = await query(
        `SELECT COUNT(*) as count FROM departments`
      );
      const totalDepartments = parseInt(departmentsResult.rows[0].count) || 0;

      // Get active employees today (attendance)
      const activeTodayResult = await query(
        `SELECT COUNT(DISTINCT user_id) as count 
         FROM attendance_records 
         WHERE date = $1 AND status IN ('present', 'late', 'half_day')`,
        [today]
      );
      const activeToday = parseInt(activeTodayResult.rows[0].count) || 0;

      // Get pending leave requests
      const pendingLeaveResult = await query(
        `SELECT COUNT(*) as count 
         FROM leave_requests 
         WHERE status IN ('pending_department_head', 'approved_department_head')`
      );
      const pendingLeaveRequests = parseInt(pendingLeaveResult.rows[0].count) || 0;

      // Get recent activities (last 10 leave requests, attendance, etc.)
      const recentActivities: any[] = [];

      // Get recent leave requests
      const recentLeaveRequests = await query(
        `SELECT lr.*, u.full_name as employee_name, lt.name as leave_type_name
         FROM leave_requests lr
         JOIN users u ON lr.user_id = u.id
         JOIN leave_types lt ON lr.leave_type_id = lt.id
         WHERE lr.created_at >= NOW() - INTERVAL '7 days'
         ORDER BY lr.created_at DESC
         LIMIT 5`
      );

      for (const request of recentLeaveRequests.rows) {
        recentActivities.push({
          type: 'leave_request',
          description: `${request.employee_name} submitted a ${request.leave_type_name} request`,
          timestamp: new Date(request.created_at).toLocaleString(),
        });
      }

      res.json({
        success: true,
        data: {
          total_employees: totalEmployees,
          total_departments: totalDepartments,
          active_today: activeToday,
          pending_leave_requests: pendingLeaveRequests,
          recent_activities: recentActivities,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }
}
