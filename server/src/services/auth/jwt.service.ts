/**
 * JWT Authentication Service
 * 
 * This service handles JWT token generation, validation, and management
 * for the HR Management System authentication.
 */

import jwt from 'jsonwebtoken';
import { config } from '../../config/environment';
import { JWTPayload, AuthResponse, AuthError } from '../../types/auth';

export class JWTService {
  private readonly secret: string;
  private readonly expiresIn: string;
  private readonly refreshExpiresIn: string;

  constructor() {
    this.secret = config.auth.jwt.secret;
    this.expiresIn = config.auth.jwt.expiresIn;
    this.refreshExpiresIn = '7d'; // Refresh tokens last 7 days
  }

  /**
   * Generate access token for user
   */
  generateAccessToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): string {
    try {
      const tokenPayload = {
        ...payload,
        iat: Math.floor(Date.now() / 1000)
      };

      return jwt.sign(tokenPayload, this.secret, {
        expiresIn: this.expiresIn,
        algorithm: 'HS256'
      } as jwt.SignOptions);
    } catch (error) {
      throw new Error(`Failed to generate access token: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate refresh token for user
   */
  generateRefreshToken(userId: string): string {
    try {
      const payload = {
        userId,
        type: 'refresh',
        iat: Math.floor(Date.now() / 1000)
      };

      return jwt.sign(payload, this.secret, {
        expiresIn: this.refreshExpiresIn,
        algorithm: 'HS256'
      } as jwt.SignOptions);
    } catch (error) {
      throw new Error(`Failed to generate refresh token: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate setup token for new user account setup
   */
  generateSetupToken(userId: string, email: string): { token: string; expiresAt: Date } {
    try {
      const payload = {
        userId,
        email,
        type: 'setup',
        iat: Math.floor(Date.now() / 1000)
      };

      // Setup tokens expire in 7 days
      const token = jwt.sign(payload, this.secret, {
        expiresIn: '7d',
        algorithm: 'HS256'
      } as jwt.SignOptions);
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now

      return { token, expiresAt };
    } catch (error) {
      throw new Error(`Failed to generate setup token: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Verify and decode access token
   */
  verifyAccessToken(token: string): AuthResponse<JWTPayload> {
    try {
      console.log('JWT Service - Verifying token:', token.substring(0, 20) + '...');
      console.log('JWT Service - Token length:', token.length);
      console.log('JWT Service - Secret length:', this.secret.length);
      
      const decoded = jwt.verify(token, this.secret, {
        algorithms: ['HS256']
      }) as JWTPayload;

      // Check if token is expired
      if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) {
        return {
          success: false,
          error: {
            code: 'TOKEN_EXPIRED',
            message: 'Access token has expired'
          },
          message: 'Token expired',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: decoded,
        message: 'Token verified successfully',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.log('JWT Service - Token verification error:', error);
      console.log('JWT Service - Error type:', error instanceof Error ? error.constructor.name : typeof error);
      
      let errorMessage = 'Invalid token';
      let errorCode = 'INVALID_TOKEN';

      if (error instanceof jwt.TokenExpiredError) {
        errorMessage = 'Token has expired';
        errorCode = 'TOKEN_EXPIRED';
      } else if (error instanceof jwt.JsonWebTokenError) {
        errorMessage = 'Invalid token format';
        errorCode = 'INVALID_TOKEN_FORMAT';
      } else if (error instanceof jwt.NotBeforeError) {
        errorMessage = 'Token not active yet';
        errorCode = 'TOKEN_NOT_ACTIVE';
      }

      return {
        success: false,
        error: {
          code: errorCode,
          message: errorMessage
        },
        message: errorMessage,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Verify and decode refresh token
   */
  verifyRefreshToken(token: string): AuthResponse<{ userId: string }> {
    try {
      const decoded = jwt.verify(token, this.secret, {
        algorithms: ['HS256']
      }) as any;

      // Check if it's a refresh token
      if (decoded.type !== 'refresh') {
        return {
          success: false,
          error: {
            code: 'INVALID_TOKEN_TYPE',
            message: 'Token is not a refresh token'
          },
          message: 'Invalid token type',
          timestamp: new Date().toISOString()
        };
      }

      // Check if token is expired
      if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) {
        return {
          success: false,
          error: {
            code: 'TOKEN_EXPIRED',
            message: 'Refresh token has expired'
          },
          message: 'Refresh token expired',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: { userId: decoded.userId },
        message: 'Refresh token verified successfully',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      let errorMessage = 'Invalid refresh token';
      let errorCode = 'INVALID_REFRESH_TOKEN';

      if (error instanceof jwt.TokenExpiredError) {
        errorMessage = 'Refresh token has expired';
        errorCode = 'REFRESH_TOKEN_EXPIRED';
      } else if (error instanceof jwt.JsonWebTokenError) {
        errorMessage = 'Invalid refresh token format';
        errorCode = 'INVALID_REFRESH_TOKEN_FORMAT';
      }

      return {
        success: false,
        error: {
          code: errorCode,
          message: errorMessage
        },
        message: errorMessage,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Extract token from Authorization header
   */
  extractTokenFromHeader(authHeader: string | undefined): string | null {
    if (!authHeader) {
      return null;
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return null;
    }

    return parts[1];
  }

  /**
   * Get token expiration time in seconds
   */
  private parseExpirationTime(expiresIn: string): number {
    const unit = expiresIn.slice(-1);
    const value = parseInt(expiresIn.slice(0, -1));

    switch (unit) {
      case 's': return value;
      case 'm': return value * 60;
      case 'h': return value * 60 * 60;
      case 'd': return value * 60 * 60 * 24;
      default: return 3600; // Default 1 hour
    }
  }

  /**
   * Check if token is expired
   */
  isTokenExpired(token: string): boolean {
    try {
      const decoded = jwt.decode(token) as JWTPayload;
      if (!decoded || !decoded.exp) {
        return true;
      }
      return decoded.exp < Math.floor(Date.now() / 1000);
    } catch {
      return true;
    }
  }

  /**
   * Get token expiration date
   */
  getTokenExpiration(token: string): Date | null {
    try {
      const decoded = jwt.decode(token) as JWTPayload;
      if (!decoded || !decoded.exp) {
        return null;
      }
      return new Date(decoded.exp * 1000);
    } catch {
      return null;
    }
  }

  /**
   * Decode token without verification (for debugging)
   */
  decodeToken(token: string): JWTPayload | null {
    try {
      return jwt.decode(token) as JWTPayload;
    } catch {
      return null;
    }
  }
}

// Export singleton instance
export const jwtService = new JWTService();
