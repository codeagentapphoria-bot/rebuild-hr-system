/**
 * Authentication Types and Interfaces
 * 
 * This module defines all TypeScript types and interfaces related to authentication,
 * including JWT tokens, user sessions, and authentication responses.
 */

export interface User {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  position?: string;
  gender?: 'male' | 'female';
  role: 'hr' | 'department_head' | 'employee';
  department_id?: string;
  employee_id?: string;
  monthly_salary?: number;
  is_active: boolean;
  email_verified: boolean;
  password_reset_token?: string;
  password_reset_expires?: Date;
  setup_token?: string;
  setup_token_expires?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  position?: string;
  gender?: 'male' | 'female';
  role: 'hr' | 'department_head' | 'employee';
  department_id?: string;
  employee_id?: string;
  monthly_salary?: number;
  is_active: boolean;
  email_verified: boolean;
  department?: {
    id: string;
    name: string;
    description?: string;
  };
  created_at: Date;
  updated_at: Date;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  data: {
    user: UserProfile;
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  };
  message: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  full_name: string;
  position?: string;
  gender?: 'male' | 'female';
  role: 'hr' | 'department_head' | 'employee';
  department_id?: string;
  employee_id?: string;
  monthly_salary?: number;
  is_active?: boolean;
  email_verified?: boolean;
  password_reset_token?: string;
  password_reset_expires?: Date;
  setup_token?: string;
  setup_token_expires?: Date;
}

export interface RegisterResponse {
  success: boolean;
  user: UserProfile;
  message: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse {
  success: boolean;
  token: string;
  expiresIn: number;
  message: string;
}

export interface LogoutResponse {
  success: boolean;
  message: string;
}

export interface JWTPayload {
  userId: string;
  email: string;
  role: 'hr' | 'department_head' | 'employee';
  employee_id?: string;
  iat: number;
  exp: number;
}

import { Request } from 'express';

export interface AuthMiddlewareRequest extends Request {
  user?: JWTPayload;
  userProfile?: UserProfile;
}

export interface PasswordChangeRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface PasswordChangeResponse {
  success: boolean;
  message: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordResponse {
  success: boolean;
  message: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ResetPasswordResponse {
  success: boolean;
  message: string;
}

export interface AuthError {
  code: string;
  message: string;
  field?: string;
}

export interface AuthResponse<T = any> {
  success: boolean;
  data?: T;
  error?: AuthError;
  message: string;
  timestamp: string;
}

export interface SessionInfo {
  userId: string;
  email: string;
  role: string;
  loginTime: Date;
  lastActivity: Date;
  ipAddress?: string;
  userAgent?: string;
}

export interface AuthConfig {
  jwtSecret: string;
  jwtExpiresIn: string;
  refreshTokenExpiresIn: string;
  bcryptRounds: number;
  maxLoginAttempts: number;
  lockoutDuration: number;
  passwordMinLength: number;
  passwordRequireUppercase: boolean;
  passwordRequireLowercase: boolean;
  passwordRequireNumbers: boolean;
  passwordRequireSymbols: boolean;
}

export interface LoginAttempt {
  email: string;
  attempts: number;
  lastAttempt: Date;
  lockedUntil?: Date;
  ipAddress?: string;
}

export interface TokenBlacklist {
  token: string;
  expiresAt: Date;
  userId: string;
  reason: 'logout' | 'password_change' | 'security_revoke';
}

export interface AuthAuditLog {
  id: string;
  user_id?: string;
  action: string;
  ip_address?: string;
  user_agent?: string;
  success: boolean;
  details?: any;
  created_at: Date;
}

export interface RolePermissions {
  hr: string[];
  department_head: string[];
  employee: string[];
}

export interface Permission {
  resource: string;
  action: string;
  conditions?: string[];
}

export interface AuthValidationResult {
  isValid: boolean;
  errors: AuthError[];
}

export interface PasswordStrengthResult {
  score: number;
  feedback: string[];
  isValid: boolean;
}

export interface SecuritySettings {
  enableTwoFactor: boolean;
  requirePasswordChange: boolean;
  passwordExpiryDays: number;
  sessionTimeoutMinutes: number;
  maxConcurrentSessions: number;
  allowedIpRanges?: string[];
  blockedIpRanges?: string[];
}
