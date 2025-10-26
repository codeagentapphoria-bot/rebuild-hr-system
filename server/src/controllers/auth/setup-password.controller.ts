import { Request, Response, NextFunction } from 'express';
import { query } from '../../config/database/connection';
import { CustomError } from '../../utils/errors';
import bcrypt from 'bcryptjs';

export class SetupPasswordController {
  /**
   * Verify setup token
   */
  async verifySetupToken(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { token } = req.query;

      if (!token) {
        throw new CustomError('Setup token is required', 400);
      }

      // Check if token exists and is not expired
      const result = await query(
        'SELECT id, email, full_name, role FROM users WHERE setup_token = $1 AND setup_token_expires > NOW()',
        [token]
      );

      if (result.rows.length === 0) {
        throw new CustomError('Invalid or expired setup token', 400);
      }

      const user = result.rows[0];

      res.json({
        success: true,
        data: {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          role: user.role
        },
        message: 'Setup token is valid',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Complete account setup with password
   */
  async completeSetup(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { token, password } = req.body;

      if (!token || !password) {
        throw new CustomError('Setup token and password are required', 400);
      }

      if (password.length < 8) {
        throw new CustomError('Password must be at least 8 characters long', 400);
      }

      // Check if token exists and is not expired
      const userResult = await query(
        'SELECT id, email, full_name, role FROM users WHERE setup_token = $1 AND setup_token_expires > NOW()',
        [token]
      );

      if (userResult.rows.length === 0) {
        throw new CustomError('Invalid or expired setup token', 400);
      }

      const user = userResult.rows[0];

      // Hash the new password
      const hashedPassword = await bcrypt.hash(password, 12);

      // Update user with new password and clear setup token
      await query(
        'UPDATE users SET password_hash = $1, setup_token = NULL, setup_token_expires = NULL, email_verified = TRUE, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [hashedPassword, user.id]
      );

      res.json({
        success: true,
        message: 'Account setup completed successfully. You can now log in with your new password.',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }
}

export const setupPasswordController = new SetupPasswordController();
