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
  data?: IDCardData | any; // Allow flexible data types for different operations
  message: string;
  timestamp: string;
}

export class IDCardService {
  /**
   * Generate ID card for a specific employee
   */
  async generateIDCard(employeeId: string, generatedBy: string): Promise<IDCardGenerationResult> {
    try {
      console.log('🔍 ID Card Service: generateIDCard called with:', { employeeId, generatedBy });
      
      // Get employee information
      const employeeResult = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.id = $1 AND u.is_active = true`,
        [employeeId]
      );

      console.log('👤 Employee query result:', employeeResult.rows.length, 'rows found');

      if (employeeResult.rows.length === 0) {
        console.log('❌ Employee not found or inactive');
        return {
          success: false,
          message: 'Employee not found or inactive',
          timestamp: new Date().toISOString()
        };
      }

      const employee = employeeResult.rows[0];
      console.log('✅ Employee found:', employee.full_name, employee.employee_id);

      // Generate QR code data (employee ID)
      const qrCodeData = employee.employee_id || employee.id;
      console.log('📱 QR Code data:', qrCodeData);

      // Check if ID card already exists
      const existingCardResult = await query(
        'SELECT id FROM id_cards WHERE employee_id = $1',
        [employeeId]
      );

      console.log('🔍 Existing ID card check:', existingCardResult.rows.length, 'existing cards');

      if (existingCardResult.rows.length > 0) {
        console.log('⚠️ ID card already exists for this employee');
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
   * Generate ID cards for selected employees (bulk generation)
   */
  async generateBulkIDCards(employeeIds: string[], generatedBy: string): Promise<IDCardGenerationResult> {
    try {
      console.log('🔍 ID Card Service: generateBulkIDCards called with:', { employeeIds, generatedBy });
      
      // Get selected employees information
      const placeholders = employeeIds.map((_, index) => `$${index + 1}`).join(',');
      const employeesResult = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.id IN (${placeholders}) AND u.is_active = true`,
        employeeIds
      );

      console.log('👥 Selected employees found:', employeesResult.rows.length);

      const employees = employeesResult.rows;
      let successCount = 0;
      let errorCount = 0;
      const errors: string[] = [];

      for (const employee of employees) {
        try {
          // Check if ID card already exists
          const existingCardResult = await query(
            'SELECT id FROM id_cards WHERE employee_id = $1',
            [employee.id]
          );

          if (existingCardResult.rows.length > 0) {
            console.log(`⚠️ ID card already exists for ${employee.full_name}`);
            errorCount++;
            errors.push(`${employee.full_name}: ID card already exists`);
            continue;
          }

          // Generate QR code data
          const qrCodeData = employee.employee_id || employee.id;

          // Insert ID card record
          await query(
            `INSERT INTO id_cards (
              employee_id, qr_code_data, generated_by
            ) VALUES ($1, $2, $3)`,
            [employee.id, qrCodeData, generatedBy]
          );

          console.log(`✅ ID card generated for ${employee.full_name}`);
          successCount++;
        } catch (employeeError) {
          console.error(`❌ Error generating ID card for ${employee.full_name}:`, employeeError);
          errorCount++;
          const errorMessage = employeeError instanceof Error ? employeeError.message : 'Unknown error';
          errors.push(`${employee.full_name}: ${errorMessage}`);
        }
      }

      return {
        success: true,
        message: `Bulk ID card generation completed. Generated: ${successCount}, Skipped: ${errorCount}`,
        data: {
          generated: successCount,
          skipped: errorCount,
          errors: errors
        },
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
