/**
 * Department Service
 * 
 * This service handles department management operations for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  Department, 
  CreateDepartmentRequest, 
  UpdateDepartmentRequest, 
  DepartmentResponse, 
  DepartmentsResponse,
  DepartmentError 
} from '../types/department';

export class DepartmentService {
  /**
   * Create a new department
   */
  async createDepartment(createData: CreateDepartmentRequest): Promise<DepartmentResponse> {
    try {
      // Check if department with same name already exists
      const existingDepartment = await query(
        'SELECT id FROM departments WHERE name = $1',
        [createData.name]
      );

      if (existingDepartment.rows.length > 0) {
        return {
          success: false,
          message: 'Department with this name already exists',
          timestamp: new Date().toISOString()
        };
      }

      // Insert new department
      const result = await query(
        `INSERT INTO departments (name, description)
         VALUES ($1, $2)
         RETURNING *`,
        [createData.name, createData.description || null]
      );

      const newDepartment = result.rows[0];

      return {
        success: true,
        data: newDepartment,
        message: 'Department created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to create department',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get all departments
   */
  async getAllDepartments(): Promise<DepartmentsResponse> {
    try {
      const result = await query(
        'SELECT * FROM departments ORDER BY name ASC'
      );

      return {
        success: true,
        data: result.rows,
        message: 'Departments retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to retrieve departments',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get department by ID
   */
  async getDepartmentById(departmentId: string): Promise<DepartmentResponse> {
    try {
      const result = await query(
        'SELECT * FROM departments WHERE id = $1',
        [departmentId]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Department not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Department retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to retrieve department',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update department
   */
  async updateDepartment(departmentId: string, updateData: UpdateDepartmentRequest): Promise<DepartmentResponse> {
    try {
      // Check if department exists
      const existingDepartment = await query(
        'SELECT id FROM departments WHERE id = $1',
        [departmentId]
      );

      if (existingDepartment.rows.length === 0) {
        return {
          success: false,
          message: 'Department not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if name is being changed and if new name already exists
      if (updateData.name) {
        const nameCheck = await query(
          'SELECT id FROM departments WHERE name = $1 AND id != $2',
          [updateData.name, departmentId]
        );

        if (nameCheck.rows.length > 0) {
          return {
            success: false,
            message: 'Department with this name already exists',
            timestamp: new Date().toISOString()
          };
        }
      }

      // Update department
      const result = await query(
        `UPDATE departments 
         SET 
           name = COALESCE($1, name),
           description = COALESCE($2, description),
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING *`,
        [updateData.name, updateData.description, departmentId]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Department updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to update department',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Delete department
   */
  async deleteDepartment(departmentId: string): Promise<DepartmentResponse> {
    try {
      // Check if department exists
      const existingDepartment = await query(
        'SELECT id FROM departments WHERE id = $1',
        [departmentId]
      );

      if (existingDepartment.rows.length === 0) {
        return {
          success: false,
          message: 'Department not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if department has users assigned
      const usersCheck = await query(
        'SELECT COUNT(*) as count FROM users WHERE department_id = $1',
        [departmentId]
      );

      if (parseInt(usersCheck.rows[0].count) > 0) {
        return {
          success: false,
          message: 'Cannot delete department with assigned users',
          timestamp: new Date().toISOString()
        };
      }

      // Delete department
      await query(
        'DELETE FROM departments WHERE id = $1',
        [departmentId]
      );

      return {
        success: true,
        message: 'Department deleted successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to delete department',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get departments without department heads
   */
  async getDepartmentsWithoutHeads(): Promise<DepartmentsResponse> {
    try {
      const result = await query(
        `SELECT d.* FROM departments d
         LEFT JOIN users u ON d.id = u.department_id AND u.role = 'department_head'
         WHERE u.id IS NULL
         ORDER BY d.name ASC`
      );

      return {
        success: true,
        data: result.rows,
        message: 'Departments without heads retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to retrieve departments without heads',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Bulk import organization units (departments + department heads + employees)
   * Performs per-department transactions; if a department group fails, it rolls back just that group
   */
  async bulkImportOrganization(
    departments: { name: string; description?: string }[],
    departmentHeads: { email: string; full_name: string; position?: string; gender?: 'male' | 'female'; department_name: string }[],
    employees: { email: string; full_name: string; position?: string; gender?: 'male' | 'female'; monthly_salary?: number; department_name: string }[]
  ): Promise<{ success: boolean; data?: any[]; errors?: any[]; message: string; timestamp: string; summary?: any }>{
    const results: any[] = [];
    const errors: any[] = [];

    // Build department map (by name) from provided departments; ensure unique names
    const deptNameToInput = new Map<string, { name: string; description?: string }>();
    for (const d of departments) {
      if (!d?.name) continue;
      const key = String(d.name).trim().toLowerCase();
      if (!deptNameToInput.has(key)) deptNameToInput.set(key, d);
    }

    // Group heads and employees by department_name
    const headsByDept = new Map<string, any[]>();
    departmentHeads.forEach((h, i) => {
      const deptKey = String(h.department_name || '').trim().toLowerCase();
      if (!deptKey || !h.email || !h.full_name) {
        errors.push({ row: i + 1, email: h.email || 'N/A', entity: 'department_head', error: 'Missing required fields or department_name' });
        return;
      }
      if (!headsByDept.has(deptKey)) headsByDept.set(deptKey, []);
      headsByDept.get(deptKey)!.push(h);
    });

    const employeesByDept = new Map<string, any[]>();
    employees.forEach((e, i) => {
      const deptKey = String(e.department_name || '').trim().toLowerCase();
      if (!deptKey || !e.email || !e.full_name) {
        errors.push({ row: i + 1, email: e.email || 'N/A', entity: 'employee', error: 'Missing required fields or department_name' });
        return;
      }
      if (!employeesByDept.has(deptKey)) employeesByDept.set(deptKey, []);
      employeesByDept.get(deptKey)!.push(e);
    });

    // Determine all department keys we need to process (union of provided departments + referenced in heads/employees)
    const allDeptKeys = new Set<string>([...deptNameToInput.keys(), ...headsByDept.keys(), ...employeesByDept.keys()]);

    for (const deptKey of allDeptKeys) {
      // Fetch source definition or build minimal from references
      const source = deptNameToInput.get(deptKey) || { name: deptKey } as any;
      const nameForDB = source.name || deptKey;
      const descriptionForDB = source.description || null;

      try {
        await query('BEGIN');

        // Ensure department exists or create
        let deptId: string | undefined;
        const deptLookup = await query('SELECT id FROM departments WHERE LOWER(name) = $1', [nameForDB.toLowerCase()]);
        if (deptLookup.rows.length > 0) {
          deptId = deptLookup.rows[0].id;
        } else {
          const createRes = await query(
            `INSERT INTO departments (name, description) VALUES ($1, $2) RETURNING id`,
            [nameForDB, descriptionForDB]
          );
          deptId = createRes.rows[0].id;
        }

        // Create department head: must be exactly 1 per department if any provided
        const deptHeads = headsByDept.get(deptKey) || [];
        if (deptHeads.length > 1) {
          throw new Error(`Multiple department heads provided for department '${nameForDB}'`);
        }
        if (deptHeads.length === 1) {
          const h = deptHeads[0];
          // Check department head existing
          const headExists = await query('SELECT id FROM users WHERE department_id = $1 AND role = $2', [deptId, 'department_head']);
          if (headExists.rows.length > 0) {
            throw new Error(`Department '${nameForDB}' already has a department head`);
          }
          // Check email uniqueness
          const emailCheck = await query('SELECT id FROM users WHERE email = $1', [h.email]);
          if (emailCheck.rows.length > 0) {
            throw new Error(`Department head email already exists: ${h.email}`);
          }
          // Insert head with placeholder password; setup email handled asynchronously by existing flows if needed
          await query(
            `INSERT INTO users (email, password_hash, full_name, position, gender, role, department_id, is_active, email_verified)
             VALUES ($1, 'TEMP_PASSWORD_PLACEHOLDER', $2, $3, $4, 'department_head', $5, true, false)`,
            [h.email, h.full_name, h.position || null, (h.gender || 'male'), deptId]
          );
        }

        // Create employees for this department
        const emps = employeesByDept.get(deptKey) || [];
        for (let i = 0; i < emps.length; i++) {
          const e = emps[i];
          // Email unique
          const emailCheck = await query('SELECT id FROM users WHERE email = $1', [e.email]);
          if (emailCheck.rows.length > 0) {
            errors.push({ row: i + 1, email: e.email, entity: 'employee', department: nameForDB, error: 'Email already exists' });
            continue;
          }
          // Generate employee_id: defer to highest existing, similar to EmployeeService logic
          const currentYear = new Date().getFullYear();
          const lastRes = await query(
            `SELECT employee_id FROM users WHERE employee_id LIKE $1 ORDER BY employee_id DESC LIMIT 1`,
            [`EMP-${currentYear}-%`]
          );
          let sequence = 1;
          if (lastRes.rows.length > 0) {
            const lastId = lastRes.rows[0].employee_id as string;
            const match = lastId?.match(/EMP-(\d{4})-(\d{7})/);
            if (match && parseInt(match[1]) === currentYear) {
              sequence = parseInt(match[2]) + 1;
            }
          }
          const employeeId = `EMP-${currentYear}-${sequence.toString().padStart(7, '0')}`;

          await query(
            `INSERT INTO users (email, password_hash, full_name, position, gender, role, department_id, employee_id, monthly_salary, is_active, email_verified)
             VALUES ($1, 'TEMP_PASSWORD_PLACEHOLDER', $2, $3, $4, 'employee', $5, $6, $7, true, false)`,
            [
              e.email,
              e.full_name,
              e.position || null,
              e.gender || 'male',
              deptId,
              employeeId,
              e.monthly_salary ?? null
            ]
          );
        }

        await query('COMMIT');
        results.push({ department: nameForDB, created: true });
      } catch (err: any) {
        await query('ROLLBACK');
        errors.push({ entity: 'department_group', department: String(source.name || deptKey), error: err?.message || 'Failed to import department group' });
      }
    }

    return {
      success: errors.length === 0,
      data: results,
      errors,
      message: `Bulk import completed. ${results.length} departments processed successfully, ${errors.length} errors.`,
      timestamp: new Date().toISOString(),
      summary: {
        departments_attempted: allDeptKeys.size,
        departments_success: results.length,
        departments_failed: errors.filter(e => e.entity === 'department_group').length
      }
    };
  }
}

// Export singleton instance
export const departmentService = new DepartmentService();
