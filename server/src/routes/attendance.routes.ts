/**
 * Attendance Routes
 * 
 * This module defines API routes for attendance management,
 * including clock-in/out, attendance records, and attendance calculations.
 */

import { Router } from 'express';
import { attendanceController } from '../controllers/attendance.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';
import { kioskAuthMiddleware } from '../middleware/auth/kiosk-auth.middleware';

const router = Router();

// Public kiosk route secured by kiosk key
router.post('/kiosk/attendance', kioskAuthMiddleware.requireKioskKey as any, attendanceController.kioskAttendance.bind(attendanceController));

// Apply authentication middleware to all other attendance routes
router.use(jwtAuthMiddleware.authenticate as any);

// Attendance recording routes
router.post('/clock-in', attendanceController.clockIn.bind(attendanceController));
router.post('/clock-out', attendanceController.clockOut.bind(attendanceController));

// Attendance retrieval routes
router.get('/', attendanceController.getAttendanceRecords.bind(attendanceController));
router.get('/record/:date', attendanceController.getAttendanceRecord.bind(attendanceController));
router.get('/records', attendanceController.getAttendanceRecords.bind(attendanceController));
router.get('/summary', attendanceController.getAttendanceSummary.bind(attendanceController));

// Overtime request route
router.post('/overtime-request', attendanceController.createOvertimeRequest.bind(attendanceController));

// Attendance management routes
router.post('/recalculate/:date', attendanceController.recalculateAttendance.bind(attendanceController));

// HR and Department Head only routes
router.get('/all', jwtAuthMiddleware.requireRole(['hr', 'department_head']), attendanceController.getAllAttendanceRecords.bind(attendanceController));

export default router;
