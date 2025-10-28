/**
 * Authentication Routes
 * 
 * This module defines all authentication-related API routes for the HR Management System.
 */

import { Router } from 'express';
import { loginController } from '../controllers/auth/login.controller';
import { setupPasswordController } from '../controllers/auth/setup-password.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: User login
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: hr@company.com
 *               password:
 *                 type: string
 *                 example: 12345678
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       401:
 *         description: Invalid credentials
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/login', loginController.login.bind(loginController));

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: User logout
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/logout', jwtAuthMiddleware.authenticate as any, loginController.logout.bind(loginController));

/**
 * @swagger
 * /api/auth/refresh-token:
 *   post:
 *     summary: Refresh authentication token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: Token refreshed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       401:
 *         description: Invalid refresh token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/refresh-token', loginController.refreshToken.bind(loginController));

/**
 * @swagger
 * /api/auth/profile:
 *   get:
 *     summary: Get user profile
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/User'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/profile', jwtAuthMiddleware.authenticate as any, loginController.getProfile.bind(loginController));
router.put('/profile', jwtAuthMiddleware.authenticate as any, loginController.updateProfile.bind(loginController));
router.put('/change-password', jwtAuthMiddleware.authenticate as any, loginController.changePassword.bind(loginController));

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register new user (HR only)
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - full_name
 *               - position
 *               - role
 *               - department_id
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 minLength: 8
 *               full_name:
 *                 type: string
 *               position:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [hr, department_head, employee]
 *               department_id:
 *                 type: string
 *               employee_id:
 *                 type: string
 *               monthly_salary:
 *                 type: number
 *     responses:
 *       201:
 *         description: User registered successfully
 *       400:
 *         description: Validation error
 *       403:
 *         description: Forbidden - HR access required
 */
router.post('/register', jwtAuthMiddleware.authenticate as any, loginController.register.bind(loginController));

/**
 * @swagger
 * /api/auth/password-reset:
 *   post:
 *     summary: Request password reset
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: Password reset email sent
 *       400:
 *         description: Invalid email
 */
router.post('/password-reset', loginController.requestPasswordReset.bind(loginController));
router.post('/password-reset/confirm', loginController.resetPassword.bind(loginController));

/**
 * @swagger
 * /api/auth/password:
 *   put:
 *     summary: Change password
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - newPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *               newPassword:
 *                 type: string
 *                 minLength: 8
 *     responses:
 *       200:
 *         description: Password changed successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 */
router.put('/password', jwtAuthMiddleware.authenticate as any, loginController.changePassword.bind(loginController));

/**
 * @swagger
 * /api/auth/setup-password:
 *   get:
 *     summary: Verify setup token
 *     tags: [Authentication]
 *     parameters:
 *       - in: query
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *         description: Setup token from email
 *     responses:
 *       200:
 *         description: Setup token is valid
 *       400:
 *         description: Invalid or expired token
 */
router.get('/setup-password', setupPasswordController.verifySetupToken.bind(setupPasswordController));

/**
 * @swagger
 * /api/auth/setup-password:
 *   post:
 *     summary: Complete account setup with password
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *               - password
 *             properties:
 *               token:
 *                 type: string
 *                 description: Setup token from email
 *               password:
 *                 type: string
 *                 minLength: 8
 *                 description: New password for the account
 *     responses:
 *       200:
 *         description: Account setup completed successfully
 *       400:
 *         description: Invalid token or validation error
 */
router.post('/setup-password', setupPasswordController.completeSetup.bind(setupPasswordController));

// Health check route
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Authentication service is healthy',
    timestamp: new Date().toISOString()
  });
});

export default router;
