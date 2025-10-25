/**
 * ID Card Service
 * 
 * This service handles ID card generation with QR codes for employees
 * in the HR Management System.
 */

import { query } from '../config/database/connection';
import { EmployeeProfile } from '../types/employee';

export interface IDCardData {
  id: string;
  employee_id: string;
  qr_code_data: string;
  qr_code_image_path?: string;
  id_card_image_path?: string;
  generated_by: string;
  generated_at: Date;
  is_active: boolean;
}

export interface IDCardGenerationResult {
  success: boolean;
  data?: IDCardData;
  message: string;
  timestamp: string;
}

export class IDCardService {
  /**
   * Generate ID card for a specific employee
   */
  async generateIDCard(employeeId: string, generatedBy: string): Promise<IDCardGenerationResult> {
    try {
      // Get employee information
      const employeeResult = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.id = $1 AND u.is_active = true`,
        [employeeId]
      );

      if (employeeResult.rows.length === 0) {
        return {
          success: false,
          message: 'Employee not found or inactive',
          timestamp: new Date().toISOString()
        };
      }

      const employee = employeeResult.rows[0];

      // Generate QR code data (employee ID)
      const qrCodeData = employee.employee_id || employee.id;

      // Check if ID card already exists
      const existingCardResult = await query(
        'SELECT id FROM id_cards WHERE employee_id = $1',
        [employeeId]
      );

      if (existingCardResult.rows.length > 0) {
        return {
          success: false,
          message: 'ID card already exists for this employee',
          timestamp: new Date().toISOString()
        };
      }

      // Insert ID card record
      const result = await query(
        `INSERT INTO id_cards (
          employee_id, qr_code_data, generated_by
        ) VALUES ($1, $2, $3)
        RETURNING *`,
        [employeeId, qrCodeData, generatedBy]
      );

      const idCard = result.rows[0];

      return {
        success: true,
        data: idCard,
        message: 'ID card generated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to generate ID card',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Generate ID cards for all employees (bulk generation)
   */
  async generateBulkIDCards(generatedBy: string): Promise<IDCardGenerationResult> {
    try {
      // Get all active employees
      const employeesResult = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.is_active = true AND u.role IN ('department_head', 'employee')`
      );

      const employees = employeesResult.rows;
      let successCount = 0;
      let errorCount = 0;

      for (const employee of employees) {
        // Check if ID card already exists
        const existingCardResult = await query(
          'SELECT id FROM id_cards WHERE employee_id = $1',
          [employee.id]
        );

        if (existingCardResult.rows.length === 0) {
          // Generate QR code data
          const qrCodeData = employee.employee_id || employee.id;

          // Insert ID card record
          await query(
            `INSERT INTO id_cards (
              employee_id, qr_code_data, generated_by
            ) VALUES ($1, $2, $3)`,
            [employee.id, qrCodeData, generatedBy]
          );

          successCount++;
        } else {
          errorCount++;
        }
      }

      return {
        success: true,
        message: `Bulk ID card generation completed. Generated: ${successCount}, Skipped: ${errorCount}`,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to generate bulk ID cards',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get ID card by employee ID
   */
  async getIDCardByEmployeeId(employeeId: string): Promise<IDCardGenerationResult> {
    try {
      const result = await query(
        `SELECT ic.*, u.full_name, u.employee_id, u.position, d.name as department_name
         FROM id_cards ic
         JOIN users u ON ic.employee_id = u.id
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE ic.employee_id = $1`,
        [employeeId]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'ID card not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'ID card retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to retrieve ID card',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get all ID cards
   */
  async getAllIDCards(): Promise<IDCardGenerationResult> {
    try {
      const result = await query(
        `SELECT ic.*, u.full_name, u.employee_id, u.position, d.name as department_name
         FROM id_cards ic
         JOIN users u ON ic.employee_id = u.id
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE ic.is_active = true
         ORDER BY u.full_name ASC`
      );

      return {
        success: true,
        data: result.rows,
        message: 'ID cards retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to retrieve ID cards',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Deactivate ID card
   */
  async deactivateIDCard(employeeId: string): Promise<IDCardGenerationResult> {
    try {
      const result = await query(
        'UPDATE id_cards SET is_active = false WHERE employee_id = $1 RETURNING *',
        [employeeId]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'ID card not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        message: 'ID card deactivated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to deactivate ID card',
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Export singleton instance
export const idCardService = new IDCardService();
