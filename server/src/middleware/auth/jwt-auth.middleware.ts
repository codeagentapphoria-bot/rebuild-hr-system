/**
 * JWT Authentication Middleware
 * 
 * This middleware handles JWT token validation and user authentication
 * for protected routes in the HR Management System.
 */

import { Request, Response, NextFunction } from 'express';
import { jwtService } from '../../services/auth/jwt.service';
import { userService } from '../../services/auth/user.service';
import { AuthMiddlewareRequest } from '../../types/auth';

export class JWTAuthMiddleware {
  /**
   * Middleware to authenticate JWT tokens
   */
  authenticate = async (req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Extract token from Authorization header
      const authHeader = req.headers.authorization as string;
      const token = jwtService.extractTokenFromHeader(authHeader);

      if (!token) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Access token is required'
          },
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Verify token
      console.log('Verifying token:', token.substring(0, 20) + '...');
      const tokenResult = jwtService.verifyAccessToken(token);

      if (!tokenResult.success) {
        console.log('Token verification failed:', tokenResult.error);
        res.status(401).json({
          success: false,
          error: {
            code: tokenResult.error?.code || 'UNAUTHORIZED',
            message: tokenResult.error?.message || 'Invalid token'
          },
          timestamp: new Date().toISOString()
        });
        return;
      }

      console.log('Token verified successfully for user:', tokenResult.data?.userId);

      // Get user profile
      console.log('Looking up user profile for userId:', tokenResult.data!.userId);
      const userResult = await userService.getUserProfile(tokenResult.data!.userId);

      if (!userResult.success) {
        console.log('User profile lookup failed:', userResult.error);
        res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'User not found'
          },
          timestamp: new Date().toISOString()
        });
        return;
      }

      console.log('User profile found:', userResult.data?.email);

      // Attach user info to request
      req.user = tokenResult.data!;
      req.userProfile = userResult.data!;

      next();

    } catch (error) {
      console.error('JWT Authentication error:', error);
      
      res.status(500).json({
        success: false,
        message: 'Authentication service error',
        timestamp: new Date().toISOString()
      });
    }
  };

  /**
   * Middleware to check if user has required role
   */
  authorize = (allowedRoles: string[]) => {
    return async (req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        // Check if user is authenticated
        if (!req.user || !req.userProfile) {
          res.status(401).json({
            success: false,
            error: {
              code: 'UNAUTHORIZED',
              message: 'Authentication required'
            },
            timestamp: new Date().toISOString()
          });
          return;
        }

        // Check if user has required role
        if (!allowedRoles.includes(req.userProfile.role)) {
          res.status(403).json({
            success: false,
            error: {
              code: 'FORBIDDEN',
              message: 'Insufficient permissions'
            },
            timestamp: new Date().toISOString()
          });
          return;
        }

        next();
      } catch (error) {
        console.error('Authorization error:', error);
        
        res.status(500).json({
          success: false,
          message: 'Authorization service error',
          timestamp: new Date().toISOString()
        });
      }
    };
  };

  /**
   * Middleware to authenticate JWT tokens (optional)
   * Doesn't fail if no token is provided
   */
  authenticateOptional = async (req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Extract token from Authorization header
      const authHeader = req.headers.authorization as string;
      const token = jwtService.extractTokenFromHeader(authHeader);

      if (!token) {
        // No token provided, continue without authentication
        next();
        return;
      }

      // Verify token
      const tokenResult = jwtService.verifyAccessToken(token);

      if (!tokenResult.success) {
        // Invalid token, continue without authentication
        next();
        return;
      }

      // Get user profile
      const userResult = await userService.getUserProfile(tokenResult.data!.userId);

      if (userResult.success) {
        // Attach user info to request
        req.user = tokenResult.data!;
        req.userProfile = userResult.data!;
      }

      next();

    } catch (error) {
      console.error('JWT Optional Authentication error:', error);
      
      // Continue without authentication on error
      next();
    }
  };

  /**
   * Middleware to check if user has specific role
   */
  requireRole = (roles: string | string[]) => {
    return async (req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        // First authenticate the user
        await this.authenticate(req, res, () => {});
        
        // Check if authentication failed (response already sent)
        if (res.headersSent) {
          return;
        }
        
        if (!req.user) {
          res.status(401).json({
            success: false,
            error: {
              code: 'UNAUTHORIZED',
              message: 'Authentication required'
            },
            timestamp: new Date().toISOString()
          });
          return;
        }

        const userRole = req.user.role;
        const allowedRoles = Array.isArray(roles) ? roles : [roles];

        if (!allowedRoles.includes(userRole)) {
          res.status(403).json({
            success: false,
            error: {
              code: 'FORBIDDEN',
              message: 'Insufficient permissions'
            },
            timestamp: new Date().toISOString()
          });
          return;
        }

        next();

      } catch (error) {
        console.error('Role check error:', error);
        
        if (!res.headersSent) {
          res.status(500).json({
            success: false,
            message: 'Authorization service error',
            timestamp: new Date().toISOString()
          });
        }
      }
    };
  };

  /**
   * Middleware to check if user is HR admin
   */
  requireHR = (req: AuthMiddlewareRequest, res: Response, next: NextFunction): void => {
    this.requireRole('hr')(req, res, next);
  };

  /**
   * Middleware to check if user is Department Head or HR
   */
  requireManager = (req: AuthMiddlewareRequest, res: Response, next: NextFunction): void => {
    this.requireRole(['hr', 'department_head'])(req, res, next);
  };

  /**
   * Middleware to check if user is active
   */
  requireActiveUser = (req: AuthMiddlewareRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.userProfile) {
        res.status(401).json({
          success: false,
          message: 'User profile not found',
          timestamp: new Date().toISOString()
        });
        return;
      }

      if (!req.userProfile.is_active) {
        res.status(403).json({
          success: false,
          message: 'User account is inactive',
          timestamp: new Date().toISOString()
        });
        return;
      }

      next();

    } catch (error) {
      console.error('Active user check error:', error);
      
      res.status(500).json({
        success: false,
        message: 'User status check error',
        timestamp: new Date().toISOString()
      });
    }
  };

  /**
   * Middleware to check if user can access specific resource
   */
  requireResourceAccess = (resourceType: string) => {
    return (req: AuthMiddlewareRequest, res: Response, next: NextFunction): void => {
      try {
        if (!req.userProfile) {
          res.status(401).json({
            success: false,
            message: 'User profile not found',
            timestamp: new Date().toISOString()
          });
          return;
        }

        const userRole = req.userProfile.role;
        const userId = req.userProfile.id;

        // HR can access everything
        if (userRole === 'hr') {
          next();
          return;
        }

        // Department heads can access their department's resources
        if (userRole === 'department_head') {
          const resourceUserId = req.params.userId || (req.body as any)?.userId;
          
          if (resourceUserId && resourceUserId !== userId) {
            // Check if the resource belongs to their department
            // This would require additional database queries
            // For now, allow department heads to access their own resources
            if (resourceUserId === userId) {
              next();
              return;
            }
          } else {
            next();
            return;
          }
        }

        // Employees can only access their own resources
        if (userRole === 'employee') {
          const resourceUserId = req.params.userId || (req.body as any)?.userId;
          
          if (resourceUserId && resourceUserId !== userId) {
            res.status(403).json({
              success: false,
              message: 'Access denied to this resource',
              timestamp: new Date().toISOString()
            });
            return;
          }
        }

        next();

      } catch (error) {
        console.error('Resource access check error:', error);
        
        res.status(500).json({
          success: false,
          message: 'Resource access check error',
          timestamp: new Date().toISOString()
        });
      }
    };
  };
}

// Export singleton instance
export const jwtAuthMiddleware = new JWTAuthMiddleware();
