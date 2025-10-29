/**
 * Department Controller
 * 
 * This controller handles department management requests for the HR Management System.
 */

import { Request, Response, NextFunction } from 'express';
import { departmentService } from '../services/department.service';
import { CreateDepartmentRequest, UpdateDepartmentRequest } from '../types/department';
import { CustomError } from '../utils/errors';

export class DepartmentController {
  /**
   * Create a new department
   */
  async createDepartment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const createData: CreateDepartmentRequest = req.body;

      // Validate required fields
      if (!createData.name || createData.name.trim() === '') {
        throw new CustomError('Department name is required', 400);
      }

      const result = await departmentService.createDepartment(createData);

      if (!result.success) {
        throw new CustomError(result.message, 400);
      }

      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all departments
   */
  async getAllDepartments(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await departmentService.getAllDepartments();

      if (!result.success) {
        throw new CustomError(result.message, 500);
      }

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get department by ID
   */
  async getDepartmentById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      if (!id) {
        throw new CustomError('Department ID is required', 400);
      }

      const result = await departmentService.getDepartmentById(id);

      if (!result.success) {
        throw new CustomError(result.message, 404);
      }

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update department
   */
  async updateDepartment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const updateData: UpdateDepartmentRequest = req.body;

      if (!id) {
        throw new CustomError('Department ID is required', 400);
      }

      // Validate that at least one field is being updated
      if (!updateData.name && !updateData.description) {
        throw new CustomError('At least one field must be provided for update', 400);
      }

      // Validate name if provided
      if (updateData.name && updateData.name.trim() === '') {
        throw new CustomError('Department name cannot be empty', 400);
      }

      const result = await departmentService.updateDepartment(id, updateData);

      if (!result.success) {
        throw new CustomError(result.message, result.message.includes('not found') ? 404 : 400);
      }

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete department
   */
  async deleteDepartment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      if (!id) {
        throw new CustomError('Department ID is required', 400);
      }

      const result = await departmentService.deleteDepartment(id);

      if (!result.success) {
        throw new CustomError(result.message, result.message.includes('not found') ? 404 : 400);
      }

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get departments without department heads
   */
  async getDepartmentsWithoutHeads(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await departmentService.getDepartmentsWithoutHeads();

      if (!result.success) {
        throw new CustomError(result.message, 500);
      }

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Bulk import organization units (departments + department heads + employees)
   */
  async bulkImportOrganization(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const payload = req.body as any;
      const { departments, departmentHeads, employees } = payload || {};

      if (!Array.isArray(departments) || !Array.isArray(departmentHeads) || !Array.isArray(employees)) {
        throw new CustomError('Invalid request. Expected { departments:[], departmentHeads:[], employees:[] }', 400);
      }

      const result = await (departmentService as any).bulkImportOrganization?.(departments, departmentHeads, employees);

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}
