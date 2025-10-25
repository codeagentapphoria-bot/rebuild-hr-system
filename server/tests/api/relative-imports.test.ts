import request from 'supertest';
import app from '../../src/app';

describe('API Endpoints Tests with Relative Imports', () => {
  describe('Health Check', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('HR Management System API is healthy');
    });
  });

  describe('API Routes Structure', () => {
    it('should have auth routes', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({})
        .expect(400); // Expected to fail due to validation

      expect(response.body).toHaveProperty('success');
    });

    it('should have department routes', async () => {
      const response = await request(app)
        .get('/api/departments')
        .expect(401); // Expected to fail due to authentication

      expect(response.body.success).toBe(false);
    });

    it('should have employee routes', async () => {
      const response = await request(app)
        .get('/api/employees')
        .expect(401); // Expected to fail due to authentication

      expect(response.body.success).toBe(false);
    });

    it('should have attendance routes', async () => {
      const response = await request(app)
        .post('/api/attendance/clock-in')
        .send({})
        .expect(401); // Expected to fail due to authentication

      expect(response.body.success).toBe(false);
    });
  });

  describe('Error Handling', () => {
    it('should return 404 for non-existent routes', async () => {
      const response = await request(app)
        .get('/api/non-existent-route')
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });
});
