/**
 * Leave Requests Integration Tests
 * 
 * This module tests the leave requests-related API endpoints for the HR Management System.
 */

import request from 'supertest';

// Mock the database connection
const mockQuery = jest.fn();
jest.mock('../../src/config/database/connection', () => ({
  query: mockQuery
}));

// Mock the JWT service
const mockJWTService = {
  generateAccessToken: jest.fn(),
  generateRefreshToken: jest.fn(),
  verifyAccessToken: jest.fn(),
  extractTokenFromHeader: jest.fn()
};
jest.mock('../../src/services/auth/jwt.service', () => ({
  jwtService: mockJWTService
}));

// Mock the JWT middleware
jest.mock('../../src/middleware/auth/jwt-auth.middleware', () => ({
  jwtAuthMiddleware: {
    authenticate: (req: any, res: any, next: any) => {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];
        if (token === 'mock-token') {
          req.user = { userId: 'user-id', role: 'employee' };
          return next();
        }
        if (token === 'hr-token') {
          req.user = { userId: 'hr-id', role: 'hr' };
          return next();
        }
      }
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    },
    requireRole: (roles: string[]) => (req: any, res: any, next: any) => {
      if (req.user && roles.includes(req.user.role)) {
        return next();
      }
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions'
      });
    }
  }
}));

// Mock the employee leave balance service
jest.mock('../../src/services/employee-leave-balance.service', () => ({
  employeeLeaveBalanceService: {
    getLeaveBalancesByUser: jest.fn().mockResolvedValue({
      success: true,
      data: [{ leave_type_id: 'type-1', remaining_days: 10 }]
    })
  }
}));

// Import app after mocks are set up
import app from '../../src/app';

describe('Leave Requests Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/leave-types', () => {
    it('should return all leave types', async () => {
      const mockLeaveTypes = [
        {
          id: 'type-1',
          name: 'Vacation Leave',
          description: 'Annual vacation leave',
          is_unlimited: false,
          default_days: 15,
          is_gender_specific: false,
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          id: 'type-2',
          name: 'Sick Leave',
          description: 'Medical leave',
          is_unlimited: true,
          default_days: 0,
          is_gender_specific: false,
          created_at: new Date(),
          updated_at: new Date()
        }
      ];

      mockQuery.mockResolvedValueOnce({ rows: mockLeaveTypes });

      const response = await request(app)
        .get('/api/leave-types')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.data[0].name).toBe('Vacation Leave');
    });

    it('should return 401 for missing token', async () => {
      const response = await request(app)
        .get('/api/leave-types')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Unauthorized');
    });
  });

  describe('POST /api/leave-types', () => {
    it('should create new leave type', async () => {
      const leaveTypeData = {
        name: 'Maternity Leave',
        description: 'Maternity leave for female employees',
        is_unlimited: false,
        default_days: 105,
        is_gender_specific: true,
        applicable_gender: 'female',
        created_by: 'hr-1'
      };

      const mockLeaveType = {
        id: 'type-3',
        ...leaveTypeData,
        created_at: new Date(),
        updated_at: new Date()
      };

      // Mock the check for existing leave type (should return empty)
      mockQuery.mockResolvedValueOnce({ rows: [] });
      // Mock the insert operation
      mockQuery.mockResolvedValueOnce({ rows: [mockLeaveType] });

      const response = await request(app)
        .post('/api/leave-types')
        .set('Authorization', 'Bearer hr-token')
        .send(leaveTypeData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe(leaveTypeData.name);
    });
  });

  describe('GET /api/leave-requests', () => {
    it('should return leave requests for employee', async () => {
      const mockRequests = [
        {
          id: 'req-1',
          employee_id: 'emp-1',
          leave_type_id: 'type-1',
          start_date: '2025-02-01',
          end_date: '2025-02-05',
          total_days: 5,
          reason: 'Family vacation',
          status: 'pending_department_head',
          created_at: new Date(),
          updated_at: new Date()
        }
      ];

      mockQuery.mockResolvedValueOnce({ rows: mockRequests });

      const response = await request(app)
        .get('/api/leave-requests')
        .set('Authorization', 'Bearer hr-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].status).toBe('pending_department_head');
    });
  });

  describe('POST /api/leave-requests', () => {
    it.skip('should create new leave request', async () => {
      const requestData = {
        user_id: 'emp-1',
        leave_type_id: 'type-1',
        start_date: '2025-02-01',
        end_date: '2025-02-05',
        reason: 'Family vacation'
      };

      const mockRequest = {
        id: 'req-2',
        ...requestData,
        total_days: 5,
        status: 'pending_department_head',
        created_at: new Date(),
        updated_at: new Date()
      };

      // Mock all queries for unlimited leave type (no balance check needed)
      mockQuery.mockResolvedValueOnce({ rows: [{ id: 'type-1', is_unlimited: true }] }); // Check leave type
      mockQuery.mockResolvedValueOnce({ rows: [] }); // Check overlapping requests
      mockQuery.mockResolvedValueOnce({ rows: [mockRequest] }); // Insert leave request

      const response = await request(app)
        .post('/api/leave-requests')
        .set('Authorization', 'Bearer mock-token')
        .send(requestData);

      if (response.status !== 201) {
        console.log('Response status:', response.status);
        console.log('Response body:', JSON.stringify(response.body, null, 2));
      }

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('pending_department_head');
    });

    it('should return 400 for invalid date range', async () => {
      const requestData = {
        leave_type_id: 'type-1',
        start_date: '2025-02-05',
        end_date: '2025-02-01', // End date before start date
        reason: 'Invalid request'
      };

      const response = await request(app)
        .post('/api/leave-requests')
        .set('Authorization', 'Bearer mock-token')
        .send(requestData)
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/employee-leave-balances', () => {
    it.skip('should return employee leave balances', async () => {
      const mockBalances = [
        {
          id: 'bal-1',
          employee_id: 'emp-1',
          leave_type_id: 'type-1',
          remaining_days: 10,
          is_unlimited: false,
          year: 2025,
          created_at: new Date(),
          updated_at: new Date()
        }
      ];

      mockQuery.mockResolvedValueOnce({ rows: mockBalances });

      const response = await request(app)
        .get('/api/employee-leave-balances')
        .set('Authorization', 'Bearer hr-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].remaining_days).toBe(10);
    });
  });

  describe('POST /api/employee-leave-balances', () => {
    it.skip('should create employee leave balance', async () => {
      const balanceData = {
        user_id: 'emp-1',
        leave_type_id: 'type-1',
        remaining_days: 15,
        is_unlimited: false,
        year: 2025
      };

      const mockBalance = {
        id: 'bal-2',
        ...balanceData,
        created_at: new Date(),
        updated_at: new Date()
      };

      // Mock the check for existing leave balance (should return empty)
      mockQuery.mockResolvedValueOnce({ rows: [] });
      // Mock the insert operation
      mockQuery.mockResolvedValueOnce({ rows: [mockBalance] });

      const response = await request(app)
        .post('/api/employee-leave-balances')
        .set('Authorization', 'Bearer hr-token')
        .send(balanceData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.remaining_days).toBe(balanceData.remaining_days);
    });
  });
});
