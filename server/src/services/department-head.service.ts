import { query } from '../config/database/connection';
import { CustomError } from '../utils/errors';
import { jwtService } from './auth/jwt.service';
import { emailService } from './email/email.service';
import { passwordService } from './auth/password.service';
import { v4 as uuidv4 } from 'uuid';

export interface CreateDepartmentHeadRequest {
  email: string;
  full_name: string;
  position?: string;
  gender?: 'male' | 'female';
  department_id: string;
  is_active?: boolean;
  email_verified?: boolean;
  password_reset_token?: string;
  password_reset_expires?: string;
  setup_token?: string;
  setup_token_expires?: string;
}

export interface UpdateDepartmentHeadRequest {
  email?: string;
  full_name?: string;
  position?: string;
  gender?: 'male' | 'female';
  department_id?: string;
  is_active?: boolean;
  email_verified?: boolean;
  password_reset_token?: string;
  password_reset_expires?: string;
  setup_token?: string;
  setup_token_expires?: string;
}

export interface DepartmentHeadResponse {
  id: string;
  email: string;
  full_name: string;
  position?: string;
  gender?: 'male' | 'female';
  role: 'department_head';
  department_id: string;
  is_active: boolean;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
  department_name?: string;
  department_description?: string;
}

export interface DepartmentHeadServiceResponse {
  success: boolean;
  message: string;
  timestamp: string;
}

export class DepartmentHeadService {
  /**
   * Get all department heads
   */
  async getAllDepartmentHeads(): Promise<{ success: boolean; data?: DepartmentHeadResponse[]; message?: string; timestamp: string }> {
    try {
      const result = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.role = 'department_head'
         ORDER BY u.is_active DESC, u.full_name ASC`
      );

      const departmentHeads = result.rows.map((row: any) => ({
        id: row.id,
        email: row.email,
        full_name: row.full_name,
        position: row.position,
        gender: row.gender,
        role: 'department_head' as const,
        department_id: row.department_id,
        is_active: row.is_active,
        email_verified: row.email_verified,
        created_at: row.created_at,
        updated_at: row.updated_at,
        department_name: row.department_name,
        department_description: row.department_description,
      }));

      return {
        success: true,
        data: departmentHeads,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error fetching department heads:', error);
      throw new CustomError('Failed to fetch department heads', 500);
    }
  }

  /**
   * Get department head by ID
   */
  async getDepartmentHeadById(id: string): Promise<{ success: boolean; data?: DepartmentHeadResponse; message?: string; timestamp: string }> {
    try {
      const result = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.id = $1 AND u.role = 'department_head'`,
        [id]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Department head not found',
          timestamp: new Date().toISOString(),
        };
      }

      const row = result.rows[0];
      const departmentHead: DepartmentHeadResponse = {
        id: row.id,
        email: row.email,
        full_name: row.full_name,
        position: row.position,
        gender: row.gender,
        role: 'department_head',
        department_id: row.department_id,
        is_active: row.is_active,
        email_verified: row.email_verified,
        created_at: row.created_at,
        updated_at: row.updated_at,
        department_name: row.department_name,
        department_description: row.department_description,
      };

      return {
        success: true,
        data: departmentHead,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error fetching department head:', error);
      throw new CustomError('Failed to fetch department head', 500);
    }
  }

  /**
   * Create new department head
   */
  async createDepartmentHead(createData: CreateDepartmentHeadRequest): Promise<{ success: boolean; data?: DepartmentHeadResponse; message?: string; timestamp: string }> {
    try {
      // Check if active user with same email already exists
      const existingUser = await query(
        'SELECT id FROM users WHERE email = $1 AND is_active = true',
        [createData.email]
      );

      if (existingUser.rows.length > 0) {
        return {
          success: false,
          message: 'Active user with this email already exists',
          timestamp: new Date().toISOString(),
        };
      }

      // Check if department exists
      const departmentCheck = await query(
        'SELECT id FROM departments WHERE id = $1',
        [createData.department_id]
      );

      if (departmentCheck.rows.length === 0) {
        return {
          success: false,
          message: 'Department not found',
          timestamp: new Date().toISOString(),
        };
      }

      // Check if department already has a department head
      const existingDepartmentHead = await query(
        'SELECT id FROM users WHERE department_id = $1 AND role = $2',
        [createData.department_id, 'department_head']
      );

      if (existingDepartmentHead.rows.length > 0) {
        return {
          success: false,
          message: 'Department already has a department head',
          timestamp: new Date().toISOString(),
        };
      }

      console.log('About to insert department head with data:', {
        email: createData.email,
        full_name: createData.full_name,
        position: createData.position,
        gender: createData.gender,
        department_id: createData.department_id,
        is_active: createData.is_active
      });

      // Insert new department head
      const result = await query(
        `INSERT INTO users (
          email, password_hash, full_name, position, role, department_id,
          is_active, email_verified, password_reset_token, password_reset_expires, setup_token, setup_token_expires, gender
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        RETURNING *`,
        [
          createData.email,
          'TEMP_PASSWORD_PLACEHOLDER', // Temporary placeholder until department head sets up password
          createData.full_name,
          createData.position || null,
          'department_head',
          createData.department_id,
          createData.is_active ?? true, // Default to active
          createData.email_verified ?? false, // Default to not verified
          createData.password_reset_token || null,
          createData.password_reset_expires || null,
          createData.setup_token || null,
          createData.setup_token_expires || null,
          createData.gender || null
        ]
        ).catch(error => {
          console.error('Database error during department head creation:', error);
          throw error;
        });

      const newDepartmentHead = result.rows[0];
      console.log('Department head inserted successfully:', newDepartmentHead.id);

      // Get department head profile with department information
      const profileResult = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.id = $1`,
        [newDepartmentHead.id]
      );

      const row = profileResult.rows[0];
      const departmentHead: DepartmentHeadResponse = {
        id: row.id,
        email: row.email,
        full_name: row.full_name,
        position: row.position,
        gender: row.gender,
        role: 'department_head',
        department_id: row.department_id,
        is_active: row.is_active,
        email_verified: row.email_verified,
        created_at: row.created_at,
        updated_at: row.updated_at,
        department_name: row.department_name,
        department_description: row.department_description,
      };

      // Generate setup token and send setup email
      try {
        console.log('🔧 Starting email setup process for:', createData.email);
        const setupTokenData = jwtService.generateSetupToken(newDepartmentHead.id, createData.email);
        console.log('✅ Setup token generated:', setupTokenData.token.substring(0, 20) + '...');
        
        // Update user with setup token
        await query(
          'UPDATE users SET setup_token = $1, setup_token_expires = $2 WHERE id = $3',
          [setupTokenData.token, setupTokenData.expiresAt, newDepartmentHead.id]
        );
        console.log('✅ Setup token saved to database');

        // Send setup email
        const setupUrl = process.env.CORS_ORIGIN || 'http://192.168.1.45:5173';
        console.log('📧 Sending setup email to:', createData.email);
        console.log('📧 Setup URL:', `${setupUrl}/setup-password`);
        
        await emailService.sendUserSetupEmail({
          userEmail: createData.email,
          userName: createData.full_name,
          userRole: 'department_head',
          setupToken: setupTokenData.token,
          setupUrl: `${setupUrl}/setup-password`
        });

        console.log('✅ Setup email sent successfully to:', createData.email);
      } catch (emailError) {
        console.error('❌ Failed to send setup email:', emailError);
        // Don't fail the department head creation if email fails
      }

      return {
        success: true,
        data: departmentHead,
        message: 'Department head created successfully. Setup email sent.',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error creating department head:', error);
      throw new CustomError('Failed to create department head', 500);
    }
  }

  /**
   * Update department head
   */
  async updateDepartmentHead(id: string, updateData: UpdateDepartmentHeadRequest): Promise<{ success: boolean; data?: DepartmentHeadResponse; message?: string; timestamp: string }> {
    try {
      // Check if department head exists
      const existingDepartmentHead = await query(
        'SELECT id FROM users WHERE id = $1 AND role = $2',
        [id, 'department_head']
      );

      if (existingDepartmentHead.rows.length === 0) {
        return {
          success: false,
          message: 'Department head not found',
          timestamp: new Date().toISOString(),
        };
      }

      // Check if email already exists (if email is being updated)
      if (updateData.email) {
        const existingUser = await query(
          'SELECT id FROM users WHERE email = $1 AND id != $2',
          [updateData.email, id]
        );

        if (existingUser.rows.length > 0) {
          return {
            success: false,
            message: 'Email already exists',
            timestamp: new Date().toISOString(),
          };
        }
      }

      // Check if department exists (if department is being updated)
      if (updateData.department_id) {
        const departmentCheck = await query(
          'SELECT id FROM departments WHERE id = $1',
          [updateData.department_id]
        );

        if (departmentCheck.rows.length === 0) {
          return {
            success: false,
            message: 'Department not found',
            timestamp: new Date().toISOString(),
          };
        }

        // Check if new department already has a department head
        const existingDepartmentHead = await query(
          'SELECT id FROM users WHERE department_id = $1 AND role = $2 AND id != $3',
          [updateData.department_id, 'department_head', id]
        );

        if (existingDepartmentHead.rows.length > 0) {
          return {
            success: false,
            message: 'Department already has a department head',
            timestamp: new Date().toISOString(),
          };
        }
      }

      // Build update query dynamically
      const updateFields: string[] = [];
      const updateValues: any[] = [];
      let paramCount = 1;

      if (updateData.email !== undefined) {
        updateFields.push(`email = $${paramCount++}`);
        updateValues.push(updateData.email);
      }

      if (updateData.full_name !== undefined) {
        updateFields.push(`full_name = $${paramCount++}`);
        updateValues.push(updateData.full_name);
      }

      if (updateData.position !== undefined) {
        updateFields.push(`position = $${paramCount++}`);
        updateValues.push(updateData.position);
      }

      if (updateData.gender !== undefined) {
        updateFields.push(`gender = $${paramCount++}`);
        updateValues.push(updateData.gender);
      }

      if (updateData.department_id !== undefined) {
        updateFields.push(`department_id = $${paramCount++}`);
        updateValues.push(updateData.department_id);
      }

      if (updateData.is_active !== undefined) {
        updateFields.push(`is_active = $${paramCount++}`);
        updateValues.push(updateData.is_active);
      }

      if (updateData.email_verified !== undefined) {
        updateFields.push(`email_verified = $${paramCount++}`);
        updateValues.push(updateData.email_verified);
      }

      if (updateData.password_reset_token !== undefined) {
        updateFields.push(`password_reset_token = $${paramCount++}`);
        updateValues.push(updateData.password_reset_token);
      }

      if (updateData.password_reset_expires !== undefined) {
        updateFields.push(`password_reset_expires = $${paramCount++}`);
        updateValues.push(updateData.password_reset_expires);
      }

      if (updateData.setup_token !== undefined) {
        updateFields.push(`setup_token = $${paramCount++}`);
        updateValues.push(updateData.setup_token);
      }

      if (updateData.setup_token_expires !== undefined) {
        updateFields.push(`setup_token_expires = $${paramCount++}`);
        updateValues.push(updateData.setup_token_expires);
      }

      if (updateFields.length === 0) {
        return {
          success: false,
          message: 'No fields to update',
          timestamp: new Date().toISOString(),
        };
      }

      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      updateValues.push(id);

      const result = await query(
        `UPDATE users SET ${updateFields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
        updateValues
      );

      const updatedDepartmentHead = result.rows[0];

      // Get updated department head with department information
      const profileResult = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.id = $1`,
        [updatedDepartmentHead.id]
      );

      const row = profileResult.rows[0];
      const departmentHead: DepartmentHeadResponse = {
        id: row.id,
        email: row.email,
        full_name: row.full_name,
        position: row.position,
        gender: row.gender,
        role: 'department_head',
        department_id: row.department_id,
        is_active: row.is_active,
        email_verified: row.email_verified,
        created_at: row.created_at,
        updated_at: row.updated_at,
        department_name: row.department_name,
        department_description: row.department_description,
      };

      return {
        success: true,
        data: departmentHead,
        message: 'Department head updated successfully',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error updating department head:', error);
      throw new CustomError('Failed to update department head', 500);
    }
  }

  /**
   * Delete department head
   */
  async deleteDepartmentHead(id: string): Promise<{ success: boolean; message?: string; timestamp: string }> {
    try {
      // Check if department head exists
      const existingDepartmentHead = await query(
        'SELECT id FROM users WHERE id = $1 AND role = $2',
        [id, 'department_head']
      );

      if (existingDepartmentHead.rows.length === 0) {
        return {
          success: false,
          message: 'Department head not found',
          timestamp: new Date().toISOString(),
        };
      }

      // Soft delete department head (set is_active = false)
      await query('UPDATE users SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1', [id]);

      return {
        success: true,
        message: 'Department head deactivated successfully',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error deleting department head:', error);
      throw new CustomError('Failed to deactivate department head', 500);
    }
  }

  /**
   * Get department heads by department
   */
  async getDepartmentHeadsByDepartment(departmentId: string): Promise<{ success: boolean; data?: DepartmentHeadResponse[]; message?: string; timestamp: string }> {
    try {
      const result = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.role = 'department_head' AND u.department_id = $1
         ORDER BY u.created_at DESC`,
        [departmentId]
      );

      const departmentHeads = result.rows.map((row: any) => ({
        id: row.id,
        email: row.email,
        full_name: row.full_name,
        position: row.position,
        gender: row.gender,
        role: 'department_head' as const,
        department_id: row.department_id,
        is_active: row.is_active,
        email_verified: row.email_verified,
        created_at: row.created_at,
        updated_at: row.updated_at,
        department_name: row.department_name,
        department_description: row.department_description,
      }));

      return {
        success: true,
        data: departmentHeads,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error fetching department heads by department:', error);
      throw new CustomError('Failed to fetch department heads by department', 500);
    }
  }

  async reactivateDepartmentHead(departmentHeadId: string): Promise<DepartmentHeadServiceResponse> {
    try {
      console.log('Reactivate department head service called with ID:', departmentHeadId);
      
      // Check if department head exists
      const existingDepartmentHead = await query(
        'SELECT id, full_name, email FROM users WHERE id = $1',
        [departmentHeadId]
      );

      if (existingDepartmentHead.rows.length === 0) {
        return {
          success: false,
          message: 'Department head not found',
          timestamp: new Date().toISOString()
        };
      }

      const departmentHead = existingDepartmentHead.rows[0];
      console.log('Department head found for reactivation:', departmentHead);

      // Check if email is already in use by another active user
      const emailCheck = await query(
        'SELECT id FROM users WHERE email = $1 AND is_active = true AND id != $2',
        [departmentHead.email, departmentHeadId]
      );

      if (emailCheck.rows.length > 0) {
        return {
          success: false,
          message: 'Cannot reactivate: Email is already in use by another active user',
          timestamp: new Date().toISOString()
        };
      }

      // Reactivate department head
      const reactivateResult = await query(
        'UPDATE users SET is_active = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
        [departmentHeadId]
      );

      console.log('Department head reactivated successfully:', reactivateResult);

      return {
        success: true,
        message: 'Department head reactivated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in reactivateDepartmentHead service:', error);
      return {
        success: false,
        message: 'Failed to reactivate department head',
        timestamp: new Date().toISOString()
      };
    }
  }

  async hardDeleteDepartmentHead(departmentHeadId: string): Promise<DepartmentHeadServiceResponse> {
    try {
      console.log('Hard delete department head service called with ID:', departmentHeadId);
      
      // Check if department head exists
      const existingDepartmentHead = await query(
        'SELECT id, full_name, email FROM users WHERE id = $1',
        [departmentHeadId]
      );

      if (existingDepartmentHead.rows.length === 0) {
        return {
          success: false,
          message: 'Department head not found',
          timestamp: new Date().toISOString()
        };
      }

      const departmentHead = existingDepartmentHead.rows[0];
      console.log('Department head found for hard delete:', departmentHead);

      // Permanently delete department head (this will cascade delete related records due to foreign key constraints)
      const deleteResult = await query(
        'DELETE FROM users WHERE id = $1',
        [departmentHeadId]
      );

      console.log('Department head hard deleted successfully:', deleteResult);

      return {
        success: true,
        message: 'Department head permanently deleted successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in hardDeleteDepartmentHead service:', error);
      return {
        success: false,
        message: 'Failed to permanently delete department head',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Bulk create department heads
   */
  async bulkCreateDepartmentHeads(headsData: CreateDepartmentHeadRequest[]): Promise<{
    success: boolean;
    data?: any[];
    errors?: any[];
    message: string;
    timestamp: string;
  }> {
    const results: any[] = [];
    const errors: any[] = [];
    const createdDepartmentIds = new Set<string>();

    for (let i = 0; i < headsData.length; i++) {
      const row = headsData[i];

      try {
        // Required field validation
        if (!row.email || !row.full_name || !row.department_id) {
          errors.push({ row: i + 1, email: row.email || 'N/A', error: 'Missing required fields' });
          continue;
        }

        // Email uniqueness
        const existingUser = await query('SELECT id FROM users WHERE email = $1', [row.email]);
        if (existingUser.rows.length > 0) {
          errors.push({ row: i + 1, email: row.email, error: 'Email already exists' });
          continue;
        }

        // Department existence
        const departmentCheck = await query('SELECT id FROM departments WHERE id = $1', [row.department_id]);
        if (departmentCheck.rows.length === 0) {
          errors.push({ row: i + 1, email: row.email, error: 'Department not found' });
          continue;
        }

        // Prevent multiple heads for same department within this bulk
        if (createdDepartmentIds.has(row.department_id)) {
          errors.push({ row: i + 1, email: row.email, error: 'Duplicate department head for the same department in this import' });
          continue;
        }

        // Prevent if already has a head in DB
        const existingDepartmentHead = await query(
          'SELECT id FROM users WHERE department_id = $1 AND role = $2',
          [row.department_id, 'department_head']
        );
        if (existingDepartmentHead.rows.length > 0) {
          errors.push({ row: i + 1, email: row.email, error: 'Department already has a department head' });
          continue;
        }

        // Create temp password and hash
        const tempPassword = uuidv4();
        const hashedPassword = await passwordService.hashPassword(tempPassword);

        // Insert user as department head
        const insertResult = await query(
          `INSERT INTO users (
            email, password_hash, full_name, position, gender, role, department_id,
            is_active, email_verified
          ) VALUES ($1, $2, $3, $4, $5, 'department_head', $6, $7, $8)
          RETURNING *`,
          [
            row.email,
            hashedPassword,
            row.full_name,
            row.position || null,
            row.gender || 'male',
            row.department_id,
            row.is_active ?? true,
            row.email_verified ?? false,
          ]
        );

        const newHead = insertResult.rows[0];

        // Generate setup token and send setup email
        try {
          const setupTokenData = jwtService.generateSetupToken(newHead.id, row.email);
          await query('UPDATE users SET setup_token = $1, setup_token_expires = $2 WHERE id = $3', [
            setupTokenData.token,
            setupTokenData.expiresAt,
            newHead.id,
          ]);

          const setupUrl = process.env.CORS_ORIGIN || 'http://192.168.1.45:5173';
          await emailService.sendUserSetupEmail({
            userEmail: row.email,
            userName: row.full_name,
            userRole: 'department_head',
            setupToken: setupTokenData.token,
            setupUrl: `${setupUrl}/setup-password`,
          });
        } catch (emailError) {
          // Do not fail import if email fails
          errors.push({ row: i + 1, email: row.email, warning: 'Department head created but setup email failed to send' });
        }

        // Load profile for response
        const profileResult = await query(
          `SELECT u.*, d.name as department_name, d.description as department_description
           FROM users u
           LEFT JOIN departments d ON u.department_id = d.id
           WHERE u.id = $1`,
          [newHead.id]
        );

        results.push({
          row: i + 1,
          department_head: {
            ...profileResult.rows[0],
          },
          success: true,
        });
        createdDepartmentIds.add(row.department_id);
      } catch (error: any) {
        errors.push({ row: i + 1, email: row.email || 'N/A', error: error.message || 'Failed to create department head' });
      }
    }

    return {
      success: errors.length === 0,
      data: results,
      errors,
      message: `Bulk import completed. ${results.length} department heads created successfully, ${errors.length} errors.`,
      timestamp: new Date().toISOString(),
    };
  }
}
