import { config } from 'dotenv';

// Load environment variables for testing
config({ path: '.env.test' });

// Mock console methods to reduce noise during testing
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

// Global test timeout
jest.setTimeout(10000);

// Mock database connection for unit tests
jest.mock('@/config/database/connection', () => ({
  query: jest.fn(),
  connect: jest.fn(),
  disconnect: jest.fn(),
}));

// Mock external services
jest.mock('nodemailer', () => ({
  createTransport: jest.fn(() => ({
    sendMail: jest.fn().mockResolvedValue({ messageId: 'test-message-id' }),
  })),
}));

jest.mock('qrcode', () => ({
  toDataURL: jest.fn().mockResolvedValue('data:image/png;base64,test-qr-code'),
}));

jest.mock('pdfkit', () => {
  const mockPDF = {
    pipe: jest.fn(),
    end: jest.fn(),
    text: jest.fn(),
    font: jest.fn(),
    fontSize: jest.fn(),
    rect: jest.fn(),
    fill: jest.fn(),
    image: jest.fn(),
    save: jest.fn(),
    restore: jest.fn(),
    addPage: jest.fn(),
  };
  return jest.fn(() => mockPDF);
});

// Mock Redis
jest.mock('ioredis', () => {
  return jest.fn().mockImplementation(() => ({
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    expire: jest.fn(),
    quit: jest.fn(),
  }));
});

// Mock JWT
jest.mock('jsonwebtoken', () => ({
  sign: jest.fn().mockReturnValue('mock-jwt-token'),
  verify: jest.fn().mockReturnValue({ userId: 'test-user-id', role: 'employee' }),
}));

// Mock bcrypt
jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hashed-password'),
  compare: jest.fn().mockResolvedValue(true),
}));

// Mock uuid
jest.mock('uuid', () => ({
  v4: jest.fn().mockReturnValue('mock-uuid'),
}));

// Mock moment
jest.mock('moment', () => {
  const actualMoment = jest.requireActual('moment');
  return {
    ...actualMoment,
    default: jest.fn(() => actualMoment('2025-01-15T08:00:00Z')),
  };
});

// Global test utilities
declare global {
  var testUtils: {
    createMockUser: () => any;
    createMockDepartment: () => any;
    createMockEmployee: () => any;
    createMockAttendance: () => any;
  };
}

global.testUtils = {
  createMockUser: () => ({
    id: 'test-user-id',
    email: 'test@example.com',
    full_name: 'Test User',
    role: 'employee',
    department_id: 'test-department-id',
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
  }),
  
  createMockDepartment: () => ({
    id: 'test-department-id',
    name: 'Test Department',
    description: 'Test Department Description',
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
  }),
  
  createMockEmployee: () => ({
    id: 'test-employee-id',
    employee_id: 'EMP-2025-0000001',
    user_id: 'test-user-id',
    department_id: 'test-department-id',
    position: 'Software Developer',
    hire_date: new Date('2025-01-01'),
    salary: 50000,
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
  }),
  
  createMockAttendance: () => ({
    id: 'test-attendance-id',
    employee_id: 'test-employee-id',
    date: new Date('2025-01-15'),
    morning_login_time: new Date('2025-01-15T08:00:00Z'),
    morning_logout_time: new Date('2025-01-15T12:00:00Z'),
    afternoon_login_time: new Date('2025-01-15T13:00:00Z'),
    afternoon_logout_time: new Date('2025-01-15T17:00:00Z'),
    total_hours: 8,
    overtime_hours: 0,
    is_late: false,
    late_minutes: 0,
    created_at: new Date(),
    updated_at: new Date(),
  }),
};

// Clean up after each test
afterEach(() => {
  jest.clearAllMocks();
});

// Clean up after all tests
afterAll(() => {
  jest.restoreAllMocks();
});
