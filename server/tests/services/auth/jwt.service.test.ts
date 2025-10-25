import { JWTService } from '../../../src/services/auth/jwt.service';
import { JWTPayload } from '../../../src/types/auth';

// Mock the config module
jest.mock('@/config/environment', () => ({
  config: {
    auth: {
      jwt: {
        secret: 'test-secret-key',
        expiresIn: '1h'
      }
    }
  }
}));

describe('JWTService', () => {
  let jwtService: JWTService;

  beforeEach(() => {
    jwtService = new JWTService();
  });

  describe('generateAccessToken', () => {
    it('should generate a valid access token', () => {
      const payload = {
        userId: 'test-user-id',
        email: 'test@example.com',
        role: 'employee' as const
      };

      const token = jwtService.generateAccessToken(payload);
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.length).toBeGreaterThan(0);
    });

    it('should include all required fields in token payload', () => {
      const payload = {
        userId: 'test-user-id',
        email: 'test@example.com',
        role: 'employee' as const
      };

      const token = jwtService.generateAccessToken(payload);
      const decoded = jwtService.decodeToken(token);
      
      expect(decoded).toBeDefined();
      expect(decoded?.userId).toBe(payload.userId);
      expect(decoded?.email).toBe(payload.email);
      expect(decoded?.role).toBe(payload.role);
      expect(decoded?.iat).toBeDefined();
      expect(decoded?.exp).toBeDefined();
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate a valid refresh token', () => {
      const userId = 'test-user-id';
      const token = jwtService.generateRefreshToken(userId);
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.length).toBeGreaterThan(0);
    });

    it('should include userId in refresh token', () => {
      const userId = 'test-user-id';
      const token = jwtService.generateRefreshToken(userId);
      const decoded = jwtService.decodeToken(token);
      
      expect(decoded).toBeDefined();
      expect(decoded?.userId).toBe(userId);
      expect((decoded as any)?.type).toBe('refresh');
    });
  });

  describe('verifyAccessToken', () => {
    it('should verify a valid access token', () => {
      const payload = {
        userId: 'test-user-id',
        email: 'test@example.com',
        role: 'employee' as const
      };

      const token = jwtService.generateAccessToken(payload);
      const result = jwtService.verifyAccessToken(token);
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.userId).toBe(payload.userId);
      expect(result.data?.email).toBe(payload.email);
      expect(result.data?.role).toBe(payload.role);
    });

    it('should reject invalid token', () => {
      const invalidToken = 'invalid-token';
      const result = jwtService.verifyAccessToken(invalidToken);
      
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('INVALID_TOKEN_FORMAT');
    });

    it('should reject expired token', () => {
      // Create a token with past expiration
      const payload = {
        userId: 'test-user-id',
        email: 'test@example.com',
        role: 'employee' as const
      };

      // Mock expired token by manipulating the exp field
      const token = jwtService.generateAccessToken(payload);
      const decoded = jwtService.decodeToken(token);
      
      if (decoded) {
        decoded.exp = Math.floor(Date.now() / 1000) - 3600; // 1 hour ago
        const expiredToken = require('jsonwebtoken').sign(decoded, 'test-secret-key');
        const result = jwtService.verifyAccessToken(expiredToken);
        
        expect(result.success).toBe(false);
        expect(result.error?.code).toBe('TOKEN_EXPIRED');
      }
    });
  });

  describe('verifyRefreshToken', () => {
    it('should verify a valid refresh token', () => {
      const userId = 'test-user-id';
      const token = jwtService.generateRefreshToken(userId);
      const result = jwtService.verifyRefreshToken(token);
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.userId).toBe(userId);
    });

    it('should reject access token when expecting refresh token', () => {
      const payload = {
        userId: 'test-user-id',
        email: 'test@example.com',
        role: 'employee' as const
      };

      const accessToken = jwtService.generateAccessToken(payload);
      const result = jwtService.verifyRefreshToken(accessToken);
      
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('INVALID_TOKEN_TYPE');
    });

    it('should reject invalid refresh token', () => {
      const invalidToken = 'invalid-refresh-token';
      const result = jwtService.verifyRefreshToken(invalidToken);
      
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('INVALID_REFRESH_TOKEN_FORMAT');
    });
  });

  describe('extractTokenFromHeader', () => {
    it('should extract token from valid Authorization header', () => {
      const token = 'valid-jwt-token';
      const authHeader = `Bearer ${token}`;
      
      const extractedToken = jwtService.extractTokenFromHeader(authHeader);
      
      expect(extractedToken).toBe(token);
    });

    it('should return null for invalid Authorization header format', () => {
      const authHeader = 'InvalidFormat token';
      
      const extractedToken = jwtService.extractTokenFromHeader(authHeader);
      
      expect(extractedToken).toBeNull();
    });

    it('should return null for missing Authorization header', () => {
      const extractedToken = jwtService.extractTokenFromHeader(undefined);
      
      expect(extractedToken).toBeNull();
    });

    it('should return null for empty Authorization header', () => {
      const extractedToken = jwtService.extractTokenFromHeader('');
      
      expect(extractedToken).toBeNull();
    });
  });

  describe('isTokenExpired', () => {
    it('should return false for valid token', () => {
      const payload = {
        userId: 'test-user-id',
        email: 'test@example.com',
        role: 'employee' as const
      };

      const token = jwtService.generateAccessToken(payload);
      const isExpired = jwtService.isTokenExpired(token);
      
      expect(isExpired).toBe(false);
    });

    it('should return true for invalid token', () => {
      const invalidToken = 'invalid-token';
      const isExpired = jwtService.isTokenExpired(invalidToken);
      
      expect(isExpired).toBe(true);
    });
  });

  describe('getTokenExpiration', () => {
    it('should return expiration date for valid token', () => {
      const payload = {
        userId: 'test-user-id',
        email: 'test@example.com',
        role: 'employee' as const
      };

      const token = jwtService.generateAccessToken(payload);
      const expiration = jwtService.getTokenExpiration(token);
      
      expect(expiration).toBeDefined();
      expect(expiration).toBeInstanceOf(Date);
      expect(expiration!.getTime()).toBeGreaterThan(Date.now());
    });

    it('should return null for invalid token', () => {
      const invalidToken = 'invalid-token';
      const expiration = jwtService.getTokenExpiration(invalidToken);
      
      expect(expiration).toBeNull();
    });
  });

  describe('decodeToken', () => {
    it('should decode valid token without verification', () => {
      const payload = {
        userId: 'test-user-id',
        email: 'test@example.com',
        role: 'employee' as const
      };

      const token = jwtService.generateAccessToken(payload);
      const decoded = jwtService.decodeToken(token);
      
      expect(decoded).toBeDefined();
      expect(decoded?.userId).toBe(payload.userId);
      expect(decoded?.email).toBe(payload.email);
      expect(decoded?.role).toBe(payload.role);
    });

    it('should return null for invalid token', () => {
      const invalidToken = 'invalid-token';
      const decoded = jwtService.decodeToken(invalidToken);
      
      expect(decoded).toBeNull();
    });
  });
});
