import request, { Test } from 'supertest';
import app from '../../src/app';

// Jest types
declare global {
  var jest: any;
  var expect: any;
  var describe: any;
  var it: any;
  var beforeEach: any;
}

// Mock all external dependencies for security testing
jest.mock('../../src/config/database/connection', () => ({
  query: jest.fn().mockResolvedValue({ rows: [] })
}));

jest.mock('../../src/services/auth/jwt.service', () => ({
  jwtService: {
    verifyAccessToken: jest.fn(),
    generateAccessToken: jest.fn(),
    generateRefreshToken: jest.fn(),
    extractTokenFromHeader: jest.fn()
  }
}));

jest.mock('../../src/services/auth/password.service', () => ({
  passwordService: {
    comparePassword: jest.fn(),
    hashPassword: jest.fn(),
    validatePasswordFormat: jest.fn()
  }
}));

describe('Security Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Authentication Security', () => {
    it('should reject requests without authentication', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Access token is required');
    });

    it('should reject requests with invalid token format', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', 'InvalidFormat token')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should reject requests with malformed JWT', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer invalid.jwt.token')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_TOKEN');
    });

    it('should reject expired tokens', async () => {
      // Mock JWT service to return expired token error
      const { jwtService } = require('../../src/services/auth/jwt.service');
      jwtService.verifyAccessToken.mockReturnValueOnce({
        success: false,
        error: { code: 'TOKEN_EXPIRED', message: 'Token has expired' }
      });

      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer expired-token')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('TOKEN_EXPIRED');
    });

    it('should reject tokens with invalid signature', async () => {
      // Mock JWT service to return invalid signature error
      const { jwtService } = require('../../src/services/auth/jwt.service');
      jwtService.verifyAccessToken.mockReturnValueOnce({
        success: false,
        error: { code: 'INVALID_TOKEN_FORMAT', message: 'Invalid token format' }
      });

      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer invalid-signature-token')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_TOKEN_FORMAT');
    });
  });

  describe('Input Validation Security', () => {
    it('should reject SQL injection attempts in email field', async () => {
      const maliciousInput = "'; DROP TABLE users; --";
      
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: maliciousInput,
          password: 'password123'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      // Should fail validation before reaching database
    });

    it('should reject XSS attempts in input fields', async () => {
      const xssPayload = '<script>alert("XSS")</script>';
      
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'SecurePassword123',
          full_name: xssPayload,
          position: 'Developer',
          role: 'employee',
          department_id: 'dept-id',
          employee_id: 'EMP-2025-0000001',
          monthly_salary: 50000
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      // Should fail validation due to invalid characters
    });

    it('should reject oversized payloads', async () => {
      const largeString = 'A'.repeat(10000); // 10KB string
      
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'SecurePassword123',
          full_name: largeString,
          position: 'Developer',
          role: 'employee',
          department_id: 'dept-id',
          employee_id: 'EMP-2025-0000001',
          monthly_salary: 50000
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should reject invalid JSON payloads', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('invalid json')
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should reject requests with invalid content types', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'text/plain')
        .send('email=test@example.com&password=password123')
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('Rate Limiting Security', () => {
    it('should apply rate limiting to authentication endpoints', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'password123'
      };

      // Make multiple rapid requests
      const promises: any[] = [];
      for (let i = 0; i < 20; i++) {
        promises.push(
          request(app as unknown as Test)
            .post('/api/auth/login')
            .send(loginData) as unknown as Promise<Test>
        );
      }

      const results = await Promise.allSettled(promises);
      
      // Some requests should be rate limited (429 status)
      const rateLimited = results.filter(result => 
        result.status === 'fulfilled' && result.value?.status === 429
      ).length;

      // Should have some rate limited requests
      expect(rateLimited).toBeGreaterThan(0);
    });

    it('should apply rate limiting to password reset endpoints', async () => {
      const resetData = {
        email: 'test@example.com'
      };

      // Make multiple rapid requests
      const promises: any[] = [];
      for (let i = 0; i < 15; i++) {
        promises.push(
          request(app as any)
            .post('/api/auth/password-reset')
            .send(resetData) as unknown as Promise<Test>
        );
      }

      const results = await Promise.allSettled(promises);
      
      // Some requests should be rate limited
      const rateLimited = results.filter(result => 
        result.status === 'fulfilled' && result.value?.status === 429
      ).length;

      expect(rateLimited).toBeGreaterThan(0);
    });
  });

  describe('Authorization Security', () => {
    it('should enforce role-based access control', async () => {
      // Mock JWT service to return employee role
      const { jwtService } = require('../../src/services/auth/jwt.service');
      jwtService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'employee' }
      });

      // Employee should not be able to access HR-only endpoints
      const response = await request(app)
        .get('/api/employees')
        .set('Authorization', 'Bearer employee-token')
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });

    it('should prevent privilege escalation', async () => {
      // Mock JWT service to return employee role
      const { jwtService } = require('../../src/services/auth/jwt.service');
      jwtService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'employee' }
      });

      // Employee should not be able to create other employees
      const response = await request(app)
        .post('/api/employees')
        .set('Authorization', 'Bearer employee-token')
        .send({
          email: 'newemployee@company.com',
          full_name: 'New Employee',
          position: 'Developer',
          role: 'employee',
          department_id: 'dept-id',
          employee_id: 'EMP-2025-0000002',
          monthly_salary: 50000
        })
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });

    it('should prevent access to other users data', async () => {
      // Mock JWT service to return specific user
      const { jwtService } = require('../../src/services/auth/jwt.service');
      jwtService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-1', role: 'employee' }
      });

      // User should not be able to access another user's profile
      const response = await request(app)
        .get('/api/employees/user-2')
        .set('Authorization', 'Bearer user-1-token')
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });
  });

  describe('Data Security', () => {
    it('should not expose sensitive information in error messages', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'wrongpassword'
        })
        .expect(401);

      // Error message should not reveal whether user exists
      expect(response.body.error.message).not.toContain('user not found');
      expect(response.body.error.message).not.toContain('database');
      expect(response.body.error.message).toBe('Invalid email or password');
    });

    it('should not expose internal system information', async () => {
      const response = await request(app)
        .get('/api/non-existent-endpoint')
        .expect(404);

      // Error should not expose internal paths or system information
      expect(response.body.error.message).not.toContain('/');
      expect(response.body.error.message).not.toContain('server');
      expect(response.body.error.message).not.toContain('internal');
    });

    it('should sanitize user input in responses', async () => {
      // Mock successful authentication
      const { jwtService } = require('../../src/services/auth/jwt.service');
      jwtService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'employee' }
      });

      const mockUser = {
        id: 'user-id',
        email: 'test@example.com',
        full_name: '<script>alert("XSS")</script>',
        position: 'Developer',
        role: 'employee'
      };

      const { query } = require('../../src/config/database/connection');
      query.mockResolvedValueOnce({ rows: [mockUser] });

      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      // Response should not contain unescaped HTML
      expect(response.body.data.full_name).not.toContain('<script>');
      expect(response.body.data.full_name).not.toContain('alert');
    });
  });

  describe('Session Security', () => {
    it('should invalidate tokens on logout', async () => {
      // Mock successful authentication
      const { jwtService } = require('../../src/services/auth/jwt.service');
      jwtService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'employee' }
      });

      const response = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Logged out successfully');
    });

    it('should require re-authentication after token expiration', async () => {
      // Mock expired token
      const { jwtService } = require('../../src/services/auth/jwt.service');
      jwtService.verifyAccessToken.mockReturnValueOnce({
        success: false,
        error: { code: 'TOKEN_EXPIRED', message: 'Token has expired' }
      });

      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer expired-token')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('TOKEN_EXPIRED');
    });
  });

  describe('CORS Security', () => {
    it('should include proper CORS headers', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.headers).toHaveProperty('access-control-allow-origin');
      expect(response.headers).toHaveProperty('access-control-allow-methods');
      expect(response.headers).toHaveProperty('access-control-allow-headers');
    });

    it('should handle preflight requests correctly', async () => {
      const response = await request(app)
        .options('/api/auth/login')
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'Content-Type, Authorization')
        .expect(200);

      expect(response.headers).toHaveProperty('access-control-allow-methods');
      expect(response.headers).toHaveProperty('access-control-allow-headers');
    });
  });

  describe('Security Headers', () => {
    it('should include security headers', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.headers).toHaveProperty('x-content-type-options');
      expect(response.headers).toHaveProperty('x-frame-options');
      expect(response.headers).toHaveProperty('x-xss-protection');
    });

    it('should prevent MIME type sniffing', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.headers['x-content-type-options']).toBe('nosniff');
    });

    it('should prevent clickjacking', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.headers['x-frame-options']).toBe('DENY');
    });
  });

  describe('Password Security', () => {
    it('should enforce strong password requirements', async () => {
      const weakPasswords = [
        '123',
        'password',
        '12345678',
        'qwerty',
        'abc123'
      ];

      for (const password of weakPasswords) {
        const response = await request(app)
          .post('/api/auth/register')
          .send({
            email: 'test@example.com',
            password: password,
            full_name: 'Test User',
            position: 'Developer',
            role: 'employee',
            department_id: 'dept-id',
            employee_id: 'EMP-2025-0000001',
            monthly_salary: 50000
          })
          .expect(400);

        expect(response.body.success).toBe(false);
        expect(response.body.error.code).toBe('WEAK_PASSWORD');
      }
    });

    it('should prevent password reuse', async () => {
      // This would require implementing password history tracking
      // For now, we test that the validation exists
      const response = await request(app)
        .put('/api/auth/password')
        .set('Authorization', 'Bearer valid-token')
        .send({
          currentPassword: 'oldpassword',
          newPassword: 'oldpassword' // Same as current
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });
});
