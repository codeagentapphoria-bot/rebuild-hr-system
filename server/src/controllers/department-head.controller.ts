import { Request, Response, NextFunction } from 'express';
import { DepartmentHeadService } from '../services/department-head.service';
import { CustomError } from '../utils/errors';

export class DepartmentHeadController {
  private departmentHeadService: DepartmentHeadService;

  constructor() {
    this.departmentHeadService = new DepartmentHeadService();
  }

  /**
   * Get all department heads
   */
  async getAllDepartmentHeads(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await this.departmentHeadService.getAllDepartmentHeads();
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get department head by ID
   */
  async getDepartmentHeadById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const result = await this.departmentHeadService.getDepartmentHeadById(id);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create new department head
   */
  async createDepartmentHead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const createData = req.body;

      // Validate required fields
      if (!createData.email || createData.email.trim() === '') {
        throw new CustomError('Email is required', 400);
      }

      if (!createData.full_name || createData.full_name.trim() === '') {
        throw new CustomError('Full name is required', 400);
      }

      if (!createData.department_id || createData.department_id.trim() === '') {
        throw new CustomError('Department is required', 400);
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(createData.email)) {
        throw new CustomError('Invalid email format', 400);
      }

      // Validate gender if provided
      if (createData.gender && !['male', 'female'].includes(createData.gender)) {
        throw new CustomError('Invalid gender. Must be male or female', 400);
      }

      // Validate user activation status
      if (createData.is_active && typeof createData.is_active !== 'boolean') {
        throw new CustomError('User activation status must be a boolean', 400);
      }

      console.log('Controller: About to call departmentHeadService.createDepartmentHead with:', createData);
      
      const result = await this.departmentHeadService.createDepartmentHead(createData);
      
      console.log('Controller: Department head service result:', result);

      if (!result.success) {
        console.log('Controller: Department head creation failed:', result.message);
        throw new CustomError(result.message || 'Department head creation failed', 400);
      }

      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Bulk import department heads
   */
  async bulkImportDepartmentHeads(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const headsData = (req.body as any).departmentHeads || req.body;

      if (!Array.isArray(headsData) || headsData.length === 0) {
        throw new CustomError('Invalid request. Expected an array of department head data.', 400);
      }

      // Validate minimally before service call
      const errors: any[] = [];
      headsData.forEach((row: any, index: number) => {
        if (!row.email || !row.full_name || !row.department_id) {
          errors.push({
            row: index + 1,
            error: 'Missing required fields: email, full_name, and department_id are required'
          });
        }
      });

      if (errors.length > 0) {
        throw new CustomError('Validation failed. Please check the department head data.', 400);
      }

      const result = await this.departmentHeadService.bulkCreateDepartmentHeads(headsData);

      res.status(200).json({
        success: result.success,
        message: result.message,
        data: result.data,
        errors: result.errors,
        summary: {
          total: headsData.length,
          success: result.data?.length || 0,
          failed: result.errors?.length || 0,
        },
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update department head
   */
  async updateDepartmentHead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const updateData = req.body;

      // Validate email format if provided
      if (updateData.email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(updateData.email)) {
          throw new CustomError('Invalid email format', 400);
        }
      }

      // Validate gender if provided
      if (updateData.gender && !['male', 'female'].includes(updateData.gender)) {
        throw new CustomError('Invalid gender. Must be male or female', 400);
      }

      const result = await this.departmentHeadService.updateDepartmentHead(id, updateData);

      if (!result.success) {
        throw new CustomError(result.message || 'Department head update failed', 400);
      }

      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete department head
   */
  async deleteDepartmentHead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const result = await this.departmentHeadService.deleteDepartmentHead(id);

      if (!result.success) {
        throw new CustomError(result.message || 'Department head deletion failed', 400);
      }

      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get department heads by department
   */
  async getDepartmentHeadsByDepartment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { departmentId } = req.params;
      const result = await this.departmentHeadService.getDepartmentHeadsByDepartment(departmentId);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Reactivate department head
   */
  async reactivateDepartmentHead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      console.log('Reactivate department head controller called with ID:', id);

      if (!id) {
        console.log('No department head ID provided');
        throw new CustomError('Department head ID is required', 400);
      }

      console.log('Calling department head service reactivate method');
      const result = await this.departmentHeadService.reactivateDepartmentHead(id);
      console.log('Department head service reactivate result:', result);

      if (!result.success) {
        console.log('Department head service reactivate failed:', result.message);
        throw new CustomError(result.message || 'Department head reactivation failed', 400);
      }

      console.log('Department head reactivated successfully, sending response');
      res.status(200).json(result);
    } catch (error) {
      console.error('Error in reactivateDepartmentHead controller:', error);
      next(error);
    }
  }

  /**
   * Hard delete department head
   */
  async hardDeleteDepartmentHead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      console.log('Hard delete department head controller called with ID:', id);

      if (!id) {
        console.log('No department head ID provided');
        throw new CustomError('Department head ID is required', 400);
      }

      console.log('Calling department head service hard delete method');
      const result = await this.departmentHeadService.hardDeleteDepartmentHead(id);
      console.log('Department head service hard delete result:', result);

      if (!result.success) {
        console.log('Department head service hard delete failed:', result.message);
        throw new CustomError(result.message || 'Department head hard deletion failed', 400);
      }

      console.log('Department head hard deleted successfully, sending response');
      res.status(200).json(result);
    } catch (error) {
      console.error('Error in hardDeleteDepartmentHead controller:', error);
      next(error);
    }
  }
}
