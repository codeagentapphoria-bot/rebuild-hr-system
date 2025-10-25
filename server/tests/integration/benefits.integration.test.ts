/**
 * Benefits Integration Tests
 * 
 * This module tests the benefits-related API endpoints for the HR Management System.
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

describe('Benefits Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/benefit-categories', () => {
    it('should return all benefit categories', async () => {
      const mockCategories = [
        {
          id: 'cat-1',
          name: 'Allowances',
          description: 'Monthly allowances for employees',
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          id: 'cat-2',
          name: 'Bonuses',
          description: 'Annual bonuses and incentives',
          created_at: new Date(),
          updated_at: new Date()
        }
      ];

      mockQuery.mockResolvedValueOnce({ rows: mockCategories });

      const response = await request(app)
        .get('/api/benefit-categories')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.data[0].name).toBe('Allowances');
    });

    it('should return 401 for missing token', async () => {
      const response = await request(app)
        .get('/api/benefit-categories')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Unauthorized');
    });
  });

  describe('POST /api/benefit-categories', () => {
    it('should create new benefit category', async () => {
      const categoryData = {
        name: 'Insurance',
        description: 'Health and life insurance benefits'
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
        .post('/api/benefit-categories')
        .set('Authorization', 'Bearer mock-token')
        .send(categoryData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe(categoryData.name);
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(app)
        .post('/api/benefit-categories')
        .set('Authorization', 'Bearer mock-token')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/benefit-types', () => {
    it('should return all benefit types', async () => {
      const mockTypes = [
        {
          id: 'type-1',
          name: 'PERA',
          description: 'Personal Economic Relief Allowance',
          category_id: 'cat-1',
          value: 2000,
          frequency: 'monthly',
          is_active: true,
          is_taxable: false,
          created_at: new Date(),
          updated_at: new Date()
        }
      ];

      mockQuery.mockResolvedValueOnce({ rows: mockTypes });

      const response = await request(app)
        .get('/api/benefit-types')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].name).toBe('PERA');
    });
  });

  describe('POST /api/benefit-types', () => {
    it('should create new benefit type', async () => {
      const typeData = {
        name: 'Transportation Allowance',
        description: 'Monthly transportation allowance',
        category_id: 'cat-1',
        value: 5000,
        frequency: 'monthly',
        is_active: true,
        is_taxable: false,
        created_by: 'hr-1'
      };

      const mockType = {
        id: 'type-2',
        ...typeData,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      };

      // Mock the check for existing category (should return the category)
      mockQuery.mockResolvedValueOnce({ rows: [{ id: 'cat-1' }] });
      // Mock the check for existing benefit type (should return empty)
      mockQuery.mockResolvedValueOnce({ rows: [] });
      // Mock the insert operation
      mockQuery.mockResolvedValueOnce({ rows: [mockType] });

      const response = await request(app)
        .post('/api/benefit-types')
        .set('Authorization', 'Bearer mock-token')
        .send(typeData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe(typeData.name);
    });
  });

  describe('GET /api/employee-benefits', () => {
    it('should return employee benefits', async () => {
      const mockBenefits = [
        {
          id: 'ben-1',
          employee_id: 'emp-1',
          benefit_type_id: 'type-1',
          is_active: true,
          assigned_at: new Date(),
          created_at: new Date(),
          updated_at: new Date()
        }
      ];

      mockQuery.mockResolvedValueOnce({ rows: mockBenefits });

      const response = await request(app)
        .get('/api/employee-benefits')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].is_active).toBe(true);
    });
  });

  describe('POST /api/employee-benefits', () => {
    it('should assign benefit to employee', async () => {
      const benefitData = {
        user_id: 'emp-1',
        benefit_type_id: 'type-1',
        assigned_by: 'hr-1'
      };

      const mockBenefit = {
        id: 'ben-2',
        ...benefitData,
        is_active: true,
        assigned_by: 'hr-1',
        assigned_at: new Date(),
        created_at: new Date(),
        updated_at: new Date()
      };

      // Mock the check for existing user (should return the user)
      mockQuery.mockResolvedValueOnce({ rows: [{ id: 'emp-1' }] });
      // Mock the check for existing benefit type (should return the type)
      mockQuery.mockResolvedValueOnce({ rows: [{ id: 'type-1' }] });
      // Mock the check for existing employee benefit (should return empty)
      mockQuery.mockResolvedValueOnce({ rows: [] });
      // Mock the insert operation
      mockQuery.mockResolvedValueOnce({ rows: [mockBenefit] });

      const response = await request(app)
        .post('/api/employee-benefits')
        .set('Authorization', 'Bearer mock-token')
        .send(benefitData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user_id).toBe(benefitData.user_id);
    });
  });
});
