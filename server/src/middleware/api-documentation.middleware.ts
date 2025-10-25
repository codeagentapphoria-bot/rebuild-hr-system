/**
 * API Documentation Middleware
 * 
 * This middleware provides Swagger/OpenAPI documentation for the HR Management System.
 */

import { Request, Response, NextFunction } from 'express';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { config } from '../config/environment';

/**
 * Swagger configuration options
 */
const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'HR Management System API',
      version: '1.0.0',
      description: 'Comprehensive HR Management System API with authentication, attendance, leave management, benefits, deductions, and payroll processing.',
      contact: {
        name: 'HR Management System',
        email: 'support@hrsystem.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: `http://localhost:${config.server.port}`,
        description: 'Development server'
      },
      {
        url: 'https://api.hrsystem.com',
        description: 'Production server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            email: { type: 'string', format: 'email' },
            full_name: { type: 'string' },
            position: { type: 'string' },
            role: { type: 'string', enum: ['hr', 'department_head', 'employee'] },
            department_id: { type: 'string', format: 'uuid' },
            employee_id: { type: 'string' },
            monthly_salary: { type: 'number' },
            is_active: { type: 'boolean' },
            email_verified: { type: 'boolean' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' }
          }
        },
        Department: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            description: { type: 'string' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' }
          }
        },
        AttendanceRecord: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            user_id: { type: 'string', format: 'uuid' },
            date: { type: 'string', format: 'date' },
            morning_login_time: { type: 'string', format: 'time' },
            morning_logout_time: { type: 'string', format: 'time' },
            afternoon_login_time: { type: 'string', format: 'time' },
            afternoon_logout_time: { type: 'string', format: 'time' },
            total_hours_worked: { type: 'number' },
            status: { type: 'string', enum: ['present', 'absent', 'late', 'half_day', 'on_leave'] },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' }
          }
        },
        LeaveRequest: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            user_id: { type: 'string', format: 'uuid' },
            leave_type_id: { type: 'string', format: 'uuid' },
            start_date: { type: 'string', format: 'date' },
            end_date: { type: 'string', format: 'date' },
            total_days: { type: 'integer' },
            reason: { type: 'string' },
            status: { type: 'string', enum: ['pending_department_head', 'approved_department_head', 'approved_hr', 'denied_department_head', 'denied_hr'] },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' }
          }
        },
        PayrollRecord: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            payroll_period_id: { type: 'string', format: 'uuid' },
            user_id: { type: 'string', format: 'uuid' },
            employee_name: { type: 'string' },
            employee_id_number: { type: 'string' },
            department_name: { type: 'string' },
            monthly_salary: { type: 'number' },
            total_worked_hours: { type: 'number' },
            total_overtime_hours: { type: 'number' },
            gross_pay: { type: 'number' },
            total_benefits: { type: 'number' },
            total_deductions: { type: 'number' },
            net_pay: { type: 'number' },
            status: { type: 'string', enum: ['pending', 'approved_by_department', 'approved_by_hr', 'distributed'] },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
            code: { type: 'string' },
            timestamp: { type: 'string', format: 'date-time' },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string' },
                  message: { type: 'string' },
                  value: { type: 'string' }
                }
              }
            }
          }
        },
        SuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string' },
            data: { type: 'object' },
            timestamp: { type: 'string', format: 'date-time' }
          }
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ]
  },
  apis: [
    './src/routes/*.ts',
    './src/controllers/*.ts'
  ]
};

/**
 * Generate Swagger specification
 */
const swaggerSpec = swaggerJsdoc(swaggerOptions);

/**
 * Swagger UI options
 */
const swaggerUiOptions = {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'HR Management System API Documentation',
  customfavIcon: '/favicon.ico'
};

/**
 * API documentation middleware
 */
export const apiDocumentation = {
  /**
   * Serve Swagger UI
   */
  serve: swaggerUi.serve,
  
  /**
   * Setup Swagger UI
   */
  setup: swaggerUi.setup(swaggerSpec, swaggerUiOptions),
  
  /**
   * Get Swagger specification
   */
  getSpec: (req: Request, res: Response): void => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  }
};

/**
 * API documentation route handler
 */
export const apiDocumentationHandler = (req: Request, res: Response, next: NextFunction): void => {
  if (req.path === '/api-docs.json') {
    apiDocumentation.getSpec(req, res);
  } else {
    next();
  }
};
