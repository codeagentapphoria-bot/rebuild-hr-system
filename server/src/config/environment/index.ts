import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env file
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

/**
 * Environment Configuration
 * 
 * This module centralizes all environment variable handling and provides
 * type-safe access to configuration values with proper validation.
 */

// Environment validation
const requiredEnvVars = [
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
  'JWT_SECRET',
  'SMTP_HOST',
  'SMTP_USER',
  'SMTP_PASS',
];

// Validate required environment variables
const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
if (missingVars.length > 0) {
  throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
}

// Database configuration
const database = {
  host: process.env.DB_HOST!,
  port: parseInt(process.env.DB_PORT || '5432', 10),
  name: process.env.DB_NAME!,
  user: process.env.DB_USER!,
  password: process.env.DB_PASSWORD!,
  ssl: process.env.DB_SSL === 'true',
  pool: {
    min: parseInt(process.env.DB_POOL_MIN || '2', 10),
    max: parseInt(process.env.DB_POOL_MAX || '10', 10),
    idleTimeout: parseInt(process.env.DB_POOL_IDLE_TIMEOUT || '30000', 10),
  },
};

// Server configuration
const server = {
  port: parseInt(process.env.PORT || '3000', 10),
  host: process.env.HOST || '192.168.1.45',
  nodeEnv: process.env.NODE_ENV || 'development',
  timezone: process.env.TIMEZONE || 'Asia/Manila',
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://192.168.1.45:5173',
    credentials: process.env.CORS_CREDENTIALS === 'true',
    methods: process.env.CORS_METHODS?.split(',') || ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    headers: process.env.CORS_HEADERS?.split(',') || ['Content-Type', 'Authorization', 'X-Requested-With'],
  },
};

// Authentication configuration
const auth = {
  jwt: {
    secret: process.env.JWT_SECRET!,
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  bcrypt: {
    rounds: parseInt(process.env.BCRYPT_ROUNDS || '12', 10),
  },
  session: {
    secret: process.env.SESSION_SECRET || process.env.JWT_SECRET!,
    cookieMaxAge: parseInt(process.env.SESSION_COOKIE_MAX_AGE || '86400000', 10),
  },
};

// Email configuration
const email = {
  smtp: {
    host: process.env.SMTP_HOST!,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER!,
    pass: process.env.SMTP_PASS!,
  },
  from: {
    name: process.env.EMAIL_FROM_NAME || 'HR Management System',
    address: process.env.EMAIL_FROM_ADDRESS || 'noreply@yourcompany.com',
  },
};

// File upload configuration
const upload = {
  maxSize: parseInt(process.env.UPLOAD_MAX_SIZE || '10485760', 10), // 10MB
  allowedTypes: process.env.UPLOAD_ALLOWED_TYPES?.split(',') || ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'],
  path: process.env.UPLOAD_PATH || './uploads',
  idCard: {
    templatePath: process.env.ID_CARD_TEMPLATE_PATH || './templates/id-cards',
    outputPath: process.env.ID_CARD_OUTPUT_PATH || './uploads/id-cards',
    qrCodeSize: parseInt(process.env.QR_CODE_SIZE || '200', 10),
  },
};

// Payroll configuration
const payroll = {
  autoGenerate: process.env.PAYROLL_AUTO_GENERATE === 'true',
  generationTime: process.env.PAYROLL_GENERATION_TIME || '18:00',
  cutoffDay: process.env.PAYROLL_CUTOFF_DAY || 'last_day_of_month',
  pdf: {
    outputPath: process.env.PDF_OUTPUT_PATH || './uploads/payroll',
    templatePath: process.env.PDF_TEMPLATE_PATH || './templates/paystubs',
  },
};

// Attendance configuration
const attendance = {
  workHours: {
    start: process.env.WORK_START_TIME || '08:00',
    end: process.env.WORK_END_TIME || '17:00',
    morningStart: process.env.MORNING_SESSION_START || '08:00',
    morningEnd: process.env.MORNING_SESSION_END || '12:00',
    afternoonStart: process.env.AFTERNOON_SESSION_START || '13:00',
    afternoonEnd: process.env.AFTERNOON_SESSION_END || '17:00',
    breakStart: process.env.BREAK_TIME_START || '12:00',
    breakEnd: process.env.BREAK_TIME_END || '13:00',
  },
  gracePeriod: {
    minutes: parseInt(process.env.GRACE_PERIOD_MINUTES || '15', 10),
    lateDeductionPerHour: parseInt(process.env.LATE_DEDUCTION_PER_HOUR || '1', 10),
  },
  timeCorrection: {
    windowDays: parseInt(process.env.TIME_CORRECTION_WINDOW_DAYS || '7', 10),
    maxPerMonth: parseInt(process.env.TIME_CORRECTION_MAX_PER_MONTH || '10', 10),
  },
};

// Leave configuration
const leave = {
  vacationDaysPerYear: parseInt(process.env.LEAVE_VACATION_DAYS_PER_YEAR || '15', 10),
  sickDaysPerYear: parseInt(process.env.LEAVE_SICK_DAYS_PER_YEAR || '10', 10),
  emergencyDaysPerYear: parseInt(process.env.LEAVE_EMERGENCY_DAYS_PER_YEAR || '5', 10),
  maternityDays: parseInt(process.env.LEAVE_MATERNITY_DAYS || '105', 10),
  paternityDays: parseInt(process.env.LEAVE_PATERNITY_DAYS || '7', 10),
  autoApproveDays: parseInt(process.env.LEAVE_AUTO_APPROVE_DAYS || '1', 10),
  requireDocumentationDays: parseInt(process.env.LEAVE_REQUIRE_DOCUMENTATION_DAYS || '3', 10),
};

// Benefits configuration
const benefits = {
  default: {
    peraAmount: parseFloat(process.env.DEFAULT_PERA_AMOUNT || '2000'),
    transportationAllowance: parseFloat(process.env.DEFAULT_TRANSPORTATION_ALLOWANCE || '1000'),
    hazardPay: parseFloat(process.env.DEFAULT_HAZARD_PAY || '500'),
  },
  categories: {
    allowances: process.env.BENEFITS_ALLOWANCES?.split(',') || ['PERA', 'Transportation', 'Hazard Pay'],
    bonuses: process.env.BENEFITS_BONUSES?.split(',') || ['Christmas', 'Performance', 'Year-end'],
    insurance: process.env.BENEFITS_INSURANCE?.split(',') || ['Health', 'Life', 'Accident'],
    perks: process.env.BENEFITS_PERKS?.split(',') || ['Gym', 'Company Car', 'Phone'],
  },
};

// Deductions configuration
const deductions = {
  default: {
    sssContribution: parseFloat(process.env.DEFAULT_SSS_CONTRIBUTION || '0.045'),
    philhealthContribution: parseFloat(process.env.DEFAULT_PHILHEALTH_CONTRIBUTION || '0.03'),
    hdmfContribution: parseFloat(process.env.DEFAULT_HDMF_CONTRIBUTION || '0.02'),
    taxRate: parseFloat(process.env.DEFAULT_TAX_RATE || '0.20'),
  },
  categories: {
    gisLoans: process.env.DEDUCTIONS_GIS_LOANS?.split(',') || ['CONSOL', 'EML', 'EAL', 'Policy'],
    hdmfLoans: process.env.DEDUCTIONS_HDMF_LOANS?.split(',') || ['MPL', 'CAL', 'MP2'],
    bankLoans: process.env.DEDUCTIONS_BANK_LOANS?.split(',') || ['LBP', 'DBP', 'CSB', 'LMPC', 'UCPB'],
  },
};

// Notification configuration
const notifications = {
  email: {
    leaveRequests: process.env.NOTIFY_LEAVE_REQUESTS === 'true',
    attendanceIssues: process.env.NOTIFY_ATTENDANCE_ISSUES === 'true',
    payrollGeneration: process.env.NOTIFY_PAYROLL_GENERATION === 'true',
    timeCorrections: process.env.NOTIFY_TIME_CORRECTIONS === 'true',
  },
  push: {
    enabled: process.env.PUSH_NOTIFICATIONS_ENABLED === 'true',
    fcmServerKey: process.env.FCM_SERVER_KEY,
  },
};

// Logging configuration
const logging = {
  level: process.env.LOG_LEVEL || 'info',
  filePath: process.env.LOG_FILE_PATH || './logs',
  maxSize: process.env.LOG_MAX_SIZE || '10m',
  maxFiles: parseInt(process.env.LOG_MAX_FILES || '5', 10),
  audit: {
    enabled: process.env.AUDIT_LOG_ENABLED === 'true',
    retentionDays: parseInt(process.env.AUDIT_LOG_RETENTION_DAYS || '365', 10),
  },
};

// Rate limiting configuration
const rateLimit = {
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes
  maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  skipSuccessfulRequests: process.env.RATE_LIMIT_SKIP_SUCCESSFUL_REQUESTS === 'true',
};

// Cache configuration
const cache = {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0', 10),
  },
  ttl: parseInt(process.env.CACHE_TTL || '3600', 10), // 1 hour
};

// Health check configuration
const healthCheck = {
  enabled: process.env.HEALTH_CHECK_ENABLED === 'true',
  interval: parseInt(process.env.HEALTH_CHECK_INTERVAL || '30000', 10),
  metrics: {
    enabled: process.env.METRICS_ENABLED === 'true',
    port: parseInt(process.env.METRICS_PORT || '9090', 10),
  },
};

// Development configuration
const development = {
  debugMode: process.env.DEBUG_MODE === 'true',
  verboseLogging: process.env.VERBOSE_LOGGING === 'true',
  mockEmailService: process.env.MOCK_EMAIL_SERVICE === 'true',
  mockSmsService: process.env.MOCK_SMS_SERVICE === 'true',
};

// External services configuration
const externalServices = {
  googleMaps: {
    apiKey: process.env.GOOGLE_MAPS_API_KEY,
  },
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID,
    authToken: process.env.TWILIO_AUTH_TOKEN,
    phoneNumber: process.env.TWILIO_PHONE_NUMBER,
  },
};

// Backup configuration
const backup = {
  enabled: process.env.BACKUP_ENABLED === 'true',
  schedule: process.env.BACKUP_SCHEDULE || '0 2 * * *', // Daily at 2 AM
  retentionDays: parseInt(process.env.BACKUP_RETENTION_DAYS || '30', 10),
  path: process.env.BACKUP_PATH || './backups',
};

// Security configuration
const security = {
  helmet: {
    enabled: process.env.HELMET_ENABLED === 'true',
    cspEnabled: process.env.HELMET_CSP_ENABLED === 'true',
  },
  validation: {
    strictMode: process.env.VALIDATION_STRICT_MODE === 'true',
    sanitizeInput: process.env.SANITIZE_INPUT === 'true',
  },
};

// API configuration
const api = {
  version: process.env.API_VERSION || 'v1',
  prefix: process.env.API_PREFIX || '/api',
  docs: {
    enabled: process.env.API_DOCS_ENABLED === 'true',
    path: process.env.API_DOCS_PATH || '/docs',
  },
  pagination: {
    defaultPageSize: parseInt(process.env.DEFAULT_PAGE_SIZE || '20', 10),
    maxPageSize: parseInt(process.env.MAX_PAGE_SIZE || '100', 10),
  },
};

// Feature flags
const features = {
  kioskMode: process.env.FEATURE_KIOSK_MODE === 'true',
  qrCodeAttendance: process.env.FEATURE_QR_CODE_ATTENDANCE === 'true',
  faceRecognition: process.env.FEATURE_FACE_RECOGNITION === 'true',
  mobileApp: process.env.FEATURE_MOBILE_APP === 'true',
  advancedReporting: process.env.FEATURE_ADVANCED_REPORTING === 'true',
  bulkOperations: process.env.FEATURE_BULK_OPERATIONS === 'true',
};

// Integration settings
const integration = {
  accountingSystem: process.env.INTEGRATE_ACCOUNTING_SYSTEM === 'true',
  hrisSystem: process.env.INTEGRATE_HRIS_SYSTEM === 'true',
  timeClockSystem: process.env.INTEGRATE_TIME_CLOCK_SYSTEM === 'true',
};

// Compliance configuration
const compliance = {
  gdprCompliance: process.env.GDPR_COMPLIANCE === 'true',
  dataRetentionDays: parseInt(process.env.DATA_RETENTION_DAYS || '2555', 10), // 7 years
  auditTrailEnabled: process.env.AUDIT_TRAIL_ENABLED === 'true',
  privacyMode: process.env.PRIVACY_MODE === 'true',
};

// Performance configuration
const performance = {
  compressionEnabled: process.env.COMPRESSION_ENABLED === 'true',
  cachingEnabled: process.env.CACHING_ENABLED === 'true',
  queryOptimization: process.env.QUERY_OPTIMIZATION === 'true',
  connectionPooling: process.env.CONNECTION_POOLING === 'true',
};

// Kiosk photo configuration
const kioskPhoto = {
  autoCleanup: process.env.KIOSK_PHOTO_AUTO_CLEANUP === 'true',
  cleanupTime: process.env.KIOSK_PHOTO_CLEANUP_TIME || '18:00',
  retentionDays: parseInt(process.env.KIOSK_PHOTO_RETENTION_DAYS || '30', 10),
};

// Test configuration
const test = {
  database: {
    name: process.env.TEST_DB_NAME || 'hr_management_system_test',
    host: process.env.TEST_DB_HOST || 'localhost',
    port: parseInt(process.env.TEST_DB_PORT || '5432', 10),
    user: process.env.TEST_DB_USER || 'hr_admin',
    password: process.env.TEST_DB_PASSWORD || 'your_secure_password_here',
  },
  timeout: parseInt(process.env.TEST_TIMEOUT || '30000', 10),
  parallel: process.env.TEST_PARALLEL === 'true',
  coverageThreshold: parseInt(process.env.TEST_COVERAGE_THRESHOLD || '80', 10),
};

// Main configuration object
export const config = {
  database,
  server,
  auth,
  email,
  upload,
  payroll,
  attendance,
  leave,
  benefits,
  deductions,
  notifications,
  logging,
  rateLimit,
  cache,
  healthCheck,
  development,
  externalServices,
  backup,
  security,
  api,
  features,
  integration,
  compliance,
  performance,
  kioskPhoto,
  test,
};

// Export individual configurations for convenience
export {
  database,
  server,
  auth,
  email,
  upload,
  payroll,
  attendance,
  leave,
  benefits,
  deductions,
  notifications,
  logging,
  rateLimit,
  cache,
  healthCheck,
  development,
  externalServices,
  backup,
  security,
  api,
  features,
  integration,
  compliance,
  performance,
  kioskPhoto,
  test,
};

export default config;
