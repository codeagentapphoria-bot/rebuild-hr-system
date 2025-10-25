/**
 * Deductions Integration Tests
 * 
 * This module tests the deductions-related API endpoints for the HR Management System.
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

describe('Deductions Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/deduction-categories', () => {
    it('should return all deduction categories', async () => {
      const mockCategories = [
        {
          id: 'cat-1',
          name: 'GIS Loans',
          description: 'Government Insurance System loans',
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          id: 'cat-2',
          name: 'HDMF Loans',
          description: 'Home Development Mutual Fund loans',
          created_at: new Date(),
          updated_at: new Date()
        }
      ];

      mockQuery.mockResolvedValueOnce({ rows: mockCategories });

      const response = await request(app)
        .get('/api/deduction-categories')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.data[0].name).toBe('GIS Loans');
    });

    it('should return 401 for missing token', async () => {
      const response = await request(app)
        .get('/api/deduction-categories')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Unauthorized');
    });
  });

  describe('POST /api/deduction-categories', () => {
    it('should create new deduction category', async () => {
      const categoryData = {
        name: 'Bank Loans',
        description: 'Individual bank loans'
      };

      const mockCategory = {
        id: 'cat-3',
        name: categoryData.name,
        description: categoryData.description,
        created_at: new Date(),
        updated_at: new Date()
      };

      // Mock the check for existing category (should return empty)
      mockQuery.mockResolvedValueOnce({ rows: [] });
      // Mock the insert operation
      mockQuery.mockResolvedValueOnce({ rows: [mockCategory] });

      const response = await request(app)
        .post('/api/deduction-categories')
        .set('Authorization', 'Bearer mock-token')
        .send(categoryData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe(categoryData.name);
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(app)
        .post('/api/deduction-categories')
        .set('Authorization', 'Bearer mock-token')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/deduction-types', () => {
    it('should return all deduction types', async () => {
      const mockTypes = [
        {
          id: 'type-1',
          name: 'CONSOL',
          description: 'Consolidated loan',
          category_id: 'cat-1',
          is_active: true,
          created_at: new Date(),
          updated_at: new Date()
        }
      ];

      mockQuery.mockResolvedValueOnce({ rows: mockTypes });

      const response = await request(app)
        .get('/api/deduction-types')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].name).toBe('CONSOL');
    });
  });

  describe('POST /api/deduction-types', () => {
    it('should create new deduction type', async () => {
      const typeData = {
        name: 'EML',
        description: 'Emergency loan',
        category_id: 'cat-1',
        is_active: true,
        created_by: 'hr-1'
      };

      const mockType = {
        id: 'type-2',
        name: typeData.name,
        description: typeData.description,
        category_id: typeData.category_id,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      };

      // Mock the check for existing category (should return the category)
      mockQuery.mockResolvedValueOnce({ rows: [{ id: 'cat-1' }] });
      // Mock the check for existing deduction type (should return empty)
      mockQuery.mockResolvedValueOnce({ rows: [] });
      // Mock the insert operation
      mockQuery.mockResolvedValueOnce({ rows: [mockType] });

      const response = await request(app)
        .post('/api/deduction-types')
        .set('Authorization', 'Bearer mock-token')
        .send(typeData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe(typeData.name);
    });
  });

  describe('GET /api/employee-deductions', () => {
    it('should return employee deductions', async () => {
      const mockDeductions = [
        {
          id: 'ded-1',
          employee_id: 'emp-1',
          deduction_type_id: 'type-1',
          original_amount: 50000,
          remaining_balance: 25000,
          monthly_deduction: 5000,
          is_active: true,
          loan_start_date: '2025-01-01',
          created_at: new Date(),
          updated_at: new Date()
        }
      ];

      mockQuery.mockResolvedValueOnce({ rows: mockDeductions });

      const response = await request(app)
        .get('/api/employee-deductions')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].original_amount).toBe(50000);
    });
  });

  describe('POST /api/employee-deductions', () => {
    it('should assign deduction to employee', async () => {
      const deductionData = {
        user_id: 'emp-1',
        deduction_type_id: 'type-1',
        original_amount: 100000,
        remaining_balance: 100000,
        monthly_deduction: 10000,
        loan_start_date: '2025-01-01',
        assigned_by: 'hr-1'
      };

      const mockDeduction = {
        id: 'ded-2',
        ...deductionData,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      };

      // Mock the check for existing user (should return the user)
      mockQuery.mockResolvedValueOnce({ rows: [{ id: 'emp-1' }] });
      // Mock the check for existing deduction type (should return the type)
      mockQuery.mockResolvedValueOnce({ rows: [{ id: 'type-1' }] });
      // Mock the check for existing employee deduction (should return empty)
      mockQuery.mockResolvedValueOnce({ rows: [] });
      // Mock the insert operation
      mockQuery.mockResolvedValueOnce({ rows: [mockDeduction] });

      const response = await request(app)
        .post('/api/employee-deductions')
        .set('Authorization', 'Bearer mock-token')
        .send(deductionData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.original_amount).toBe(deductionData.original_amount);
    });
  });
});
