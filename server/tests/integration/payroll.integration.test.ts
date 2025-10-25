/**
 * Payroll Integration Tests
 * 
 * This module tests the payroll-related API endpoints for the HR Management System.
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
        if (token === 'mock-token' || token === 'hr-token') {
          req.user = { userId: 'user-id', role: 'hr' };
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

// Import app after mocks are set up
import app from '../../src/app';

describe('Payroll Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/payroll/periods', () => {
    it('should return all payroll periods', async () => {
      const mockPeriods = [
        {
          id: 'period-1',
          period_name: 'January 2025',
          start_date: '2025-01-01',
          end_date: '2025-01-31',
          total_working_days: 23,
          total_working_hours: 184,
          status: 'completed',
          generated_at: new Date(),
          completed_at: new Date(),
          created_at: new Date(),
          updated_at: new Date()
        }
      ];

      mockQuery.mockResolvedValueOnce({ rows: mockPeriods });

      const response = await request(app)
        .get('/api/payroll/periods')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].period_name).toBe('January 2025');
    });

    it('should return 401 for missing token', async () => {
      const response = await request(app)
        .get('/api/payroll/periods')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Unauthorized');
    });
  });

  describe('POST /api/payroll/periods', () => {
    it('should create new payroll period', async () => {
      const periodData = {
        period_name: 'February 2025',
        start_date: new Date('2025-02-01'),
        end_date: new Date('2025-02-28'),
        total_working_days: 21,
        total_working_hours: 168,
        created_by: '123e4567-e89b-12d3-a456-426614174000'
      };

      const mockPeriod = {
        id: 'period-2',
        ...periodData,
        status: 'draft',
        created_at: new Date(),
        updated_at: new Date()
      };

      // Mock the check for existing period (should return empty)
      mockQuery.mockResolvedValueOnce({ rows: [] });
      // Mock the insert operation
      mockQuery.mockResolvedValueOnce({ rows: [mockPeriod] });

      const response = await request(app)
        .post('/api/payroll/periods')
        .set('Authorization', 'Bearer hr-token')
        .send(periodData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.period_name).toBe(periodData.period_name);
    });
  });

  describe.skip('GET /api/payroll/records', () => {
    it('should return payroll records', async () => {
      const mockRecords = [
        {
          id: 'record-1',
          payroll_period_id: 'period-1',
          employee_id: 'emp-1',
          employee_name: 'John Doe',
          employee_id_number: 'EMP-2025-0000001',
          department_name: 'IT Department',
          monthly_salary: 50000,
          total_worked_hours: 184,
          total_overtime_hours: 8,
          total_hours: 184,
          gross_pay: 50000,
          total_benefits: 5000,
          total_deductions: 2000,
          net_pay: 53000,
          status: 'distributed',
          created_at: new Date(),
          updated_at: new Date()
        }
      ];

      mockQuery.mockResolvedValueOnce({ rows: mockRecords });

      const response = await request(app)
        .get('/api/payroll/records')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].employee_name).toBe('John Doe');
    });
  });

  describe('GET /api/payroll/records/:id', () => {
    it('should return specific payroll record', async () => {
      const mockRecord = {
        id: 'record-1',
        payroll_period_id: 'period-1',
        employee_id: 'emp-1',
        employee_name: 'John Doe',
        employee_id_number: 'EMP-2025-0000001',
        department_name: 'IT Department',
        monthly_salary: 50000,
        total_worked_hours: 184,
        total_overtime_hours: 8,
        total_hours: 184,
        gross_pay: 50000,
        total_benefits: 5000,
        total_deductions: 2000,
        net_pay: 53000,
        status: 'distributed',
        created_at: new Date(),
        updated_at: new Date()
      };

      mockQuery.mockResolvedValueOnce({ rows: [mockRecord] });

      const response = await request(app)
        .get('/api/payroll/records/record-1')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.employee_name).toBe('John Doe');
    });
  });

  describe.skip('POST /api/payroll/generate', () => {
    it('should generate payroll for period', async () => {
      const generateData = {
        period_name: 'January 2025',
        start_date: new Date('2025-01-01'),
        end_date: new Date('2025-01-31'),
        created_by: '123e4567-e89b-12d3-a456-426614174000'
      };

      const mockResult = {
        success: true,
        message: 'Payroll generated successfully',
        period_id: 'period-1',
        records_created: 25
      };

      // Mock multiple queries needed for payroll generation
      mockQuery.mockResolvedValue({ rows: [] });

      const response = await request(app)
        .post('/api/payroll/generate')
        .set('Authorization', 'Bearer mock-token')
        .send(generateData);

      if (response.status !== 200) {
        console.log('Response status:', response.status);
        console.log('Response body:', response.body);
      }

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('generated');
    });
  });

  describe.skip('PUT /api/payroll/periods/:id/status', () => {
    it('should update payroll period status', async () => {
      const statusData = {
        status: 'processing'
      };

      const mockPeriod = {
        id: 'period-1',
        status: 'processing',
        updated_at: new Date()
      };

      mockQuery.mockResolvedValueOnce({ rows: [mockPeriod] });

      const response = await request(app)
        .put('/api/payroll/periods/period-1/status')
        .set('Authorization', 'Bearer mock-token')
        .send(statusData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('processing');
    });
  });
});
