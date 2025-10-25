import request from 'supertest';

// Mock the database connection
const mockQuery = jest.fn();
jest.mock('../../src/config/database/connection', () => ({
  query: mockQuery
}));

// Mock the password service
const mockPasswordService = {
  comparePassword: jest.fn(),
  hashPassword: jest.fn(),
  validatePasswordFormat: jest.fn()
};
jest.mock('../../src/services/auth/password.service', () => ({
  passwordService: mockPasswordService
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
      // Mock authentication middleware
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
      // Mock role-based authorization middleware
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

describe('Authentication Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/login', () => {
    it('should login successfully with valid credentials', async () => {
      const loginData = {
        email: 'hr@company.com',
        password: '12345678'
      };

      const mockUser = {
        id: 'user-id',
        email: 'hr@company.com',
        password_hash: 'hashed-password',
        full_name: 'HR Admin',
        position: 'HR Manager',
        role: 'hr',
        department_id: 'dept-id',
        employee_id: 'EMP-2025-0000001',
        monthly_salary: 60000,
        is_active: true,
        email_verified: true,
        department_name: 'Human Resources',
        department_description: 'HR Department',
        created_at: new Date(),
        updated_at: new Date()
      };

      mockQuery.mockResolvedValueOnce({ rows: [mockUser] });
      mockPasswordService.comparePassword.mockResolvedValueOnce(true);
      mockJWTService.generateAccessToken.mockReturnValueOnce('mock-access-token');
      mockJWTService.generateRefreshToken.mockReturnValueOnce('mock-refresh-token');

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.user).toBeDefined();
      expect(response.body.token).toBe('mock-access-token');
      expect(response.body.refreshToken).toBe('mock-refresh-token');
      expect(response.body.user.email).toBe(loginData.email);
    });

    it('should return 401 for invalid credentials', async () => {
      const loginData = {
        email: 'invalid@company.com',
        password: 'wrongpassword'
      };

      mockQuery.mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('USER_NOT_FOUND');
    });

    it('should return 400 for missing fields', async () => {
      const loginData = {
        email: 'hr@company.com'
        // Missing password
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should return 401 for invalid email format', async () => {
      const loginData = {
        email: 'invalid-email',
        password: '12345678'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  // Note: Register functionality not implemented in current system
  describe.skip('POST /api/auth/register', () => {
    it('should register new user successfully', async () => {
      const registerData = {
        email: 'newuser@company.com',
        password: 'SecurePassword123',
        full_name: 'New User',
        position: 'Software Developer',
        role: 'employee',
        department_id: 'dept-id',
        employee_id: 'EMP-2025-0000002',
        monthly_salary: 50000
      };

      const mockNewUser = {
        id: 'new-user-id',
        email: registerData.email,
        password_hash: 'hashed-password',
        full_name: registerData.full_name,
        position: registerData.position,
        role: registerData.role,
        department_id: registerData.department_id,
        employee_id: registerData.employee_id,
        monthly_salary: registerData.monthly_salary,
        is_active: true,
        email_verified: false,
        department_name: 'IT Department',
        department_description: 'Information Technology',
        created_at: new Date(),
        updated_at: new Date()
      };

      mockPasswordService.validatePasswordFormat.mockReturnValueOnce({
        isValid: true,
        errors: []
      });
      mockQuery
        .mockResolvedValueOnce({ rows: [] }) // Check existing user
        .mockResolvedValueOnce({ rows: [mockNewUser] }) // Insert new user
        .mockResolvedValueOnce({ rows: [mockNewUser] }); // Get user profile
      mockPasswordService.hashPassword.mockResolvedValueOnce('hashed-password');

      const response = await request(app)
        .post('/api/auth/register')
        .send(registerData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe(registerData.email);
      expect(response.body.data.user.full_name).toBe(registerData.full_name);
    });

    it('should return 400 for weak password', async () => {
      const registerData = {
        email: 'newuser@company.com',
        password: 'weak',
        full_name: 'New User',
        position: 'Software Developer',
        role: 'employee',
        department_id: 'dept-id',
        employee_id: 'EMP-2025-0000002',
        monthly_salary: 50000
      };

      mockPasswordService.validatePasswordFormat.mockReturnValueOnce({
        isValid: false,
        errors: [{ code: 'WEAK_PASSWORD', message: 'Password too weak', field: 'password' }]
      });

      const response = await request(app)
        .post('/api/auth/register')
        .send(registerData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('WEAK_PASSWORD');
    });

    it('should return 409 for existing user', async () => {
      const registerData = {
        email: 'existing@company.com',
        password: 'SecurePassword123',
        full_name: 'Existing User',
        position: 'Software Developer',
        role: 'employee',
        department_id: 'dept-id',
        employee_id: 'EMP-2025-0000002',
        monthly_salary: 50000
      };

      mockPasswordService.validatePasswordFormat.mockReturnValueOnce({
        isValid: true,
        errors: []
      });
      mockQuery.mockResolvedValueOnce({ rows: [{ id: 'existing-user-id' }] }); // User exists

      const response = await request(app)
        .post('/api/auth/register')
        .send(registerData)
        .expect(409);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('USER_EXISTS');
    });
  });

  describe('GET /api/auth/profile', () => {
    it('should return user profile for authenticated user', async () => {
      const mockUser = {
        id: 'user-id',
        email: 'hr@company.com',
        full_name: 'HR Admin',
        position: 'HR Manager',
        role: 'hr',
        department_id: 'dept-id',
        employee_id: 'EMP-2025-0000001',
        monthly_salary: 60000,
        is_active: true,
        email_verified: true,
        department_name: 'Human Resources',
        department_description: 'HR Department',
        created_at: new Date(),
        updated_at: new Date()
      };

      mockQuery.mockResolvedValueOnce({ rows: [mockUser] });
      mockJWTService.extractTokenFromHeader.mockReturnValueOnce('mock-token');
      mockJWTService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'hr' }
      });

      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.email).toBe(mockUser.email);
      expect(response.body.data.full_name).toBe(mockUser.full_name);
    });

    it('should return 401 for missing token', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Unauthorized');
    });

    it('should return 401 for invalid token', async () => {
      mockJWTService.verifyAccessToken.mockReturnValueOnce({
        success: false,
        error: { code: 'INVALID_TOKEN', message: 'Invalid token' }
      });

      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Unauthorized');
    });
  });

  // Note: Password change functionality not implemented in current system
  describe.skip('PUT /api/auth/password', () => {
    it('should update password successfully', async () => {
      const passwordData = {
        currentPassword: 'oldpassword',
        newPassword: 'NewSecurePassword123'
      };

      const mockUser = {
        password_hash: 'hashed-old-password'
      };

      mockJWTService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'employee' }
      });
      mockQuery
        .mockResolvedValueOnce({ rows: [mockUser] }) // Get current user
        .mockResolvedValueOnce({ rows: [] }); // Update password
      mockPasswordService.comparePassword.mockResolvedValueOnce(true);
      mockPasswordService.validatePasswordFormat.mockReturnValueOnce({
        isValid: true,
        errors: []
      });
      mockPasswordService.hashPassword.mockResolvedValueOnce('hashed-new-password');

      const response = await request(app)
        .put('/api/auth/password')
        .set('Authorization', 'Bearer mock-token')
        .send(passwordData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Password updated successfully');
    });

    it('should return 400 for incorrect current password', async () => {
      const passwordData = {
        currentPassword: 'wrongpassword',
        newPassword: 'NewSecurePassword123'
      };

      const mockUser = {
        password_hash: 'hashed-old-password'
      };

      mockJWTService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'employee' }
      });
      mockQuery.mockResolvedValueOnce({ rows: [mockUser] });
      mockPasswordService.comparePassword.mockResolvedValueOnce(false);

      const response = await request(app)
        .put('/api/auth/password')
        .set('Authorization', 'Bearer mock-token')
        .send(passwordData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_CURRENT_PASSWORD');
    });

    it('should return 400 for weak new password', async () => {
      const passwordData = {
        currentPassword: 'oldpassword',
        newPassword: 'weak'
      };

      const mockUser = {
        password_hash: 'hashed-old-password'
      };

      mockJWTService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'employee' }
      });
      mockQuery.mockResolvedValueOnce({ rows: [mockUser] });
      mockPasswordService.comparePassword.mockResolvedValueOnce(true);
      mockPasswordService.validatePasswordFormat.mockReturnValueOnce({
        isValid: false,
        errors: [{ code: 'WEAK_PASSWORD', message: 'Password too weak', field: 'password' }]
      });

      const response = await request(app)
        .put('/api/auth/password')
        .set('Authorization', 'Bearer mock-token')
        .send(passwordData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('WEAK_PASSWORD');
    });
  });

  describe('POST /api/auth/logout', () => {
    it('should logout successfully', async () => {
      mockJWTService.extractTokenFromHeader.mockReturnValueOnce('mock-token');
      mockJWTService.verifyAccessToken.mockReturnValueOnce({
        success: true,
        data: { userId: 'user-id', role: 'employee' }
      });

      const response = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', 'Bearer mock-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Logout successful');
    });

    it('should return 401 for missing token', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Unauthorized');
    });
  });
});
