# Implementation Standards Documentation

## Overview

This document outlines the implementation standards, best practices, and architectural guidelines for building a maintainable, scalable, and industry-standard payroll and attendance management system. It focuses on code quality, reusability, and system manageability.

## Core Implementation Principles

### 1. Clean Architecture
- **Separation of Concerns**: Clear separation between business logic, data access, and presentation
- **Dependency Inversion**: High-level modules should not depend on low-level modules
- **Single Responsibility**: Each module/class should have one reason to change
- **Open/Closed Principle**: Open for extension, closed for modification

### 2. Code Quality Standards
- **DRY Principle**: Don't Repeat Yourself - avoid code duplication
- **SOLID Principles**: Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion
- **KISS Principle**: Keep It Simple, Stupid - prefer simple solutions
- **YAGNI Principle**: You Aren't Gonna Need It - don't over-engineer

### 3. Maintainability
- **Modular Design**: Break system into manageable, independent modules
- **Consistent Naming**: Use clear, descriptive names for variables, functions, and classes
- **Documentation**: Comprehensive code documentation and comments
- **Testing**: Unit tests, integration tests, and end-to-end tests

## Folder Structure Standards

### 1. Monorepo Structure
```
application/
├── server/                    # Backend API
│   ├── src/
│   │   ├── app.ts            # Application entry point
│   │   ├── config/           # Configuration files
│   │   ├── controllers/      # Request handlers
│   │   ├── middleware/       # Custom middleware
│   │   ├── models/           # Database models
│   │   ├── routes/           # API routes
│   │   ├── services/         # Business logic
│   │   ├── types/            # TypeScript type definitions
│   │   └── utils/            # Utility functions
│   ├── tests/                # Test files
│   ├── uploads/              # File uploads
│   └── docs/                 # Documentation
├── client/                    # Frontend application
└── shared/                    # Shared utilities and types
```

### 2. Feature-Based Organization
```
src/
├── features/
│   ├── attendance/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── models/
│   │   ├── routes/
│   │   └── types/
│   ├── payroll/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── models/
│   │   ├── routes/
│   │   └── types/
│   └── user-management/
│       ├── controllers/
│       ├── services/
│       ├── models/
│       ├── routes/
│       └── types/
```

## Database Standards

### 1. Naming Conventions
- **Tables**: snake_case, plural (e.g., `attendance_records`, `payroll_periods`)
- **Columns**: snake_case (e.g., `employee_id`, `created_at`)
- **Indexes**: `idx_tablename_columnname` (e.g., `idx_attendance_records_employee_id`)
- **Foreign Keys**: `fk_tablename_referencedtable` (e.g., `fk_attendance_records_employees`)

### 2. Database Design Principles
- **Normalization**: Follow 3NF (Third Normal Form) to avoid data redundancy
- **Primary Keys**: Use UUID for all primary keys
- **Timestamps**: Include `created_at` and `updated_at` for all tables
- **Soft Deletes**: Use `is_active` or `deleted_at` instead of hard deletes
- **Constraints**: Use database constraints for data integrity

### 3. Migration Standards
```sql
-- Migration naming: YYYYMMDD_HHMMSS_description.sql
-- Example: 20250115_143000_create_attendance_records_table.sql

-- Always include rollback
-- Up migration
CREATE TABLE attendance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    -- ... other columns
);

-- Down migration
DROP TABLE IF EXISTS attendance_records;
```

## API Design Standards

### 1. RESTful API Design
- **Resource-Based URLs**: Use nouns, not verbs
- **HTTP Methods**: GET, POST, PUT, DELETE for CRUD operations
- **Status Codes**: Use appropriate HTTP status codes
- **Consistent Response Format**: Standardize API responses

### 2. API Response Format
```typescript
// Success Response
{
  "success": true,
  "data": {
    // Response data
  },
  "message": "Operation completed successfully",
  "timestamp": "2025-01-15T14:30:00Z"
}

// Error Response
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": {
      "field": "email",
      "reason": "Email format is invalid"
    }
  },
  "timestamp": "2025-01-15T14:30:00Z"
}
```

### 3. API Versioning
- **URL Versioning**: `/api/v1/attendance`, `/api/v2/attendance`
- **Header Versioning**: `Accept: application/vnd.api+json;version=1`
- **Backward Compatibility**: Maintain backward compatibility for at least 2 versions

## Code Organization Standards

### 1. Service Layer Pattern
```typescript
// services/attendance/attendanceService.ts
export class AttendanceService {
  constructor(
    private attendanceModel: AttendanceModel,
    private hoursCalculator: HoursCalculator
  ) {}

  async clockIn(data: ClockInData): Promise<AttendanceSummary> {
    // Business logic here
  }

  async clockOut(data: ClockOutData): Promise<AttendanceSummary> {
    // Business logic here
  }
}
```

### 2. Repository Pattern
```typescript
// models/attendance/AttendanceModel.ts
export class AttendanceModel {
  async create(data: CreateAttendanceData): Promise<AttendanceRecord> {
    // Database operations
  }

  async findById(id: string): Promise<AttendanceRecord | null> {
    // Database operations
  }

  async update(id: string, data: UpdateAttendanceData): Promise<AttendanceRecord> {
    // Database operations
  }
}
```

### 3. Controller Pattern
```typescript
// controllers/attendance/attendanceController.ts
export class AttendanceController {
  constructor(private attendanceService: AttendanceService) {}

  async clockIn(req: Request, res: Response): Promise<void> {
    try {
      const result = await this.attendanceService.clockIn(req.body);
      res.status(200).json({
        success: true,
        data: result
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  }
}
```

## Error Handling Standards

### 1. Custom Error Classes
```typescript
// types/errors/CustomError.ts
export class ValidationError extends Error {
  constructor(message: string, public field?: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error {
  constructor(resource: string, id: string) {
    super(`${resource} with id ${id} not found`);
    this.name = 'NotFoundError';
  }
}
```

### 2. Global Error Handler
```typescript
// middleware/errorHandler.ts
export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (error instanceof ValidationError) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: error.message,
        field: error.field
      }
    });
  }

  // Log error for debugging
  console.error('Unhandled error:', error);
  
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred'
    }
  });
};
```

## Validation Standards

### 1. Input Validation
```typescript
// utils/validation/attendanceValidation.ts
import Joi from 'joi';

export const clockInSchema = Joi.object({
  employeeId: Joi.string().uuid().required(),
  timestamp: Joi.date().required(),
  qrCodeHash: Joi.string().optional()
});

export const validateClockIn = (data: any) => {
  const { error, value } = clockInSchema.validate(data);
  if (error) {
    throw new ValidationError(error.details[0].message);
  }
  return value;
};
```

### 2. Business Logic Validation
```typescript
// services/attendance/attendanceService.ts
async clockIn(data: ClockInData): Promise<AttendanceSummary> {
  // Validate input
  const validatedData = validateClockIn(data);
  
  // Check if employee exists
  const employee = await this.employeeModel.findById(validatedData.employeeId);
  if (!employee) {
    throw new NotFoundError('Employee', validatedData.employeeId);
  }
  
  // Check if already clocked in today
  const existingRecord = await this.attendanceModel.findByEmployeeAndDate(
    validatedData.employeeId,
    new Date()
  );
  
  if (existingRecord?.morningLoginTime) {
    throw new ValidationError('Employee already clocked in today');
  }
  
  // Proceed with clock in logic
  // ...
}
```

## Testing Standards

### 1. Unit Testing
```typescript
// tests/services/attendanceService.test.ts
describe('AttendanceService', () => {
  let attendanceService: AttendanceService;
  let mockAttendanceModel: jest.Mocked<AttendanceModel>;

  beforeEach(() => {
    mockAttendanceModel = createMockAttendanceModel();
    attendanceService = new AttendanceService(mockAttendanceModel);
  });

  describe('clockIn', () => {
    it('should successfully clock in employee', async () => {
      // Arrange
      const clockInData = {
        employeeId: '123e4567-e89b-12d3-a456-426614174000',
        timestamp: new Date('2025-01-15T08:00:00Z')
      };
      
      mockAttendanceModel.create.mockResolvedValue(mockAttendanceRecord);

      // Act
      const result = await attendanceService.clockIn(clockInData);

      // Assert
      expect(result).toBeDefined();
      expect(mockAttendanceModel.create).toHaveBeenCalledWith(expect.objectContaining({
        employeeId: clockInData.employeeId
      }));
    });
  });
});
```

### 2. Integration Testing
```typescript
// tests/integration/attendance.test.ts
describe('Attendance API Integration', () => {
  let app: Express;
  let testDb: Database;

  beforeAll(async () => {
    app = createTestApp();
    testDb = await createTestDatabase();
  });

  afterAll(async () => {
    await testDb.close();
  });

  describe('POST /api/v1/attendance/clock-in', () => {
    it('should create attendance record', async () => {
      const response = await request(app)
        .post('/api/v1/attendance/clock-in')
        .send({
          employeeId: '123e4567-e89b-12d3-a456-426614174000',
          timestamp: new Date().toISOString()
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
    });
  });
});
```

## Security Standards

### 1. Authentication & Authorization
```typescript
// middleware/auth.ts
export const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Access token required' }
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'Invalid token' }
    });
  }
};
```

### 2. Input Sanitization
```typescript
// middleware/sanitization.ts
import DOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

const window = new JSDOM('').window;
const purify = DOMPurify(window);

export const sanitizeInput = (req: Request, res: Response, next: NextFunction) => {
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }
  next();
};

const sanitizeObject = (obj: any): any => {
  if (typeof obj === 'string') {
    return purify.sanitize(obj);
  }
  if (Array.isArray(obj)) {
    return obj.map(sanitizeObject);
  }
  if (obj && typeof obj === 'object') {
    const sanitized: any = {};
    for (const key in obj) {
      sanitized[key] = sanitizeObject(obj[key]);
    }
    return sanitized;
  }
  return obj;
};
```

## Performance Standards

### 1. Database Optimization
```typescript
// Database indexes for performance
CREATE INDEX idx_attendance_records_employee_date 
ON attendance_records(employee_id, date);

CREATE INDEX idx_payroll_records_period_employee 
ON payroll_records(payroll_period_id, employee_id);

CREATE INDEX idx_leave_requests_employee_status 
ON leave_requests(employee_id, status);
```

### 2. Caching Strategy
```typescript
// services/cache/CacheService.ts
export class CacheService {
  private redis: Redis;

  constructor() {
    this.redis = new Redis(process.env.REDIS_URL!);
  }

  async get<T>(key: string): Promise<T | null> {
    const cached = await this.redis.get(key);
    return cached ? JSON.parse(cached) : null;
  }

  async set(key: string, value: any, ttl: number = 3600): Promise<void> {
    await this.redis.setex(key, ttl, JSON.stringify(value));
  }

  async invalidate(pattern: string): Promise<void> {
    const keys = await this.redis.keys(pattern);
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }
}
```

## Logging Standards

### 1. Structured Logging
```typescript
// utils/logger.ts
import winston from 'winston';

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

// Usage in services
export class AttendanceService {
  async clockIn(data: ClockInData): Promise<AttendanceSummary> {
    logger.info('Employee clock in attempt', {
      employeeId: data.employeeId,
      timestamp: data.timestamp,
      action: 'clock_in'
    });

    try {
      // Clock in logic
      logger.info('Employee clocked in successfully', {
        employeeId: data.employeeId,
        attendanceId: result.id
      });
      return result;
    } catch (error) {
      logger.error('Clock in failed', {
        employeeId: data.employeeId,
        error: error.message,
        stack: error.stack
      });
      throw error;
    }
  }
}
```

## Documentation Standards

### 1. Code Documentation
```typescript
/**
 * Calculates total worked hours for an employee in a given period
 * @param employeeId - UUID of the employee
 * @param startDate - Start date of the period
 * @param endDate - End date of the period
 * @returns Promise<number> - Total worked hours
 * @throws {NotFoundError} When employee is not found
 * @throws {ValidationError} When dates are invalid
 * @example
 * ```typescript
 * const hours = await attendanceService.calculateTotalHours(
 *   '123e4567-e89b-12d3-a456-426614174000',
 *   new Date('2025-01-01'),
 *   new Date('2025-01-31')
 * );
 * ```
 */
async calculateTotalHours(
  employeeId: string,
  startDate: Date,
  endDate: Date
): Promise<number> {
  // Implementation
}
```

### 2. API Documentation
```typescript
/**
 * @swagger
 * /api/v1/attendance/clock-in:
 *   post:
 *     summary: Clock in employee
 *     tags: [Attendance]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - employeeId
 *               - timestamp
 *             properties:
 *               employeeId:
 *                 type: string
 *                 format: uuid
 *                 example: "123e4567-e89b-12d3-a456-426614174000"
 *               timestamp:
 *                 type: string
 *                 format: date-time
 *                 example: "2025-01-15T08:00:00Z"
 *     responses:
 *       200:
 *         description: Successfully clocked in
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/AttendanceSummary'
 */
```

## Deployment Standards

### 1. Environment Configuration
```typescript
// config/environment.ts
export const config = {
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'payroll_system'
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h'
  },
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379'
  }
};
```

### 2. Docker Configuration
```dockerfile
# Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
```

## Monitoring and Observability

### 1. Health Checks
```typescript
// routes/health.ts
export const healthCheck = async (req: Request, res: Response) => {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    services: {
      database: await checkDatabaseConnection(),
      redis: await checkRedisConnection()
    }
  };

  res.status(200).json(health);
};
```

### 2. Metrics Collection
```typescript
// middleware/metrics.ts
import prometheus from 'prom-client';

const httpRequestDuration = new prometheus.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code']
});

export const metricsMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    httpRequestDuration
      .labels(req.method, req.route?.path || req.path, res.statusCode.toString())
      .observe(duration);
  });
  
  next();
};
```

This documentation provides comprehensive implementation standards that ensure the system is maintainable, scalable, and follows industry best practices. The standards cover everything from code organization to deployment, ensuring a professional and robust implementation.
