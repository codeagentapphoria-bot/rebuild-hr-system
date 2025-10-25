import { PasswordService } from '../../../src/services/auth/password.service';
import { PasswordStrengthResult, AuthValidationResult } from '../../../src/types/auth';

describe('PasswordService', () => {
  let passwordService: PasswordService;

  beforeEach(() => {
    passwordService = new PasswordService();
  });

  describe('hashPassword', () => {
    it('should hash a password successfully', async () => {
      const password = 'TestPassword123';
      const hashedPassword = await passwordService.hashPassword(password);
      
      expect(hashedPassword).toBeDefined();
      expect(hashedPassword).not.toBe(password);
      expect(hashedPassword.length).toBeGreaterThan(0);
    });

    it('should throw error for invalid input', async () => {
      await expect(passwordService.hashPassword('')).rejects.toThrow();
    });
  });

  describe('comparePassword', () => {
    it('should return true for matching password and hash', async () => {
      const password = 'TestPassword123';
      const hashedPassword = await passwordService.hashPassword(password);
      const isMatch = await passwordService.comparePassword(password, hashedPassword);
      
      expect(isMatch).toBe(true);
    });

    it('should return false for non-matching password and hash', async () => {
      const password = 'TestPassword123';
      const wrongPassword = 'WrongPassword123';
      const hashedPassword = await passwordService.hashPassword(password);
      const isMatch = await passwordService.comparePassword(wrongPassword, hashedPassword);
      
      expect(isMatch).toBe(false);
    });
  });

  describe('validatePasswordStrength', () => {
    it('should return high score for strong password', () => {
      const strongPassword = 'StrongPassword123!';
      const result = passwordService.validatePasswordStrength(strongPassword);
      
      expect(result.score).toBeGreaterThanOrEqual(4);
      expect(result.isValid).toBe(true);
      expect(result.feedback).toHaveLength(0);
    });

    it('should return low score for weak password', () => {
      const weakPassword = '123';
      const result = passwordService.validatePasswordStrength(weakPassword);
      
      expect(result.score).toBeLessThan(3);
      expect(result.isValid).toBe(false);
      expect(result.feedback.length).toBeGreaterThan(0);
    });

    it('should detect common passwords', () => {
      const commonPassword = 'password';
      const result = passwordService.validatePasswordStrength(commonPassword);
      
      expect(result.feedback).toContain('Password is too common, please choose a more unique password');
      expect(result.score).toBeLessThan(3);
    });

    it('should detect sequential characters', () => {
      const sequentialPassword = 'abc123';
      const result = passwordService.validatePasswordStrength(sequentialPassword);
      
      expect(result.feedback).toContain('Password contains sequential characters');
    });

    it('should detect repeated characters', () => {
      const repeatedPassword = 'aaa123';
      const result = passwordService.validatePasswordStrength(repeatedPassword);
      
      expect(result.feedback).toContain('Password contains too many repeated characters');
    });

    it('should require minimum length', () => {
      const shortPassword = 'Ab1';
      const result = passwordService.validatePasswordStrength(shortPassword);
      
      expect(result.feedback).toContain('Password must be at least 8 characters long');
    });

    it('should require uppercase letters', () => {
      const noUppercasePassword = 'lowercase123';
      const result = passwordService.validatePasswordStrength(noUppercasePassword);
      
      expect(result.feedback).toContain('Password must contain at least one uppercase letter');
    });

    it('should require lowercase letters', () => {
      const noLowercasePassword = 'UPPERCASE123';
      const result = passwordService.validatePasswordStrength(noLowercasePassword);
      
      expect(result.feedback).toContain('Password must contain at least one lowercase letter');
    });

    it('should require numbers', () => {
      const noNumbersPassword = 'NoNumbers';
      const result = passwordService.validatePasswordStrength(noNumbersPassword);
      
      expect(result.feedback).toContain('Password must contain at least one number');
    });
  });

  describe('validatePasswordFormat', () => {
    it('should return valid for strong password', () => {
      const strongPassword = 'StrongPassword123';
      const result = passwordService.validatePasswordFormat(strongPassword);
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should return invalid for empty password', () => {
      const result = passwordService.validatePasswordFormat('');
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].code).toBe('INVALID_PASSWORD');
    });

    it('should return invalid for null password', () => {
      const result = passwordService.validatePasswordFormat(null as any);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].code).toBe('INVALID_PASSWORD');
    });

    it('should return invalid for weak password', () => {
      const weakPassword = '123';
      const result = passwordService.validatePasswordFormat(weakPassword);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0].code).toBe('WEAK_PASSWORD');
    });
  });

  describe('generateSecurePassword', () => {
    it('should generate password with default length', () => {
      const password = passwordService.generateSecurePassword();
      
      expect(password).toBeDefined();
      expect(password.length).toBe(12);
    });

    it('should generate password with custom length', () => {
      const customLength = 16;
      const password = passwordService.generateSecurePassword(customLength);
      
      expect(password).toBeDefined();
      expect(password.length).toBe(customLength);
    });

    it('should generate password with required characters', () => {
      const password = passwordService.generateSecurePassword(20);
      
      // Check for uppercase
      expect(/[A-Z]/.test(password)).toBe(true);
      // Check for lowercase
      expect(/[a-z]/.test(password)).toBe(true);
      // Check for numbers
      expect(/\d/.test(password)).toBe(true);
    });
  });

  describe('checkPasswordSimilarity', () => {
    it('should detect similarity with email', () => {
      const password = 'john123';
      const userInfo = { email: 'john.doe@example.com' };
      
      const isSimilar = passwordService.checkPasswordSimilarity(password, userInfo);
      expect(isSimilar).toBe(true);
    });

    it('should detect similarity with first name', () => {
      const password = 'john123';
      const userInfo = { firstName: 'John' };
      
      const isSimilar = passwordService.checkPasswordSimilarity(password, userInfo);
      expect(isSimilar).toBe(true);
    });

    it('should detect similarity with last name', () => {
      const password = 'doe123';
      const userInfo = { lastName: 'Doe' };
      
      const isSimilar = passwordService.checkPasswordSimilarity(password, userInfo);
      expect(isSimilar).toBe(true);
    });

    it('should detect similarity with employee ID', () => {
      const password = 'emp123';
      const userInfo = { employeeId: 'EMP-2025-0000001' };
      
      const isSimilar = passwordService.checkPasswordSimilarity(password, userInfo);
      expect(isSimilar).toBe(true);
    });

    it('should return false for non-similar password', () => {
      const password = 'SecurePassword123';
      const userInfo = { 
        email: 'john.doe@example.com',
        firstName: 'John',
        lastName: 'Doe',
        employeeId: 'EMP-2025-0000001'
      };
      
      const isSimilar = passwordService.checkPasswordSimilarity(password, userInfo);
      expect(isSimilar).toBe(false);
    });
  });

  describe('getPasswordStrengthDescription', () => {
    it('should return correct descriptions for different scores', () => {
      expect(passwordService.getPasswordStrengthDescription(0)).toBe('Very Weak');
      expect(passwordService.getPasswordStrengthDescription(1)).toBe('Weak');
      expect(passwordService.getPasswordStrengthDescription(2)).toBe('Fair');
      expect(passwordService.getPasswordStrengthDescription(3)).toBe('Good');
      expect(passwordService.getPasswordStrengthDescription(4)).toBe('Strong');
      expect(passwordService.getPasswordStrengthDescription(5)).toBe('Very Strong');
      expect(passwordService.getPasswordStrengthDescription(6)).toBe('Unknown');
    });
  });
});
