import request from 'supertest';
import app from '../../src/app';
import { jest } from '@jest/globals';

// Mock the database connection
jest.mock('../../src/config/database/connection', () => ({
  query: jest.fn()
}));

// Mock the JWT service
jest.mock('../../src/services/auth/jwt.service', () => ({
  jwtService: {
    verifyAccessToken: jest.fn(),
    extractTokenFromHeader: jest.fn()
  }
}));

// Get the mocked functions
const { query: mockQuery } = require('../../src/config/database/connection');
const { jwtService: mockJWTService } = require('../../src/services/auth/jwt.service');

describe('Attendance Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup default JWT service mocks
    mockJWTService.extractTokenFromHeader.mockImplementation((authHeader: string) => {
      if (authHeader && authHeader.startsWith('Bearer ')) {
        return authHeader.split(' ')[1];
      }
      return null;
    });
  });

  describe('POST /api/attendance/clock-in', () => {
    it('should clock in successfully for morning session', async () => {
      const clockInData = {
        session: 'morning',
        timestamp: '2025-01-15T08:00:00Z',
        qrCodeHash: 'qr-hash-123'
      };

      const mockEmployee = {
        id: 'employee-id',
        employee_id: 'EMP-2025-0000001',
        user_id: 'user-id',
        department_id: 'dept-id',
        is_active: true
      };

      const mockAttendance = {
        id: 'attendance-id',
        user_id: 'user-id',
        date: '2025-01-15',
        morning_login_time: '2025-01-15T08:00:00Z',
        morning_logout_time: null,
        afternoon_login_time: null,
        afternoon_logout_time: null,
        morning_hours_worked: 0,
        morning_late_deduction_hours: 0,
        afternoon_hours_worked: 0,
        afternoon_late_deduction_hours: 0,
        total_hours_worked: 0,
        total_late_deduction_hours: 0,
        status: 'present',
        leave_request_id: null,
        leave_type_name: null,
        notes: null,
        created_at: new Date(),
        updated_at: new Date()
      };

      mockJWTService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'employee' }
      });
      
      // Mock database queries for clock-in
      mockQuery
        .mockResolvedValueOnce({ rows: [mockEmployee] }) // Get employee
        .mockResolvedValueOnce({ rows: [] }) // Check existing attendance
        .mockResolvedValueOnce({ rows: [mockAttendance] }) // Create attendance
        .mockResolvedValueOnce({ rows: [mockAttendance] }); // Calculate attendance hours

      const response = await request(app)
        .post('/api/attendance/clock-in')
        .set('Authorization', 'Bearer mock-token')
        .send(clockInData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.session).toBe('morning');
      expect(response.body.data.loginTime).toBe('2025-01-15T08:00:00.000Z');
    });

    it('should clock in successfully for afternoon session', async () => {
      const clockInData = {
        session: 'afternoon',
        timestamp: '2025-01-15T13:00:00Z',
        qrCodeHash: 'qr-hash-123'
      };

      const mockEmployee = {
        id: 'employee-id',
        employee_id: 'EMP-2025-0000001',
        user_id: 'user-id',
        department_id: 'dept-id',
        is_active: true
      };

      const mockAttendance = {
        id: 'attendance-id',
        employee_id: 'employee-id',
        date: '2025-01-15',
        morning_login_time: '2025-01-15T08:00:00Z',
        morning_logout_time: '2025-01-15T12:00:00Z',
        afternoon_login_time: '2025-01-15T13:00:00Z',
        afternoon_logout_time: null,
        total_hours: 4,
        overtime_hours: 0,
        is_late: false,
        late_minutes: 0,
        created_at: new Date(),
        updated_at: new Date()
      };

      mockJWTService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'employee' }
      });
      mockQuery
        .mockResolvedValueOnce({ rows: [mockEmployee] }) // Get employee
        .mockResolvedValueOnce({ rows: [mockAttendance] }) // Get existing attendance
        .mockResolvedValueOnce({ rows: [mockAttendance] }) // Update attendance
        .mockResolvedValueOnce({ rows: [mockAttendance] }); // Calculate attendance hours

      const response = await request(app)
        .post('/api/attendance/clock-in')
        .set('Authorization', 'Bearer mock-token')
        .send(clockInData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.session).toBe('afternoon');
      expect(response.body.data.loginTime).toBe('2025-01-15T13:00:00.000Z');
    });

    it('should return 400 for invalid session', async () => {
      const clockInData = {
        session: 'invalid',
        timestamp: '2025-01-15T08:00:00Z'
      };

      mockJWTService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'employee' }
      });

      const response = await request(app)
        .post('/api/attendance/clock-in')
        .set('Authorization', 'Bearer mock-token')
        .send(clockInData);

      expect(response.status).toBeGreaterThanOrEqual(400);
      expect(response.body.success).toBe(false);
    });

    it('should return 400 for already clocked in session', async () => {
      const clockInData = {
        session: 'morning',
        timestamp: '2025-01-15T08:00:00Z'
      };

      const mockEmployee = {
        id: 'employee-id',
        employee_id: 'EMP-2025-0000001',
        user_id: 'user-id',
        department_id: 'dept-id',
        is_active: true
      };

      const mockAttendance = {
        id: 'attendance-id',
        user_id: 'user-id',
        date: '2025-01-15',
        morning_login_time: '2025-01-15T08:00:00Z',
        morning_logout_time: null,
        afternoon_login_time: null,
        afternoon_logout_time: null,
        morning_hours_worked: 0,
        morning_late_deduction_hours: 0,
        afternoon_hours_worked: 0,
        afternoon_late_deduction_hours: 0,
        total_hours_worked: 0,
        total_late_deduction_hours: 0,
        status: 'present',
        leave_request_id: null,
        leave_type_name: null,
        notes: null,
        created_at: new Date(),
        updated_at: new Date()
      };

      mockJWTService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'employee' }
      });
      mockQuery
        .mockResolvedValueOnce({ rows: [mockEmployee] }) // Get employee
        .mockResolvedValueOnce({ rows: [mockAttendance] }); // Get existing attendance

      const response = await request(app)
        .post('/api/attendance/clock-in')
        .set('Authorization', 'Bearer mock-token')
        .send(clockInData);

      expect(response.status).toBeGreaterThanOrEqual(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/attendance/clock-out', () => {
    it('should clock out successfully for morning session', async () => {
      const clockOutData = {
        session: 'morning',
        timestamp: '2025-01-15T12:00:00Z'
      };

      const mockEmployee = {
        id: 'employee-id',
        employee_id: 'EMP-2025-0000001',
        user_id: 'user-id',
        department_id: 'dept-id',
        is_active: true
      };

      const mockAttendance = {
        id: 'attendance-id',
        user_id: 'user-id',
        date: '2025-01-15',
        morning_login_time: '2025-01-15T08:00:00Z',
        morning_logout_time: null,
        afternoon_login_time: null,
        afternoon_logout_time: null,
        morning_hours_worked: 0,
        morning_late_deduction_hours: 0,
        afternoon_hours_worked: 0,
        afternoon_late_deduction_hours: 0,
        total_hours_worked: 0,
        total_late_deduction_hours: 0,
        status: 'present',
        leave_request_id: null,
        leave_type_name: null,
        notes: null,
        created_at: new Date(),
        updated_at: new Date()
      };

      const updatedAttendance = {
        ...mockAttendance,
        morning_logout_time: '2025-01-15T12:00:00Z',
        total_hours: 4
      };

      mockJWTService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'employee' }
      });
      mockQuery
        .mockResolvedValueOnce({ rows: [mockEmployee] }) // Get employee
        .mockResolvedValueOnce({ rows: [mockAttendance] }) // Get existing attendance
        .mockResolvedValueOnce({ rows: [updatedAttendance] }); // Update attendance

      const response = await request(app)
        .post('/api/attendance/clock-out')
        .set('Authorization', 'Bearer mock-token')
        .send(clockOutData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.session).toBe('morning');
      expect(response.body.data.logoutTime).toBe('2025-01-15T12:00:00.000Z');
      expect(response.body.data.hoursWorked).toBe(4);
    });

    it('should return 400 for not clocked in session', async () => {
      const clockOutData = {
        session: 'morning',
        timestamp: '2025-01-15T12:00:00Z'
      };

      const mockEmployee = {
        id: 'employee-id',
        employee_id: 'EMP-2025-0000001',
        user_id: 'user-id',
        department_id: 'dept-id',
        is_active: true
      };

      const mockAttendance = {
        id: 'attendance-id',
        employee_id: 'employee-id',
        date: '2025-01-15',
        morning_login_time: null,
        morning_logout_time: null,
        afternoon_login_time: null,
        afternoon_logout_time: null,
        total_hours: 0,
        overtime_hours: 0,
        is_late: false,
        late_minutes: 0,
        created_at: new Date(),
        updated_at: new Date()
      };

      mockJWTService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'employee' }
      });
      mockQuery
        .mockResolvedValueOnce({ rows: [mockEmployee] }) // Get employee
        .mockResolvedValueOnce({ rows: [mockAttendance] }); // Get existing attendance

      const response = await request(app)
        .post('/api/attendance/clock-out')
        .set('Authorization', 'Bearer mock-token')
        .send(clockOutData);

      expect(response.status).toBeGreaterThanOrEqual(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/attendance/records', () => {
    it('should return attendance records for employee', async () => {
      const mockEmployee = {
        id: 'employee-id',
        employee_id: 'EMP-2025-0000001',
        user_id: 'user-id',
        department_id: 'dept-id',
        is_active: true
      };

      const mockRecords = [
        {
          id: 'attendance-1',
          employee_id: 'employee-id',
          date: '2025-01-15',
          morning_login_time: '2025-01-15T08:00:00Z',
          morning_logout_time: '2025-01-15T12:00:00Z',
          afternoon_login_time: '2025-01-15T13:00:00Z',
          afternoon_logout_time: '2025-01-15T17:00:00Z',
          total_hours: 8,
          overtime_hours: 0,
          is_late: false,
          late_minutes: 0,
          status: 'present'
        },
        {
          id: 'attendance-2',
          employee_id: 'employee-id',
          date: '2025-01-14',
          morning_login_time: '2025-01-14T08:30:00Z',
          morning_logout_time: '2025-01-14T12:00:00Z',
          afternoon_login_time: '2025-01-14T13:00:00Z',
          afternoon_logout_time: '2025-01-14T17:00:00Z',
          total_hours: 7.5,
          overtime_hours: 0,
          is_late: true,
          late_minutes: 30,
          status: 'late'
        }
      ];

      mockJWTService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'employee' }
      });
      mockQuery
        .mockResolvedValueOnce({ rows: [mockEmployee] }) // Get employee
        .mockResolvedValueOnce({ rows: mockRecords }); // Get attendance records

      const response = await request(app)
        .get('/api/attendance/records')
        .set('Authorization', 'Bearer mock-token')
        .query({ startDate: '2025-01-01', endDate: '2025-01-31' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.data[0].status).toBe('present');
      expect(response.body.data[1].status).toBe('late');
    });

    it('should return 401 for unauthenticated request', async () => {
      const response = await request(app)
        .get('/api/attendance/records')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('token');
    });
  });

  describe('GET /api/attendance/summary', () => {
    it('should return attendance summary for employee', async () => {
      const mockEmployee = {
        id: 'employee-id',
        employee_id: 'EMP-2025-0000001',
        user_id: 'user-id',
        department_id: 'dept-id',
        is_active: true
      };

      const mockSummary = {
        totalDays: 20,
        presentDays: 18,
        lateDays: 2,
        absentDays: 0,
        totalHours: 144,
        averageHours: 7.2,
        overtimeHours: 8
      };

      mockJWTService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'employee' }
      });
      mockQuery
        .mockResolvedValueOnce({ rows: [mockEmployee] }) // Get employee
        .mockResolvedValueOnce({ rows: [mockSummary] }); // Get summary

      const response = await request(app)
        .get('/api/attendance/summary')
        .set('Authorization', 'Bearer mock-token')
        .query({ startDate: '2025-01-01', endDate: '2025-01-31' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });

  describe('POST /api/attendance/overtime-request', () => {
    it('should create overtime request successfully', async () => {
      const overtimeData = {
        date: '2025-01-15',
        startTime: '17:00',
        endTime: '19:00',
        reason: 'Project deadline',
        hours: 2
      };

      const mockEmployee = {
        id: 'employee-id',
        employee_id: 'EMP-2025-0000001',
        user_id: 'user-id',
        department_id: 'dept-id',
        is_active: true
      };

      const mockOvertimeRequest = {
        id: 'overtime-id',
        employee_id: 'employee-id',
        date: '2025-01-15',
        start_time: '17:00',
        end_time: '19:00',
        hours: 2,
        reason: 'Project deadline',
        status: 'pending',
        created_at: new Date(),
        updated_at: new Date()
      };

      mockJWTService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'employee' }
      });
      mockQuery
        .mockResolvedValueOnce({ rows: [mockEmployee] }) // Get employee
        .mockResolvedValueOnce({ rows: [mockOvertimeRequest] }); // Create overtime request

      const response = await request(app)
        .post('/api/attendance/overtime-request')
        .set('Authorization', 'Bearer mock-token')
        .send(overtimeData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
    });

    it('should return 400 for invalid overtime data', async () => {
      const overtimeData = {
        date: '2025-01-15',
        startTime: '19:00',
        endTime: '17:00', // End time before start time
        reason: 'Project deadline',
        hours: 2
      };

      mockJWTService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'employee' }
      });

      const response = await request(app)
        .post('/api/attendance/overtime-request')
        .set('Authorization', 'Bearer mock-token')
        .send(overtimeData);

      expect(response.status).toBeGreaterThanOrEqual(400);
      expect(response.body.success).toBe(false);
    });
  });
});
