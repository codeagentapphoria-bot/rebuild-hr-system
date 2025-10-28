/**
 * Login Controller
 * 
 * This controller handles user login authentication for the HR Management System.
 */

import { Request, Response } from 'express';
import { userService } from '../../services/auth/user.service';
import { jwtService } from '../../services/auth/jwt.service';
import { emailService } from '../../services/email/email.service';
import { query } from '../../config/database/connection';
import { LoginRequest, LoginResponse, AuthResponse } from '../../types/auth';
import jwt from 'jsonwebtoken';
import { config } from '../../config/environment';

export class LoginController {
  /**
   * Handle user login
   */
  async login(req: Request, res: Response): Promise<void> {
    try {
      const loginData: LoginRequest = req.body;

      // Validate required fields
      if (!loginData.email || !loginData.password) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Email and password are required'
          },
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Authenticate user
      const authResult = await userService.authenticateUser(loginData);

      if (!authResult.success) {
        res.status(401).json(authResult);
        return;
      }

      // Generate tokens
      const accessToken = jwtService.generateAccessToken({
        userId: authResult.data!.id,
        email: authResult.data!.email,
        role: authResult.data!.role,
        employee_id: authResult.data!.employee_id
      });

      const refreshToken = jwtService.generateRefreshToken(authResult.data!.id);

      // Prepare response
      const response: LoginResponse = {
        success: true,
        data: {
          user: authResult.data!,
          accessToken: accessToken,
          refreshToken,
          expiresIn: 24 * 60 * 60 // 24 hours in seconds
        },
        message: 'Login successful'
      };

      // Log successful login
      console.log(`User ${authResult.data!.email} logged in successfully`);

      res.status(200).json(response);

    } catch (error) {
      console.error('Login error:', error);
      
      res.status(500).json({
        success: false,
        message: 'Internal server error during login',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Handle user logout
   */
  async logout(req: Request, res: Response): Promise<void> {
    try {
      // Extract token from header
      const authHeader = req.headers.authorization;
      const token = jwtService.extractTokenFromHeader(authHeader);

      if (!token) {
        res.status(400).json({
          success: false,
          message: 'No token provided',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Verify token to get user info
      const tokenResult = jwtService.verifyAccessToken(token);

      if (!tokenResult.success) {
        res.status(401).json(tokenResult);
        return;
      }

      // TODO: Add token to blacklist (implement when we have Redis or database blacklist)
      
      // Log successful logout
      console.log(`User ${tokenResult.data!.email} logged out successfully`);

      res.status(200).json({
        success: true,
        message: 'Logout successful',
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Logout error:', error);
      
      res.status(500).json({
        success: false,
        message: 'Internal server error during logout',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Handle token refresh
   */
  async refreshToken(req: Request, res: Response): Promise<void> {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        res.status(400).json({
          success: false,
          message: 'Refresh token is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Verify refresh token
      const refreshResult = jwtService.verifyRefreshToken(refreshToken);

      if (!refreshResult.success) {
        res.status(401).json(refreshResult);
        return;
      }

      // Get user profile
      const userResult = await userService.getUserProfile(refreshResult.data!.userId);

      if (!userResult.success) {
        res.status(404).json(userResult);
        return;
      }

      // Generate new access token
      const newAccessToken = jwtService.generateAccessToken({
        userId: userResult.data!.id,
        email: userResult.data!.email,
        role: userResult.data!.role,
        employee_id: userResult.data!.employee_id
      });

      res.status(200).json({
        success: true,
        token: newAccessToken,
        expiresIn: 24 * 60 * 60, // 24 hours in seconds
        message: 'Token refreshed successfully',
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Token refresh error:', error);
      
      res.status(500).json({
        success: false,
        message: 'Internal server error during token refresh',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Get current user profile
   */
  async getProfile(req: Request, res: Response): Promise<void> {
    try {
      // User info should be attached by auth middleware
      const user = (req as any).user;

      if (!user) {
        res.status(401).json({
          success: false,
          message: 'User not authenticated',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Get full user profile
      const userResult = await userService.getUserProfile(user.userId);

      if (!userResult.success) {
        res.status(404).json(userResult);
        return;
      }

      res.status(200).json({
        success: true,
        data: userResult.data,
        message: 'Profile retrieved successfully',
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Get profile error:', error);
      
      res.status(500).json({
        success: false,
        message: 'Internal server error while retrieving profile',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Register new user (HR only)
   */
  async register(req: Request, res: Response): Promise<void> {
    try {
      const userData = req.body;
      const currentUser = (req as any).user;

      // Check if current user is HR
      if (currentUser.role !== 'hr') {
        res.status(403).json({
          success: false,
          message: 'Access denied. HR role required.',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Validate required fields
      const requiredFields = ['email', 'password', 'full_name', 'position', 'role', 'department_id'];
      const missingFields = requiredFields.filter(field => !userData[field]);
      
      if (missingFields.length > 0) {
        res.status(400).json({
          success: false,
          message: `Missing required fields: ${missingFields.join(', ')}`,
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Create user (this would call userService.createUser)
      // For now, return a placeholder response
      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Register error:', error);
      
      res.status(500).json({
        success: false,
        message: 'Internal server error during registration',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Request password reset
   */
  async requestPasswordReset(req: Request, res: Response): Promise<void> {
    try {
      const { email } = req.body;

      if (!email) {
        res.status(400).json({
          success: false,
          message: 'Email is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Look up user
      const user = await userService.getUserByEmail(email);
      if (!user) {
        // Respond generically to avoid user enumeration
        res.status(200).json({
          success: true,
          message: 'Password reset email sent (if user exists)',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Generate one-time reset token (JWT with short expiry)
      const resetTokenPayload = {
        userId: user.id,
        email: user.email,
        type: 'password_reset',
        iat: Math.floor(Date.now() / 1000)
      } as any;
      const resetToken = jwt.sign(
        resetTokenPayload,
        config.auth.jwt.secret,
        { expiresIn: '1h', algorithm: 'HS256' }
      );
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

      // Store only a hash of the token to fit column size and for security
      const crypto = await import('crypto');
      const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

      await query(
        'UPDATE users SET password_reset_token = $1, password_reset_expires = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3',
        [resetTokenHash, expiresAt, user.id]
      );

      // Compose reset URL (use client origin)
      const baseUrl = config.server.cors.origin || 'http://localhost:5173';
      const resetUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;

      // Send email
      await emailService.sendEmail({
        to: user.email,
        subject: 'Reset your password',
        html: `<p>Hello ${user.full_name || ''},</p><p>You requested to reset your password. Click the link below to set a new password. This link expires in 1 hour.</p><p><a href="${resetUrl}">Reset Password</a></p><p>If you did not request this, you can safely ignore this email.</p>`,
        text: `Hello ${user.full_name || ''},\n\nReset your password: ${resetUrl}\n\nThis link expires in 1 hour. If you did not request this, ignore this email.`
      });

      res.status(200).json({
        success: true,
        message: 'Password reset email sent (if user exists)',
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Password reset error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error during password reset',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Confirm password reset
   */
  async resetPassword(req: Request, res: Response): Promise<void> {
    try {
      const { token, password } = req.body as { token: string; password: string };

      if (!token || !password) {
        res.status(400).json({ success: false, message: 'Token and password are required', timestamp: new Date().toISOString() });
        return;
      }

      // Verify token
      let decoded: any;
      try {
        decoded = jwt.verify(token, config.auth.jwt.secret);
      } catch (e) {
        res.status(400).json({ success: false, message: 'Invalid or expired token', timestamp: new Date().toISOString() });
        return;
      }

      if (!decoded || decoded.type !== 'password_reset') {
        res.status(400).json({ success: false, message: 'Invalid token type', timestamp: new Date().toISOString() });
        return;
      }

      // Lookup user by hashed token
      const crypto = await import('crypto');
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const check = await query('SELECT id, password_reset_token, password_reset_expires FROM users WHERE password_reset_token = $1', [tokenHash]);
      if (check.rows.length === 0) {
        res.status(400).json({ success: false, message: 'Invalid token', timestamp: new Date().toISOString() });
        return;
      }
      const row = check.rows[0];
      if (row.password_reset_expires && new Date(row.password_reset_expires) < new Date()) {
        res.status(400).json({ success: false, message: 'Invalid or expired token', timestamp: new Date().toISOString() });
        return;
      }

      // Validate password
      const { passwordService } = await import('../../services/auth/password.service');
      const validation = passwordService.validatePasswordFormat(password);
      if (!validation.isValid) {
        res.status(400).json({ success: false, message: validation.errors[0]?.message || 'Invalid password', timestamp: new Date().toISOString() });
        return;
      }

      // Hash and update password, clear reset token
      const hashed = await passwordService.hashPassword(password);
      await query('UPDATE users SET password_hash = $1, password_reset_token = NULL, password_reset_expires = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [hashed, row.id]);

      res.status(200).json({ success: true, message: 'Password reset successfully', timestamp: new Date().toISOString() });
    } catch (error) {
      console.error('Confirm password reset error:', error);
      res.status(500).json({ success: false, message: 'Internal server error during password reset', timestamp: new Date().toISOString() });
    }
  }


  /**
   * Update current user profile
   */
  async updateProfile(req: Request, res: Response): Promise<void> {
    try {
      const user = (req as any).user;

      if (!user) {
        res.status(401).json({
          success: false,
          message: 'User not authenticated',
          timestamp: new Date().toISOString()
        });
        return;
      }

      const { full_name, email, position, gender } = req.body;

      // Basic validation for required fields
      if (!full_name || !full_name.trim()) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Full name is required'
          },
          message: 'Full name is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      if (!email || !email.trim()) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Email is required'
          },
          message: 'Email is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Email format validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid email format'
          },
          message: 'Invalid email format',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Convert empty strings to undefined to avoid database issues
      const updateData: any = {};
      if (full_name && full_name.trim()) updateData.full_name = full_name.trim();
      if (email && email.trim()) updateData.email = email.trim();
      if (position && position.trim()) updateData.position = position.trim();
      if (gender && gender.trim()) updateData.gender = gender.trim();

      // Update user profile
      const result = await userService.updateUserProfile(user.userId, updateData);

      if (!result.success) {
        res.status(400).json(result);
        return;
      }

      res.status(200).json({
        success: true,
        data: result.data,
        message: 'Profile updated successfully',
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error in updateProfile:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Change user password
   */
  async changePassword(req: Request, res: Response): Promise<void> {
    try {
      const user = (req as any).user;

      if (!user) {
        res.status(401).json({
          success: false,
          message: 'User not authenticated',
          timestamp: new Date().toISOString()
        });
        return;
      }

      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        res.status(400).json({
          success: false,
          message: 'Current password and new password are required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Change password
      const result = await userService.changePassword(user.userId, currentPassword, newPassword);

      if (!result.success) {
        res.status(400).json(result);
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Password changed successfully',
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error in changePassword:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }
}

// Export singleton instance
export const loginController = new LoginController();
