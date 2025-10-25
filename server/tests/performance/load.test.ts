import request from 'supertest';
import app from '../../src/app';

// Mock all external dependencies for performance testing
jest.mock('../../src/config/database/connection', () => ({
  query: jest.fn().mockResolvedValue({ rows: [] })
}));

jest.mock('../../src/services/auth/jwt.service', () => ({
  jwtService: {
    verifyAccessToken: jest.fn().mockReturnValue({
      success: true,
      data: { userId: 'test-user-id', role: 'employee' }
    }),
    extractTokenFromHeader: jest.fn().mockReturnValue('mock-token')
  }
}));

jest.mock('../../src/services/auth/password.service', () => ({
  passwordService: {
    comparePassword: jest.fn().mockResolvedValue(true),
    hashPassword: jest.fn().mockResolvedValue('hashed-password'),
    validatePasswordFormat: jest.fn().mockReturnValue({ isValid: true, errors: [] })
  }
}));

jest.mock('../../src/services/auth/user.service', () => {
  const mockUserService = {
    getUserProfile: jest.fn().mockResolvedValue({
      success: true,
      data: {
        id: 'test-user-id',
        email: 'test@example.com',
        full_name: 'Test User',
        role: 'employee',
        is_active: true
      }
    }),
    authenticateUser: jest.fn().mockResolvedValue({
      success: true,
      data: {
        id: 'test-user-id',
        email: 'test@example.com',
        full_name: 'Test User',
        role: 'employee',
        is_active: true
      }
    })
  };
  
  return {
    userService: mockUserService
  };
});

describe('Performance Tests', () => {
  const testDuration = 5000; // 5 seconds
  const concurrentUsers = 10;
  const requestsPerUser = 5;

  describe('Health Check Performance', () => {
    it('should handle multiple concurrent health checks', async () => {
      const startTime = Date.now();
      const promises: any[] = [];

      // Create multiple concurrent requests
      for (let i = 0; i < concurrentUsers; i++) {
        promises.push(
          request(app)
            .get('/health')
            .expect(200)
        );
      }

      const results = await Promise.all(promises) as any[];
      const endTime = Date.now();
      const totalTime = endTime - startTime;

      // Verify all requests succeeded
      results.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
      });

      // Performance assertion: should complete within reasonable time
      expect(totalTime).toBeLessThan(1000); // Should complete within 1 second
      
      console.log(`Health check performance: ${concurrentUsers} concurrent requests completed in ${totalTime}ms`);
    });
  });

  describe('Authentication Performance', () => {
    it('should handle multiple concurrent login attempts', async () => {
      const startTime = Date.now();
      const promises: any[] = [];

      const loginData = {
        email: 'test@example.com',
        password: 'password123'
      };

      // Create multiple concurrent login requests
      for (let i = 0; i < concurrentUsers; i++) {
        promises.push(
          request(app)
            .post('/api/auth/login')
            .send(loginData)
        );
      }

      const results = await Promise.allSettled(promises);
      const endTime = Date.now();
      const totalTime = endTime - startTime;

      // Count successful and failed requests
      const successful = results.filter(result => 
        result.status === 'fulfilled' && result.value.status === 200
      ).length;
      
      const failed = results.length - successful;

      console.log(`Login performance: ${successful} successful, ${failed} failed in ${totalTime}ms`);
      
      // Performance assertion: should complete within reasonable time
      expect(totalTime).toBeLessThan(2000); // Should complete within 2 seconds
    });

    it('should handle multiple concurrent profile requests', async () => {
      const startTime = Date.now();
      const promises: any[] = [];

      // Create multiple concurrent profile requests
      for (let i = 0; i < concurrentUsers; i++) {
        promises.push(
          request(app)
            .get('/api/auth/profile')
            .set('Authorization', 'Bearer mock-token')
        );
      }

      const results = await Promise.allSettled(promises);
      const endTime = Date.now();
      const totalTime = endTime - startTime;

      // Count successful and failed requests
      const successful = results.filter(result => 
        result.status === 'fulfilled' && result.value.status === 200
      ).length;

      console.log(`Profile performance: ${successful} successful requests in ${totalTime}ms`);
      
      // Performance assertion: should complete within reasonable time
      expect(totalTime).toBeLessThan(1500); // Should complete within 1.5 seconds
    });
  });

  describe('Attendance Performance', () => {
    it('should handle multiple concurrent clock-in requests', async () => {
      const startTime = Date.now();
      const promises: any[] = [];

      const clockInData = {
        session: 'morning',
        timestamp: '2025-01-15T08:00:00Z'
      };

      // Create multiple concurrent clock-in requests
      for (let i = 0; i < concurrentUsers; i++) {
        promises.push(
          request(app)
            .post('/api/attendance/clock-in')
            .set('Authorization', 'Bearer mock-token')
            .send(clockInData)
        );
      }

      const results = await Promise.allSettled(promises);
      const endTime = Date.now();
      const totalTime = endTime - startTime;

      // Count successful and failed requests
      const successful = results.filter(result => 
        result.status === 'fulfilled' && (result.value.status === 200 || result.value.status === 201)
      ).length;

      console.log(`Clock-in performance: ${successful} successful requests in ${totalTime}ms`);
      
      // Performance assertion: should complete within reasonable time
      expect(totalTime).toBeLessThan(2000); // Should complete within 2 seconds
    });

    it('should handle multiple concurrent attendance record requests', async () => {
      const startTime = Date.now();
      const promises: any[] = [];

      // Create multiple concurrent attendance record requests
      for (let i = 0; i < concurrentUsers; i++) {
        promises.push(
          request(app)
            .get('/api/attendance/records')
            .set('Authorization', 'Bearer mock-token')
            .query({ startDate: '2025-01-01', endDate: '2025-01-31' })
        );
      }

      const results = await Promise.allSettled(promises);
      const endTime = Date.now();
      const totalTime = endTime - startTime;

      // Count successful and failed requests
      const successful = results.filter(result => 
        result.status === 'fulfilled' && result.value.status === 200
      ).length;

      console.log(`Attendance records performance: ${successful} successful requests in ${totalTime}ms`);
      
      // Performance assertion: should complete within reasonable time
      expect(totalTime).toBeLessThan(2000); // Should complete within 2 seconds
    });
  });

  describe('Database Query Performance', () => {
    it('should handle multiple concurrent database queries', async () => {
      const startTime = Date.now();
      const promises: any[] = [];

      // Simulate multiple concurrent database operations
      for (let i = 0; i < concurrentUsers; i++) {
        promises.push(
          request(app)
            .get('/api/departments')
            .set('Authorization', 'Bearer mock-token')
        );
      }

      const results = await Promise.allSettled(promises);
      const endTime = Date.now();
      const totalTime = endTime - startTime;

      // Count successful and failed requests
      const successful = results.filter(result => 
        result.status === 'fulfilled' && result.value.status === 200
      ).length;

      console.log(`Database query performance: ${successful} successful requests in ${totalTime}ms`);
      
      // Performance assertion: should complete within reasonable time
      expect(totalTime).toBeLessThan(1500); // Should complete within 1.5 seconds
    });
  });

  describe('Memory Usage', () => {
    it('should not have significant memory leaks', async () => {
      const initialMemory = process.memoryUsage();
      
      // Perform multiple operations
      const promises: any[] = [];
      for (let i = 0; i < 50; i++) {
        promises.push(
          request(app)
            .get('/health')
            .expect(200)
        );
      }
      
      await Promise.all(promises);
      
      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }
      
      const finalMemory = process.memoryUsage();
      const memoryIncrease = finalMemory.heapUsed - initialMemory.heapUsed;
      
      console.log(`Memory usage: Initial ${Math.round(initialMemory.heapUsed / 1024 / 1024)}MB, Final ${Math.round(finalMemory.heapUsed / 1024 / 1024)}MB, Increase ${Math.round(memoryIncrease / 1024 / 1024)}MB`);
      
      // Memory assertion: increase should be reasonable (less than 10MB)
      expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024); // 10MB
    });
  });

  describe('Response Time Consistency', () => {
    it('should maintain consistent response times', async () => {
      const responseTimes: number[] = [];
      
      // Make multiple requests and measure response times
      for (let i = 0; i < 20; i++) {
        const startTime = Date.now();
        await request(app)
          .get('/health')
          .expect(200);
        const endTime = Date.now();
        responseTimes.push(endTime - startTime);
      }
      
      // Calculate statistics
      const avgResponseTime = responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
      const maxResponseTime = Math.max(...responseTimes);
      const minResponseTime = Math.min(...responseTimes);
      
      console.log(`Response time stats: Avg ${avgResponseTime.toFixed(2)}ms, Min ${minResponseTime}ms, Max ${maxResponseTime}ms`);
      
      // Performance assertions
      expect(avgResponseTime).toBeLessThan(100); // Average should be under 100ms
      expect(maxResponseTime).toBeLessThan(500); // Max should be under 500ms
    });
  });

  describe('Concurrent User Simulation', () => {
    it('should handle realistic user load', async () => {
      const startTime = Date.now();
      const promises: any[] = [];

      // Simulate realistic user behavior with different endpoints
      for (let i = 0; i < concurrentUsers; i++) {
        // Mix of different operations
        if (i % 3 === 0) {
          // Health checks
          promises.push(request(app).get('/health'));
        } else if (i % 3 === 1) {
          // Authentication
          promises.push(
            request(app)
              .post('/api/auth/login')
              .send({ email: 'test@example.com', password: 'password123' })
          );
        } else {
          // Protected endpoints
          promises.push(
            request(app)
              .get('/api/auth/profile')
              .set('Authorization', 'Bearer mock-token')
          );
        }
      }

      const results = await Promise.allSettled(promises);
      const endTime = Date.now();
      const totalTime = endTime - startTime;

      // Count successful requests
      const successful = results.filter(result => 
        result.status === 'fulfilled' && 
        (result.value.status === 200 || result.value.status === 201)
      ).length;

      console.log(`Realistic load test: ${successful}/${concurrentUsers} successful requests in ${totalTime}ms`);
      
      // Performance assertion: should handle most requests successfully
      expect(successful).toBeGreaterThan(concurrentUsers * 0.8); // At least 80% success rate
      expect(totalTime).toBeLessThan(3000); // Should complete within 3 seconds
    });
  });
});
