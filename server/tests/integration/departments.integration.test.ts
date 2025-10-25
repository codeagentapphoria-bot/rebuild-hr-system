/**
 * Departments Integration Tests
 * 
 * This module tests the departments-related API endpoints for the HR Management System.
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
          req.user = { userId: 'user-id', role: 'hr' };
          return next();
        }
        if (token === 'dept-token') {
          req.user = { userId: 'dept-id', role: 'department_head' };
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

describe('Departments Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/departments', () => {
    it('should return all departments', async () => {
      const mockDepartments = [
        {
          id: 'dept-1',
          name: 'IT Department',
          description: 'Information Technology Department',
          department_head_id: 'head-1',
          department_head_name: 'John Manager',
          created_by: 'hr-1',
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          id: 'dept-2',
          name: 'HR Department',
          description: 'Human Resources Department',
          department_head_id: 'head-2',
          department_head_name: 'Jane Manager',
          created_by: 'hr-1',
          created_at: new Date(),
          updated_at: new Date()
        }
      ];

      mockQuery.mockResolvedValueOnce({ rows: mockDepartments });

      const response = await request(app)
        .get('/api/departments')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.data[0].name).toBe('IT Department');
    });

    it('should return 401 for missing token', async () => {
      const response = await request(app)
        .get('/api/departments')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Unauthorized');
    });
  });

  describe('GET /api/departments/:id', () => {
    it('should return specific department', async () => {
      const mockDepartment = {
        id: 'dept-1',
        name: 'IT Department',
        description: 'Information Technology Department',
        department_head_id: 'head-1',
        department_head_name: 'John Manager',
        created_by: 'hr-1',
        created_at: new Date(),
        updated_at: new Date()
      };

      mockQuery.mockResolvedValueOnce({ rows: [mockDepartment] });

      const response = await request(app)
        .get('/api/departments/dept-1')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('IT Department');
    });

    it('should return 404 for non-existent department', async () => {
      // Mock the database query to return empty result
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .get('/api/departments/non-existent')
        .set('Authorization', 'Bearer mock-token')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('not found');
    });
  });

  describe('POST /api/departments', () => {
    it('should create new department', async () => {
      const departmentData = {
        name: 'Finance Department',
        description: 'Financial management and accounting',
        department_head_id: 'head-3'
      };

      const mockDepartment = {
        id: 'dept-3',
        ...departmentData,
        department_head_name: 'Finance Manager',
        created_by: 'hr-1',
        created_at: new Date(),
        updated_at: new Date()
      };

      // Mock the check for existing department (should return empty)
      mockQuery.mockResolvedValueOnce({ rows: [] });
      // Mock the insert operation
      mockQuery.mockResolvedValueOnce({ rows: [mockDepartment] });

      const response = await request(app)
        .post('/api/departments')
        .set('Authorization', 'Bearer mock-token')
        .send(departmentData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe(departmentData.name);
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(app)
        .post('/api/departments')
        .set('Authorization', 'Bearer mock-token')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/departments/:id', () => {
    it('should update department', async () => {
      const updateData = {
        name: 'IT Department Updated',
        description: 'Updated Information Technology Department'
      };

      const mockDepartment = {
        id: 'dept-1',
        ...updateData,
        department_head_id: 'head-1',
        department_head_name: 'John Manager',
        created_by: 'hr-1',
        updated_at: new Date()
      };

      // Mock the check for existing department (should return the department)
      mockQuery.mockResolvedValueOnce({ rows: [{ id: 'dept-1' }] });
      // Mock the name check (should return empty - no conflict)
      mockQuery.mockResolvedValueOnce({ rows: [] });
      // Mock the update operation
      mockQuery.mockResolvedValueOnce({ rows: [mockDepartment] });

      const response = await request(app)
        .put('/api/departments/dept-1')
        .set('Authorization', 'Bearer mock-token')
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe(updateData.name);
    });
  });

  describe('DELETE /api/departments/:id', () => {
    it('should delete department', async () => {
      const mockResult = {
        id: 'dept-1',
        deleted: true
      };

      // Mock the check for existing department (should return the department)
      mockQuery.mockResolvedValueOnce({ rows: [{ id: 'dept-1' }] });
      // Mock the users check (should return 0 users)
      mockQuery.mockResolvedValueOnce({ rows: [{ count: '0' }] });
      // Mock the delete operation
      mockQuery.mockResolvedValueOnce({ rows: [mockResult] });

      const response = await request(app)
        .delete('/api/departments/dept-1')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('GET /api/departments/without-heads', () => {
    it('should return departments without heads', async () => {
      const mockDepartments = [
        {
          id: 'dept-3',
          name: 'Finance Department',
          description: 'Financial management',
          department_head_id: null,
          created_at: new Date(),
          updated_at: new Date()
        }
      ];

      mockQuery.mockResolvedValueOnce({ rows: mockDepartments });

      const response = await request(app)
        .get('/api/departments/without-heads')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].department_head_id).toBeNull();
    });
  });

  // Note: Department head assignment functionality not implemented yet
  describe.skip('PUT /api/departments/:id/head', () => {
    it('should assign department head', async () => {
      const headData = {
        department_head_id: 'head-4'
      };

      const mockDepartment = {
        id: 'dept-1',
        name: 'IT Department',
        description: 'Information Technology Department',
        department_head_id: 'head-4',
        department_head_name: 'New Manager',
        updated_at: new Date()
      };

      mockQuery.mockResolvedValueOnce({ rows: [mockDepartment] });

      const response = await request(app)
        .put('/api/departments/dept-1/head')
        .set('Authorization', 'Bearer mock-token')
        .send(headData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.department_head_id).toBe('head-4');
    });
  });
});
