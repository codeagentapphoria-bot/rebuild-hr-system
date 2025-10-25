import { UserService } from '../../../src/services/auth/user.service';
import { LoginRequest, RegisterRequest } from '../../../src/types/auth';

// Mock the database connection
const mockQuery = jest.fn();
jest.mock('@/config/database/connection', () => ({
  query: mockQuery
}));

// Mock the password service
const mockPasswordService = {
  comparePassword: jest.fn(),
  hashPassword: jest.fn(),
  validatePasswordFormat: jest.fn()
};

jest.mock('@/services/auth/password.service', () => ({
  passwordService: mockPasswordService
}));

describe('UserService', () => {
  let userService: UserService;

  beforeEach(() => {
    userService = new UserService();
    jest.clearAllMocks();
  });

  describe('authenticateUser', () => {
    it('should authenticate user with valid credentials', async () => {
      const loginData: LoginRequest = {
        email: 'test@example.com',
        password: 'password123'
      };

      const mockUser = {
        id: 'user-id',
        email: 'test@example.com',
        password_hash: 'hashed-password',
        full_name: 'Test User',
        position: 'Developer',
        role: 'employee',
        department_id: 'dept-id',
        employee_id: 'EMP-2025-0000001',
        monthly_salary: 50000,
        is_active: true,
        email_verified: true,
        department_name: 'IT Department',
        department_description: 'Information Technology',
        created_at: new Date(),
        updated_at: new Date()
      };

      mockQuery.mockResolvedValueOnce({ rows: [mockUser] });
      mockPasswordService.comparePassword.mockResolvedValueOnce(true);

      const result = await userService.authenticateUser(loginData);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.email).toBe(loginData.email);
      expect(result.data?.full_name).toBe(mockUser.full_name);
      expect(result.data?.role).toBe(mockUser.role);
      expect(mockPasswordService.comparePassword).toHaveBeenCalledWith(
        loginData.password,
        mockUser.password_hash
      );
    });

    it('should return error for non-existent user', async () => {
      const loginData: LoginRequest = {
        email: 'nonexistent@example.com',
        password: 'password123'
      };

      mockQuery.mockResolvedValueOnce({ rows: [] });

      const result = await userService.authenticateUser(loginData);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('USER_NOT_FOUND');
      expect(result.error?.message).toBe('Invalid email or password');
    });

    it('should return error for invalid password', async () => {
      const loginData: LoginRequest = {
        email: 'test@example.com',
        password: 'wrongpassword'
      };

      const mockUser = {
        id: 'user-id',
        email: 'test@example.com',
        password_hash: 'hashed-password',
        full_name: 'Test User',
        position: 'Developer',
        role: 'employee',
        department_id: 'dept-id',
        employee_id: 'EMP-2025-0000001',
        monthly_salary: 50000,
        is_active: true,
        email_verified: true,
        department_name: 'IT Department',
        department_description: 'Information Technology',
        created_at: new Date(),
        updated_at: new Date()
      };

      mockQuery.mockResolvedValueOnce({ rows: [mockUser] });
      mockPasswordService.comparePassword.mockResolvedValueOnce(false);

      const result = await userService.authenticateUser(loginData);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('INVALID_PASSWORD');
      expect(result.error?.message).toBe('Invalid email or password');
    });

    it('should handle database errors', async () => {
      const loginData: LoginRequest = {
        email: 'test@example.com',
        password: 'password123'
      };

      mockQuery.mockRejectedValueOnce(new Error('Database error'));

      const result = await userService.authenticateUser(loginData);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('AUTHENTICATION_ERROR');
    });
  });

  describe('registerUser', () => {
    it('should register new user successfully', async () => {
      const registerData: RegisterRequest = {
        email: 'newuser@example.com',
        password: 'SecurePassword123',
        full_name: 'New User',
        position: 'Developer',
        role: 'employee',
        department_id: 'dept-id',
        employee_id: 'EMP-2025-0000002',
        monthly_salary: 45000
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
        created_at: new Date(),
        updated_at: new Date()
      };

      const mockUserProfile = {
        ...mockNewUser,
        department_name: 'IT Department',
        department_description: 'Information Technology'
      };

      mockPasswordService.validatePasswordFormat.mockReturnValueOnce({
        isValid: true,
        errors: []
      });
      mockQuery
        .mockResolvedValueOnce({ rows: [] }) // Check existing user
        .mockResolvedValueOnce({ rows: [mockNewUser] }) // Insert new user
        .mockResolvedValueOnce({ rows: [mockUserProfile] }); // Get user profile
      mockPasswordService.hashPassword.mockResolvedValueOnce('hashed-password');

      const result = await userService.registerUser(registerData);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.email).toBe(registerData.email);
      expect(result.data?.full_name).toBe(registerData.full_name);
      expect(mockPasswordService.validatePasswordFormat).toHaveBeenCalledWith(registerData.password);
      expect(mockPasswordService.hashPassword).toHaveBeenCalledWith(registerData.password);
    });

    it('should return error for weak password', async () => {
      const registerData: RegisterRequest = {
        email: 'newuser@example.com',
        password: 'weak',
        full_name: 'New User',
        position: 'Developer',
        role: 'employee',
        department_id: 'dept-id',
        employee_id: 'EMP-2025-0000002',
        monthly_salary: 45000
      };

      mockPasswordService.validatePasswordFormat.mockReturnValueOnce({
        isValid: false,
        errors: [{ code: 'WEAK_PASSWORD', message: 'Password too weak', field: 'password' }]
      });

      const result = await userService.registerUser(registerData);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('WEAK_PASSWORD');
    });

    it('should return error for existing user', async () => {
      const registerData: RegisterRequest = {
        email: 'existing@example.com',
        password: 'SecurePassword123',
        full_name: 'Existing User',
        position: 'Developer',
        role: 'employee',
        department_id: 'dept-id',
        employee_id: 'EMP-2025-0000002',
        monthly_salary: 45000
      };

      mockPasswordService.validatePasswordFormat.mockReturnValueOnce({
        isValid: true,
        errors: []
      });
      mockQuery.mockResolvedValueOnce({ rows: [{ id: 'existing-user-id' }] }); // User exists

      const result = await userService.registerUser(registerData);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('USER_EXISTS');
      expect(result.error?.message).toBe('User with this email already exists');
    });

    it('should handle database errors during registration', async () => {
      const registerData: RegisterRequest = {
        email: 'newuser@example.com',
        password: 'SecurePassword123',
        full_name: 'New User',
        position: 'Developer',
        role: 'employee',
        department_id: 'dept-id',
        employee_id: 'EMP-2025-0000002',
        monthly_salary: 45000
      };

      mockPasswordService.validatePasswordFormat.mockReturnValueOnce({
        isValid: true,
        errors: []
      });
      mockQuery.mockRejectedValueOnce(new Error('Database error'));

      const result = await userService.registerUser(registerData);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('REGISTRATION_ERROR');
    });
  });

  describe('getUserProfile', () => {
    it('should return user profile for valid user ID', async () => {
      const userId = 'user-id';
      const mockUser = {
        id: userId,
        email: 'test@example.com',
        full_name: 'Test User',
        position: 'Developer',
        role: 'employee',
        department_id: 'dept-id',
        employee_id: 'EMP-2025-0000001',
        monthly_salary: 50000,
        is_active: true,
        email_verified: true,
        department_name: 'IT Department',
        department_description: 'Information Technology',
        created_at: new Date(),
        updated_at: new Date()
      };

      mockQuery.mockResolvedValueOnce({ rows: [mockUser] });

      const result = await userService.getUserProfile(userId);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.id).toBe(userId);
      expect(result.data?.email).toBe(mockUser.email);
    });

    it('should return error for non-existent user', async () => {
      const userId = 'non-existent-id';
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const result = await userService.getUserProfile(userId);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('USER_NOT_FOUND');
    });

    it('should handle database errors', async () => {
      const userId = 'user-id';
      mockQuery.mockRejectedValueOnce(new Error('Database error'));

      const result = await userService.getUserProfile(userId);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('PROFILE_ERROR');
    });
  });

  describe('updateUserPassword', () => {
    it('should update password successfully', async () => {
      const userId = 'user-id';
      const currentPassword = 'oldpassword';
      const newPassword = 'NewSecurePassword123';

      const mockUser = {
        password_hash: 'hashed-old-password'
      };

      mockQuery
        .mockResolvedValueOnce({ rows: [mockUser] }) // Get current user
        .mockResolvedValueOnce({ rows: [] }); // Update password
      mockPasswordService.comparePassword.mockResolvedValueOnce(true);
      mockPasswordService.validatePasswordFormat.mockReturnValueOnce({
        isValid: true,
        errors: []
      });
      mockPasswordService.hashPassword.mockResolvedValueOnce('hashed-new-password');

      const result = await userService.updateUserPassword(userId, currentPassword, newPassword);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Password updated successfully');
      expect(mockPasswordService.comparePassword).toHaveBeenCalledWith(currentPassword, mockUser.password_hash);
      expect(mockPasswordService.validatePasswordFormat).toHaveBeenCalledWith(newPassword);
      expect(mockPasswordService.hashPassword).toHaveBeenCalledWith(newPassword);
    });

    it('should return error for incorrect current password', async () => {
      const userId = 'user-id';
      const currentPassword = 'wrongpassword';
      const newPassword = 'NewSecurePassword123';

      const mockUser = {
        password_hash: 'hashed-old-password'
      };

      mockQuery.mockResolvedValueOnce({ rows: [mockUser] });
      mockPasswordService.comparePassword.mockResolvedValueOnce(false);

      const result = await userService.updateUserPassword(userId, currentPassword, newPassword);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('INVALID_CURRENT_PASSWORD');
    });

    it('should return error for weak new password', async () => {
      const userId = 'user-id';
      const currentPassword = 'oldpassword';
      const newPassword = 'weak';

      const mockUser = {
        password_hash: 'hashed-old-password'
      };

      mockQuery.mockResolvedValueOnce({ rows: [mockUser] });
      mockPasswordService.comparePassword.mockResolvedValueOnce(true);
      mockPasswordService.validatePasswordFormat.mockReturnValueOnce({
        isValid: false,
        errors: [{ code: 'WEAK_PASSWORD', message: 'Password too weak', field: 'password' }]
      });

      const result = await userService.updateUserPassword(userId, currentPassword, newPassword);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('WEAK_PASSWORD');
    });

    it('should return error for non-existent user', async () => {
      const userId = 'non-existent-id';
      const currentPassword = 'oldpassword';
      const newPassword = 'NewSecurePassword123';

      mockQuery.mockResolvedValueOnce({ rows: [] });

      const result = await userService.updateUserPassword(userId, currentPassword, newPassword);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('USER_NOT_FOUND');
    });
  });

  describe('userExists', () => {
    it('should return true for existing user', async () => {
      const email = 'existing@example.com';
      mockQuery.mockResolvedValueOnce({ rows: [{ id: 'user-id' }] });

      const result = await userService.userExists(email);

      expect(result).toBe(true);
      expect(mockQuery).toHaveBeenCalledWith(
        'SELECT id FROM users WHERE email = $1',
        [email]
      );
    });

    it('should return false for non-existing user', async () => {
      const email = 'nonexistent@example.com';
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const result = await userService.userExists(email);

      expect(result).toBe(false);
    });

    it('should return false on database error', async () => {
      const email = 'test@example.com';
      mockQuery.mockRejectedValueOnce(new Error('Database error'));

      const result = await userService.userExists(email);

      expect(result).toBe(false);
    });
  });

  describe('getUserByEmail', () => {
    it('should return user for existing email', async () => {
      const email = 'test@example.com';
      const mockUser = {
        id: 'user-id',
        email: email,
        full_name: 'Test User',
        role: 'employee'
      };

      mockQuery.mockResolvedValueOnce({ rows: [mockUser] });

      const result = await userService.getUserByEmail(email);

      expect(result).toBeDefined();
      expect(result?.email).toBe(email);
      expect(mockQuery).toHaveBeenCalledWith(
        'SELECT * FROM users WHERE email = $1 AND is_active = true',
        [email]
      );
    });

    it('should return null for non-existing email', async () => {
      const email = 'nonexistent@example.com';
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const result = await userService.getUserByEmail(email);

      expect(result).toBeNull();
    });

    it('should return null on database error', async () => {
      const email = 'test@example.com';
      mockQuery.mockRejectedValueOnce(new Error('Database error'));

      const result = await userService.getUserByEmail(email);

      expect(result).toBeNull();
    });
  });
});
