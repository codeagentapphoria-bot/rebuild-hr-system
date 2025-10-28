/**
 * User Service
 * 
 * This service handles user authentication, registration, and profile management
 * for the HR Management System.
 */

import { query } from '../../config/database/connection';
import { passwordService } from './password.service';
import { 
  User, 
  UserProfile, 
  LoginRequest, 
  RegisterRequest, 
  AuthResponse, 
  AuthError 
} from '../../types/auth';

export class UserService {
  /**
   * Authenticate user with email and password
   */
  async authenticateUser(loginData: LoginRequest): Promise<AuthResponse<UserProfile>> {
    try {
      // Find user by email
      const userResult = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.email = $1 AND u.is_active = true`,
        [loginData.email]
      );

      if (userResult.rows.length === 0) {
        return {
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'This email address is not registered in our system'
          },
          message: 'Authentication failed',
          timestamp: new Date().toISOString()
        };
      }

      const user = userResult.rows[0];

      // Verify password
      const isPasswordValid = await passwordService.comparePassword(
        loginData.password,
        user.password_hash
      );

      if (!isPasswordValid) {
        return {
          success: false,
          error: {
            code: 'INVALID_PASSWORD',
            message: 'Incorrect password'
          },
          message: 'Authentication failed',
          timestamp: new Date().toISOString()
        };
      }

      // Build user profile
      const userProfile: UserProfile = {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        position: user.position,
        role: user.role,
        department_id: user.department_id,
        employee_id: user.employee_id,
        monthly_salary: user.monthly_salary,
        is_active: user.is_active,
        email_verified: user.email_verified,
        department: user.department_name ? {
          id: user.department_id,
          name: user.department_name,
          description: user.department_description
        } : undefined,
        created_at: user.created_at,
        updated_at: user.updated_at
      };

      return {
        success: true,
        data: userProfile,
        message: 'Authentication successful',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        error: {
          code: 'AUTHENTICATION_ERROR',
          message: 'Authentication service error'
        },
        message: 'Authentication failed',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Register new user
   */
  async registerUser(registerData: RegisterRequest): Promise<AuthResponse<UserProfile>> {
    try {
      // Validate password strength
      const passwordValidation = passwordService.validatePasswordFormat(registerData.password);
      if (!passwordValidation.isValid) {
        return {
          success: false,
          error: passwordValidation.errors[0],
          message: 'Password validation failed',
          timestamp: new Date().toISOString()
        };
      }

      // Check if user already exists
      const existingUserResult = await query(
        'SELECT id FROM users WHERE email = $1',
        [registerData.email]
      );

      if (existingUserResult.rows.length > 0) {
        return {
          success: false,
          error: {
            code: 'USER_EXISTS',
            message: 'User with this email already exists'
          },
          message: 'Registration failed',
          timestamp: new Date().toISOString()
        };
      }

      // Hash password
      const hashedPassword = await passwordService.hashPassword(registerData.password);

      // Insert new user
      const insertResult = await query(
        `INSERT INTO users (
          email, password_hash, full_name, position, gender, role, department_id, employee_id, monthly_salary,
          is_active, email_verified, password_reset_token, password_reset_expires, setup_token, setup_token_expires
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        RETURNING *`,
        [
          registerData.email,
          hashedPassword,
          registerData.full_name,
          registerData.position,
          registerData.gender,
          registerData.role,
          registerData.department_id,
          registerData.employee_id,
          registerData.monthly_salary,
          registerData.is_active ?? true, // Default to active
          registerData.email_verified ?? false, // Default to not verified
          registerData.password_reset_token || null,
          registerData.password_reset_expires || null,
          registerData.setup_token || null,
          registerData.setup_token_expires || null
        ]
      );

      const newUser = insertResult.rows[0];

      // Get user profile with related data
      const userProfileResult = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.id = $1`,
        [newUser.id]
      );

      const user = userProfileResult.rows[0];

      const userProfile: UserProfile = {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        position: user.position,
        role: user.role,
        department_id: user.department_id,
        employee_id: user.employee_id,
        monthly_salary: user.monthly_salary,
        is_active: user.is_active,
        email_verified: user.email_verified,
        department: user.department_name ? {
          id: user.department_id,
          name: user.department_name,
          description: user.department_description
        } : undefined,
        created_at: user.created_at,
        updated_at: user.updated_at
      };

      return {
        success: true,
        data: userProfile,
        message: 'User registered successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        error: {
          code: 'REGISTRATION_ERROR',
          message: 'Registration service error'
        },
        message: 'Registration failed',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get user profile by ID
   */
  async getUserProfile(userId: string): Promise<AuthResponse<UserProfile>> {
    try {
      const userResult = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.id = $1 AND u.is_active = true`,
        [userId]
      );

      if (userResult.rows.length === 0) {
        return {
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User not found'
          },
          message: 'User profile not found',
          timestamp: new Date().toISOString()
        };
      }

      const user = userResult.rows[0];

      const userProfile: UserProfile = {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        position: user.position,
        gender: user.gender,
        role: user.role,
        department_id: user.department_id,
        employee_id: user.employee_id,
        monthly_salary: user.monthly_salary,
        is_active: user.is_active,
        email_verified: user.email_verified,
        department: user.department_name ? {
          id: user.department_id,
          name: user.department_name,
          description: user.department_description
        } : undefined,
        created_at: user.created_at,
        updated_at: user.updated_at
      };

      return {
        success: true,
        data: userProfile,
        message: 'User profile retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        error: {
          code: 'PROFILE_ERROR',
          message: 'Profile service error'
        },
        message: 'Failed to retrieve user profile',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update user password
   */
  async updateUserPassword(
    userId: string, 
    currentPassword: string, 
    newPassword: string
  ): Promise<AuthResponse<null>> {
    try {
      // Get current user
      const userResult = await query(
        'SELECT password_hash FROM users WHERE id = $1 AND is_active = true',
        [userId]
      );

      if (userResult.rows.length === 0) {
        return {
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User not found'
          },
          message: 'User not found',
          timestamp: new Date().toISOString()
        };
      }

      // Verify current password
      const isCurrentPasswordValid = await passwordService.comparePassword(
        currentPassword,
        userResult.rows[0].password_hash
      );

      if (!isCurrentPasswordValid) {
        return {
          success: false,
          error: {
            code: 'INVALID_CURRENT_PASSWORD',
            message: 'Current password is incorrect'
          },
          message: 'Password update failed',
          timestamp: new Date().toISOString()
        };
      }

      // Validate new password
      const passwordValidation = passwordService.validatePasswordFormat(newPassword);
      if (!passwordValidation.isValid) {
        return {
          success: false,
          error: passwordValidation.errors[0],
          message: 'Password validation failed',
          timestamp: new Date().toISOString()
        };
      }

      // Hash new password
      const hashedPassword = await passwordService.hashPassword(newPassword);

      // Update password
      await query(
        'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [hashedPassword, userId]
      );

      return {
        success: true,
        message: 'Password updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        error: {
          code: 'PASSWORD_UPDATE_ERROR',
          message: 'Password update service error'
        },
        message: 'Password update failed',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Check if user exists by email
   */
  async userExists(email: string): Promise<boolean> {
    try {
      const result = await query(
        'SELECT id FROM users WHERE email = $1',
        [email]
      );
      return result.rows.length > 0;
    } catch {
      return false;
    }
  }

  /**
   * Get user by email
   */
  async getUserByEmail(email: string): Promise<User | null> {
    try {
      const result = await query(
        'SELECT * FROM users WHERE email = $1 AND is_active = true',
        [email]
      );
      return result.rows.length > 0 ? result.rows[0] : null;
    } catch {
      return null;
    }
  }

  /**
   * Update user profile
   */
  async updateUserProfile(userId: string, updateData: {
    full_name?: string;
    email?: string;
    position?: string;
    gender?: string;
  }): Promise<AuthResponse<UserProfile>> {
    try {
      // Update user profile
      const result = await query(
        `UPDATE users 
         SET full_name = COALESCE($1, full_name),
             email = COALESCE($2, email),
             position = COALESCE($3, position),
             gender = COALESCE($4, gender),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $5
         RETURNING *`,
        [updateData.full_name, updateData.email, updateData.position, updateData.gender, userId]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User not found'
          },
          message: 'User not found',
          timestamp: new Date().toISOString()
        };
      }

      // Get updated user profile with department information
      const profileResult = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.id = $1`,
        [userId]
      );

      const user = profileResult.rows[0];
      
      const userProfile: UserProfile = {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        position: user.position,
        role: user.role,
        department_id: user.department_id,
        department: user.department_name ? {
          id: user.department_id,
          name: user.department_name,
          description: user.department_description
        } : undefined,
        employee_id: user.employee_id,
        monthly_salary: user.monthly_salary,
        is_active: user.is_active,
        email_verified: user.email_verified,
        gender: user.gender,
        created_at: user.created_at,
        updated_at: user.updated_at
      };

      return {
        success: true,
        data: userProfile,
        message: 'Profile updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error updating user profile:', error);
      return {
        success: false,
        error: {
          code: 'UPDATE_FAILED',
          message: 'Failed to update profile'
        },
        message: 'Profile update failed',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Change user password
   */
  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<AuthResponse<null>> {
    try {
      // Get current user
      const userResult = await query(
        'SELECT password_hash FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        return {
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User not found'
          },
          message: 'User not found',
          timestamp: new Date().toISOString()
        };
      }

      const user = userResult.rows[0];

      // Verify current password
      const isCurrentPasswordValid = await passwordService.comparePassword(
        currentPassword,
        user.password_hash
      );

      if (!isCurrentPasswordValid) {
        return {
          success: false,
          error: {
            code: 'INVALID_PASSWORD',
            message: 'Current password is incorrect'
          },
          message: 'Current password is incorrect',
          timestamp: new Date().toISOString()
        };
      }

      // Hash new password
      const hashedNewPassword = await passwordService.hashPassword(newPassword);

      // Update password
      await query(
        'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [hashedNewPassword, userId]
      );

      return {
        success: true,
        data: null,
        message: 'Password changed successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error changing password:', error);
      return {
        success: false,
        error: {
          code: 'PASSWORD_CHANGE_FAILED',
          message: 'Failed to change password'
        },
        message: 'Password change failed',
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Export singleton instance
export const userService = new UserService();