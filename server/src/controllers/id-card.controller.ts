/**
 * ID Card Controller
 * 
 * This controller handles HTTP requests for ID card management,
 * including generating, retrieving, and managing employee ID cards.
 */

import { Request, Response, NextFunction } from 'express';
import { idCardService } from '../services/id-card.service';
import { AuthMiddlewareRequest } from '../types/auth';
import { CustomError } from '../utils/errors';
import { query } from '../config/database/connection';

export class IDCardController {
  /**
   * Generate ID card for a specific employee
   * Accessible by HR and Department Head
   */
  async generateIDCard(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      console.log('🎯 ID Card Controller: generateIDCard called');
      console.log('👤 User:', req.user);
      console.log('📝 Params:', req.params);
      
      if (!req.user || (req.user.role !== 'hr' && req.user.role !== 'department_head')) {
        console.log('❌ Forbidden: User role not allowed');
        throw new CustomError('Forbidden: Only HR and Department Heads can generate ID cards', 403);
      }

      const { employeeId } = req.params;
      const generatedBy = req.user.userId;

      console.log('🔄 Calling ID card service with:', { employeeId, generatedBy });

      const result = await idCardService.generateIDCard(employeeId, generatedBy);

      console.log('📊 Service result:', result);

      if (!result.success) {
        console.log('❌ Service failed:', result.message);
        throw new CustomError(result.message, 400);
      }

      console.log('✅ ID card generated successfully');
      res.status(201).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      console.error('💥 ID Card Controller error:', error);
      next(error);
    }
  }

  /**
   * Generate ID cards for all employees (bulk generation)
   * Accessible by HR only
   */
  async generateBulkIDCards(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      console.log('🎯 ID Card Controller: generateBulkIDCards called');
      console.log('👤 User:', req.user);
      console.log('📝 Body:', req.body);
      
      if (!req.user || req.user.role !== 'hr') {
        console.log('❌ Forbidden: User role not allowed');
        throw new CustomError('Forbidden: Only HR can perform bulk ID card generation', 403);
      }

      const generatedBy = req.user.userId;
      const { employeeIds } = req.body;

      console.log('🔄 Processing bulk generation with:', { employeeIds, generatedBy });

      if (!employeeIds || !Array.isArray(employeeIds) || employeeIds.length === 0) {
        console.log('❌ Invalid employeeIds:', employeeIds);
        throw new CustomError('Employee IDs array is required', 400);
      }

      const result = await idCardService.generateBulkIDCards(employeeIds, generatedBy);

      console.log('📊 Service result:', result);

      if (!result.success) {
        console.log('❌ Service failed:', result.message);
        throw new CustomError(result.message, 400);
      }

      console.log('✅ Bulk ID cards generated successfully');
      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      console.error('💥 ID Card Controller error:', error);
      next(error);
    }
  }

  /**
   * Get ID card by employee ID
   * Accessible by HR, Department Head (for their department), Employee (their own)
   */
  async getIDCardByEmployeeId(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { employeeId } = req.params;

      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      // Authorization check
      if (req.user.role === 'hr') {
        // HR can view any ID card
      } else if (req.user.role === 'department_head') {
        // Department Head can view ID cards for employees in their department
        // Check if the employee belongs to their department
        const employeeResult = await query(
          'SELECT department_id FROM users WHERE id = $1',
          [employeeId]
        );
        
        if (employeeResult.rows.length === 0) {
          throw new CustomError('Employee not found', 404);
        }

        // Get the department head's department_id
        const departmentHeadResult = await query(
          'SELECT department_id FROM users WHERE id = $1',
          [req.user.userId]
        );
        
        if (departmentHeadResult.rows.length === 0) {
          throw new CustomError('Department head not found', 404);
        }

        if (employeeResult.rows[0].department_id !== departmentHeadResult.rows[0].department_id) {
          throw new CustomError('Forbidden: You do not have access to this employee\'s ID card', 403);
        }
      } else if (req.user.role === 'employee') {
        // Employee can only view their own ID card
        if (req.user.userId !== employeeId) {
          throw new CustomError('Forbidden: You can only view your own ID card', 403);
        }
      } else {
        throw new CustomError('Unauthorized: Invalid user role', 401);
      }

      const result = await idCardService.getIDCardByEmployeeId(employeeId);

      if (!result.success) {
        throw new CustomError(result.message, 404);
      }

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all ID cards
   * Accessible by HR only
   */
  async getAllIDCards(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'hr') {
        throw new CustomError('Forbidden: Only HR can view all ID cards', 403);
      }

      const result = await idCardService.getAllIDCards();

      if (!result.success) {
        throw new CustomError(result.message, 500);
      }

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Deactivate ID card
   * Accessible by HR only
   */
  async deactivateIDCard(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'hr') {
        throw new CustomError('Forbidden: Only HR can deactivate ID cards', 403);
      }

      const { employeeId } = req.params;
      const result = await idCardService.deactivateIDCard(employeeId);

      if (!result.success) {
        throw new CustomError(result.message, 400);
      }

      res.status(200).json({
        success: true,
        message: result.message,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Download ID card
   * Accessible by HR, Department Head (for their department), Employee (their own)
   */
  async downloadIDCard(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { employeeId } = req.params;

      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      // Authorization check (same as getIDCardByEmployeeId)
      if (req.user.role === 'hr') {
        // HR can download any ID card
      } else if (req.user.role === 'department_head') {
        // Department Head can download ID cards for employees in their department
        const employeeResult = await query(
          'SELECT department_id FROM users WHERE id = $1',
          [employeeId]
        );
        
        if (employeeResult.rows.length === 0) {
          throw new CustomError('Employee not found', 404);
        }

        const departmentHeadResult = await query(
          'SELECT department_id FROM users WHERE id = $1',
          [req.user.userId]
        );
        
        if (departmentHeadResult.rows.length === 0) {
          throw new CustomError('Department head not found', 404);
        }

        if (employeeResult.rows[0].department_id !== departmentHeadResult.rows[0].department_id) {
          throw new CustomError('Forbidden: You do not have access to this employee\'s ID card', 403);
        }
      } else if (req.user.role === 'employee') {
        // Employee can only download their own ID card
        if (req.user.userId !== employeeId) {
          throw new CustomError('Forbidden: You can only download your own ID card', 403);
        }
      } else {
        throw new CustomError('Unauthorized: Invalid user role', 401);
      }

      const result = await idCardService.getIDCardByEmployeeId(employeeId);

      if (!result.success) {
        throw new CustomError(result.message, 404);
      }

      // For now, return a placeholder response since we don't have actual image generation
      res.status(200).json({
        success: true,
        message: 'ID card download ready',
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Preview ID card
   * Accessible by HR, Department Head (for their department), Employee (their own)
   */
  async previewIDCard(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { employeeId } = req.params;

      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      // Authorization check (same as getIDCardByEmployeeId)
      if (req.user.role === 'hr') {
        // HR can preview any ID card
      } else if (req.user.role === 'department_head') {
        // Department Head can preview ID cards for employees in their department
        const employeeResult = await query(
          'SELECT department_id FROM users WHERE id = $1',
          [employeeId]
        );
        
        if (employeeResult.rows.length === 0) {
          throw new CustomError('Employee not found', 404);
        }

        const departmentHeadResult = await query(
          'SELECT department_id FROM users WHERE id = $1',
          [req.user.userId]
        );
        
        if (departmentHeadResult.rows.length === 0) {
          throw new CustomError('Department head not found', 404);
        }

        if (employeeResult.rows[0].department_id !== departmentHeadResult.rows[0].department_id) {
          throw new CustomError('Forbidden: You do not have access to this employee\'s ID card', 403);
        }
      } else if (req.user.role === 'employee') {
        // Employee can only preview their own ID card
        if (req.user.userId !== employeeId) {
          throw new CustomError('Forbidden: You can only preview your own ID card', 403);
        }
      } else {
        throw new CustomError('Unauthorized: Invalid user role', 401);
      }

      const result = await idCardService.getIDCardByEmployeeId(employeeId);

      if (!result.success) {
        throw new CustomError(result.message, 404);
      }

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }
}

// Export singleton instance
export const idCardController = new IDCardController();
