/**
 * Password Service
 * 
 * This service handles password hashing, validation, and strength checking
 * for the HR Management System authentication.
 */

import bcrypt from 'bcrypt';
import { config } from '../../config/environment';
import { PasswordStrengthResult, AuthValidationResult, AuthError } from '../../types/auth';

export class PasswordService {
  private readonly saltRounds: number;
  private readonly minLength: number;
  private readonly requireUppercase: boolean;
  private readonly requireLowercase: boolean;
  private readonly requireNumbers: boolean;
  private readonly requireSymbols: boolean;

  constructor() {
    this.saltRounds = config.auth.bcrypt.rounds;
    this.minLength = 8;
    this.requireUppercase = true;
    this.requireLowercase = true;
    this.requireNumbers = true;
    this.requireSymbols = false;
  }

  /**
   * Hash password using bcrypt
   */
  async hashPassword(password: string): Promise<string> {
    try {
      const salt = await bcrypt.genSalt(this.saltRounds);
      return await bcrypt.hash(password, salt);
    } catch (error) {
      throw new Error(`Failed to hash password: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Compare password with hash
   */
  async comparePassword(password: string, hash: string): Promise<boolean> {
    try {
      return await bcrypt.compare(password, hash);
    } catch (error) {
      throw new Error(`Failed to compare password: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Validate password strength
   */
  validatePasswordStrength(password: string): PasswordStrengthResult {
    const feedback: string[] = [];
    let score = 0;

    // Check minimum length
    if (password.length < this.minLength) {
      feedback.push(`Password must be at least ${this.minLength} characters long`);
    } else {
      score += 1;
    }

    // Check for uppercase letters
    if (this.requireUppercase && !/[A-Z]/.test(password)) {
      feedback.push('Password must contain at least one uppercase letter');
    } else if (/[A-Z]/.test(password)) {
      score += 1;
    }

    // Check for lowercase letters
    if (this.requireLowercase && !/[a-z]/.test(password)) {
      feedback.push('Password must contain at least one lowercase letter');
    } else if (/[a-z]/.test(password)) {
      score += 1;
    }

    // Check for numbers
    if (this.requireNumbers && !/\d/.test(password)) {
      feedback.push('Password must contain at least one number');
    } else if (/\d/.test(password)) {
      score += 1;
    }

    // Check for symbols
    if (this.requireSymbols && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      feedback.push('Password must contain at least one special character');
    } else if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      score += 1;
    }

    // Check for common passwords
    const commonPasswords = [
      'password', '123456', '123456789', 'qwerty', 'abc123', 'password123',
      'admin', 'letmein', 'welcome', 'monkey', '1234567890', 'password1'
    ];

    if (commonPasswords.includes(password.toLowerCase())) {
      feedback.push('Password is too common, please choose a more unique password');
      score = Math.max(0, score - 2);
    }

    // Check for repeated characters
    if (/(.)\1{2,}/.test(password)) {
      feedback.push('Password contains too many repeated characters');
      score = Math.max(0, score - 1);
    }

    // Check for sequential characters
    if (this.hasSequentialCharacters(password)) {
      feedback.push('Password contains sequential characters');
      score = Math.max(0, score - 1);
    }

    return {
      score: Math.max(0, Math.min(5, score)),
      feedback,
      isValid: score >= 3 && feedback.length === 0
    };
  }

  /**
   * Validate password format
   */
  validatePasswordFormat(password: string): AuthValidationResult {
    const errors: AuthError[] = [];

    if (!password || typeof password !== 'string') {
      errors.push({
        code: 'INVALID_PASSWORD',
        message: 'Password is required',
        field: 'password'
      });
      return { isValid: false, errors };
    }

    const strengthResult = this.validatePasswordStrength(password);
    
    if (!strengthResult.isValid) {
      strengthResult.feedback.forEach(message => {
        errors.push({
          code: 'WEAK_PASSWORD',
          message,
          field: 'password'
        });
      });
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Generate secure random password
   */
  generateSecurePassword(length: number = 12): string {
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lowercase = 'abcdefghijklmnopqrstuvwxyz';
    const numbers = '0123456789';
    const symbols = '!@#$%^&*()_+-=[]{}|;:,.<>?';
    
    let charset = uppercase + lowercase + numbers;
    
    if (this.requireSymbols) {
      charset += symbols;
    }

    let password = '';
    
    // Ensure at least one character from each required category
    if (this.requireUppercase) {
      password += uppercase[Math.floor(Math.random() * uppercase.length)];
    }
    if (this.requireLowercase) {
      password += lowercase[Math.floor(Math.random() * lowercase.length)];
    }
    if (this.requireNumbers) {
      password += numbers[Math.floor(Math.random() * numbers.length)];
    }
    if (this.requireSymbols) {
      password += symbols[Math.floor(Math.random() * symbols.length)];
    }

    // Fill the rest with random characters
    for (let i = password.length; i < length; i++) {
      password += charset[Math.floor(Math.random() * charset.length)];
    }

    // Shuffle the password
    return password.split('').sort(() => Math.random() - 0.5).join('');
  }

  /**
   * Check if password has sequential characters
   */
  private hasSequentialCharacters(password: string): boolean {
    const sequences = [
      'abcdefghijklmnopqrstuvwxyz',
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
      '0123456789',
      'qwertyuiop',
      'asdfghjkl',
      'zxcvbnm'
    ];

    for (const sequence of sequences) {
      for (let i = 0; i <= sequence.length - 3; i++) {
        const subseq = sequence.substring(i, i + 3);
        if (password.toLowerCase().includes(subseq.toLowerCase())) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Check if password is similar to user information
   */
  checkPasswordSimilarity(password: string, userInfo: {
    email?: string;
    firstName?: string;
    lastName?: string;
    employeeId?: string;
  }): boolean {
    const passwordLower = password.toLowerCase();
    
    if (userInfo.email) {
      const emailParts = userInfo.email.toLowerCase().split('@')[0].split('.');
      for (const part of emailParts) {
        if (part.length > 2 && passwordLower.includes(part)) {
          return true;
        }
      }
    }

    if (userInfo.firstName && userInfo.firstName.length > 2) {
      if (passwordLower.includes(userInfo.firstName.toLowerCase())) {
        return true;
      }
    }

    if (userInfo.lastName && userInfo.lastName.length > 2) {
      if (passwordLower.includes(userInfo.lastName.toLowerCase())) {
        return true;
      }
    }

    if (userInfo.employeeId && userInfo.employeeId.length > 2) {
      if (passwordLower.includes(userInfo.employeeId.toLowerCase())) {
        return true;
      }
    }

    return false;
  }

  /**
   * Get password strength description
   */
  getPasswordStrengthDescription(score: number): string {
    if (score === 0) return 'Very Weak';
    if (score === 1) return 'Weak';
    if (score === 2) return 'Fair';
    if (score === 3) return 'Good';
    if (score === 4) return 'Strong';
    if (score === 5) return 'Very Strong';
    return 'Unknown';
  }
}

// Export singleton instance
export const passwordService = new PasswordService();
