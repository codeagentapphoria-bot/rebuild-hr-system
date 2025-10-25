/**
 * Employees Integration Tests
 * 
 * This module tests the employees-related API endpoints for the HR Management System.
 */

import request from 'supertest';
import { jest, describe, beforeEach, it, expect } from '@jest/globals';

// Mock the database connection
const mockQuery = jest.fn().mockResolvedValue({ rows: [] });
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
          req.user = { userId: 'user-id', role: 'hr' };
          return next();
        }
        if (token === 'dept-token') {
          req.user = { userId: 'dept-id', role: 'department_head', departmentId: 'dept-1' };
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

describe('Employees Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/employees', () => {
    it('should return all employees', async () => {
      const mockEmployees = [
        {
          id: 'emp-1',
          email: 'john.doe@company.com',
          full_name: 'John Doe',
          position: 'Software Engineer',
          role: 'employee',
          department_id: 'dept-1',
          employee_id: 'EMP-2025-0000001',
          monthly_salary: 50000,
          is_active: true,
          email_verified: true,
          department_name: 'IT Department',
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          id: 'emp-2',
          email: 'jane.smith@company.com',
          full_name: 'Jane Smith',
          position: 'Senior Developer',
          role: 'employee',
          department_id: 'dept-1',
          employee_id: 'EMP-2025-0000002',
          monthly_salary: 60000,
          is_active: true,
          email_verified: true,
          department_name: 'IT Department',
          created_at: new Date(),
          updated_at: new Date()
        }
      ];

      mockQuery.mockResolvedValueOnce({ rows: mockEmployees });

      const response = await request(app)
        .get('/api/employees')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.data[0].full_name).toBe('John Doe');
    });

    it('should return 401 for missing token', async () => {
      const response = await request(app)
        .get('/api/employees')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Unauthorized');
    });
  });

  describe('GET /api/employees/:id', () => {
    it('should return specific employee', async () => {
      const mockEmployee = {
        id: 'emp-1',
        email: 'john.doe@company.com',
        full_name: 'John Doe',
        position: 'Software Engineer',
        role: 'employee',
        department_id: 'dept-1',
        employee_id: 'EMP-2025-0000001',
        monthly_salary: 50000,
        is_active: true,
        email_verified: true,
        department_name: 'IT Department',
        created_at: new Date(),
        updated_at: new Date()
      };

      mockQuery.mockResolvedValueOnce({ rows: [mockEmployee] });

      const response = await request(app)
        .get('/api/employees/emp-1')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.full_name).toBe('John Doe');
    });

    it('should return 404 for non-existent employee', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .get('/api/employees/non-existent')
        .set('Authorization', 'Bearer mock-token')
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/employees', () => {
    it('should create new employee', async () => {
      const employeeData = {
        email: 'new.employee@company.com',
        full_name: 'New Employee',
        position: 'Junior Developer',
        role: 'employee',
        department_id: 'dept-1',
        monthly_salary: 40000
      };

      const mockEmployee = {
        id: 'emp-3',
        ...employeeData,
        employee_id: 'EMP-2025-0000003',
        is_active: true,
        email_verified: false,
        created_at: new Date(),
        updated_at: new Date()
      };

      // Mock the check for existing user (should return empty)
      mockQuery.mockResolvedValueOnce({ rows: [] });
      // Mock the employee ID generation query (should return empty for new year)
      mockQuery.mockResolvedValueOnce({ rows: [] });
      // Mock the insert operation
      mockQuery.mockResolvedValueOnce({ rows: [mockEmployee] });
      // Mock the profile query with department information
      mockQuery.mockResolvedValueOnce({ rows: [mockEmployee] });

      const response = await request(app)
        .post('/api/employees')
        .set('Authorization', 'Bearer mock-token')
        .send(employeeData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.full_name).toBe(employeeData.full_name);
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(app)
        .post('/api/employees')
        .set('Authorization', 'Bearer mock-token')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/employees/:id', () => {
    it('should update employee', async () => {
      const updateData = {
        full_name: 'John Doe Updated',
        position: 'Senior Software Engineer',
        monthly_salary: 55000
      };

      const mockEmployee = {
        id: 'emp-1',
        email: 'john.doe@company.com',
        ...updateData,
        role: 'employee',
        department_id: 'dept-1',
        employee_id: 'EMP-2025-0000001',
        is_active: true,
        email_verified: true,
        updated_at: new Date()
      };

      // Mock the check for existing employee (should return the employee)
      mockQuery.mockResolvedValueOnce({ rows: [{ id: 'emp-1' }] });
      // Mock the update operation
      mockQuery.mockResolvedValueOnce({ rows: [mockEmployee] });
      // Mock the profile query with department information
      mockQuery.mockResolvedValueOnce({ rows: [mockEmployee] });

      const response = await request(app)
        .put('/api/employees/emp-1')
        .set('Authorization', 'Bearer mock-token')
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.full_name).toBe(updateData.full_name);
    });
  });

  describe('DELETE /api/employees/:id', () => {
    it('should deactivate employee', async () => {
      const mockEmployee = {
        id: 'emp-1',
        is_active: false,
        updated_at: new Date()
      };

      // Mock the check for existing employee (should return the employee)
      mockQuery.mockResolvedValueOnce({ rows: [{ id: 'emp-1' }] });
      // Mock the soft delete operation
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .delete('/api/employees/emp-1')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Employee deleted successfully');
    });
  });

  describe('GET /api/employees/department/:departmentId', () => {
    it('should return employees by department', async () => {
      const mockEmployees = [
        {
          id: 'emp-1',
          full_name: 'John Doe',
          position: 'Software Engineer',
          department_id: 'dept-1',
          employee_id: 'EMP-2025-0000001',
          is_active: true
        }
      ];

      mockQuery.mockResolvedValueOnce({ rows: mockEmployees });

      const response = await request(app)
        .get('/api/employees/department/dept-1')
        .set('Authorization', 'Bearer dept-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].department_id).toBe('dept-1');
    });
  });
});
