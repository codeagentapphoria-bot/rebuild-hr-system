/**
 * Login Controller
 * 
 * This controller handles user login authentication for the HR Management System.
 */

import { Request, Response } from 'express';
import { userService } from '../../services/auth/user.service';
import { jwtService } from '../../services/auth/jwt.service';
import { LoginRequest, LoginResponse, AuthResponse } from '../../types/auth';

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

      // TODO: Implement password reset logic
      // For now, return a placeholder response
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

      // Update user profile
      const result = await userService.updateUserProfile(user.userId, {
        full_name,
        email,
        position,
        gender
      });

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
