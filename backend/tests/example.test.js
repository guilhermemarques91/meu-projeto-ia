const request = require('supertest');
const app = require('../server');

describe('ERP System API', () => {
  describe('GET /', () => {
    it('should return backend info', async () => {
      const res = await request(app).get('/');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('message', 'ERP System Backend');
      expect(res.body).toHaveProperty('api');
      expect(res.body).toHaveProperty('health');
    });
  });

  describe('GET /health', () => {
    it('should return status OK', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('status', 'OK');
      expect(res.body).toHaveProperty('timestamp');
      expect(res.body).toHaveProperty('uptime');
    });
  });

  describe('GET /api', () => {
    it('should return API info', async () => {
      const res = await request(app).get('/api');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('message', 'ERP System API');
      expect(res.body).toHaveProperty('version', '1.0.0');
      expect(res.body).toHaveProperty('status', 'Running');
    });
  });

  describe('GET /rota-inexistente', () => {
    it('should return 404 for unknown routes', async () => {
      const res = await request(app).get('/rota-inexistente');
      expect(res.status).toBe(404);
      expect(res.body).toHaveProperty('error', 'Route not found');
      expect(res.body).toHaveProperty('path', '/rota-inexistente');
      expect(res.body).toHaveProperty('method', 'GET');
    });
  });
});
