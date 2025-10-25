/**
 * Employee Controller
 * 
 * This controller handles employee management requests for the HR Management System.
 */

import { Request, Response, NextFunction } from 'express';
import { employeeService } from '../services/employee.service';
import { CreateEmployeeRequest, UpdateEmployeeRequest } from '../types/employee';
import { CustomError } from '../utils/errors';

export class EmployeeController {
  /**
   * Create a new employee
   */
  async createEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const createData: CreateEmployeeRequest = req.body;

      // Validate required fields
      if (!createData.email || createData.email.trim() === '') {
        throw new CustomError('Email is required', 400);
      }

      if (!createData.full_name || createData.full_name.trim() === '') {
        throw new CustomError('Full name is required', 400);
      }

      if (!createData.role) {
        throw new CustomError('Role is required', 400);
      }

      // Validate role
      if (!['hr', 'department_head', 'employee'].includes(createData.role)) {
        throw new CustomError('Invalid role. Must be hr, department_head, or employee', 400);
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

      // Validate monthly salary for employees
      if (createData.role === 'employee' && createData.monthly_salary && createData.monthly_salary < 0) {
        throw new CustomError('Monthly salary cannot be negative', 400);
      }

      // Validate email verification status
      if (createData.email_verified && typeof createData.email_verified !== 'boolean') {
        throw new CustomError('Email verification status must be a boolean', 400);
      }

      // Validate user activation status
      if (createData.is_active && typeof createData.is_active !== 'boolean') {
        throw new CustomError('User activation status must be a boolean', 400);
      }

      const result = await employeeService.createEmployee(createData);

      if (!result.success) {
        throw new CustomError(result.message, 400);
      }

      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all employees
   */
  async getAllEmployees(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await employeeService.getAllEmployees();

      if (!result.success) {
        throw new CustomError(result.message, 500);
      }

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get employee by ID
   */
  async getEmployeeById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      if (!id) {
        throw new CustomError('Employee ID is required', 400);
      }

      const result = await employeeService.getEmployeeById(id);

      if (!result.success) {
        throw new CustomError(result.message, 404);
      }

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update employee
   */
  async updateEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const updateData: UpdateEmployeeRequest = req.body;

      if (!id) {
        throw new CustomError('Employee ID is required', 400);
      }

      // Validate that at least one field is being updated
      if (!updateData.full_name && !updateData.position && !updateData.gender && !updateData.department_id && 
          updateData.monthly_salary === undefined && updateData.is_active === undefined) {
        throw new CustomError('At least one field must be provided for update', 400);
      }

      // Validate full name if provided
      if (updateData.full_name && updateData.full_name.trim() === '') {
        throw new CustomError('Full name cannot be empty', 400);
      }

      // Validate gender if provided
      if (updateData.gender && !['male', 'female'].includes(updateData.gender)) {
        throw new CustomError('Invalid gender. Must be male or female', 400);
      }

      // Validate email verification status if provided
      if (updateData.email_verified && typeof updateData.email_verified !== 'boolean') {
        throw new CustomError('Email verification status must be a boolean', 400);
      }

      // Validate user activation status if provided
      if (updateData.is_active && typeof updateData.is_active !== 'boolean') {
        throw new CustomError('User activation status must be a boolean', 400);
      }

      // Validate monthly salary if provided
      if (updateData.monthly_salary !== undefined && updateData.monthly_salary < 0) {
        throw new CustomError('Monthly salary cannot be negative', 400);
      }

      const result = await employeeService.updateEmployee(id, updateData);

      if (!result.success) {
        throw new CustomError(result.message, result.message.includes('not found') ? 404 : 400);
      }

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete employee
   */
  async deleteEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      if (!id) {
        throw new CustomError('Employee ID is required', 400);
      }

      const result = await employeeService.deleteEmployee(id);

      if (!result.success) {
        throw new CustomError(result.message, result.message.includes('not found') ? 404 : 400);
      }

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get employees by department
   */
  async getEmployeesByDepartment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { departmentId } = req.params;

      if (!departmentId) {
        throw new CustomError('Department ID is required', 400);
      }

      const result = await employeeService.getEmployeesByDepartment(departmentId);

      if (!result.success) {
        throw new CustomError(result.message, 500);
      }

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}
