// Exercita os ramos do server.js (health check, CORS, error handler)
// mockando pool do BD e Redis para não depender de serviços externos.
jest.mock('../../config/database', () => ({ query: jest.fn() }));
jest.mock('../../config/redis', () => ({ isReady: false, ping: jest.fn(), connect: jest.fn() }));
jest.mock('../../routes', () => {
  const express = require('express');
  const r = express.Router();
  // Rota que lança erro para exercitar o error handler central
  r.get('/boom', () => { throw Object.assign(new Error('falha proposital'), { status: 500 }); });
  return r;
});

const request = require('supertest');
const pool = require('../../config/database');
const redis = require('../../config/redis');
const app = require('../../server');

beforeEach(() => {
  jest.clearAllMocks();
  redis.isReady = false;
});

describe('server - GET /health', () => {
  test('retorna 200 OK quando o BD responde', async () => {
    pool.query.mockResolvedValue({ rows: [{ '?column?': 1 }] });
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('OK');
    expect(res.body.checks.db).toBe('ok');
  });

  test('retorna 503 DEGRADED quando o BD falha', async () => {
    pool.query.mockRejectedValue(new Error('connection refused'));
    const res = await request(app).get('/health');
    expect(res.status).toBe(503);
    expect(res.body.status).toBe('DEGRADED');
    expect(res.body.checks.db).toBe('error');
  });

  test('reporta redis ok quando isReady e ping respondem', async () => {
    pool.query.mockResolvedValue({ rows: [] });
    redis.isReady = true;
    redis.ping.mockResolvedValue('PONG');
    const res = await request(app).get('/health');
    expect(res.body.checks.redis).toBe('ok');
  });

  test('reporta redis unavailable quando ping lança', async () => {
    pool.query.mockResolvedValue({ rows: [] });
    redis.isReady = true;
    redis.ping.mockRejectedValue(new Error('redis down'));
    const res = await request(app).get('/health');
    expect(res.body.checks.redis).toBe('unavailable');
  });
});

describe('server - error handler', () => {
  test('rota que lança erro cai no handler central com status do erro', async () => {
    const res = await request(app).get('/api/boom');
    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty('error', 'falha proposital');
  });
});

describe('server - CORS', () => {
  test('bloqueia origem não permitida', async () => {
    const res = await request(app).get('/api').set('Origin', 'http://malicioso.com');
    // O middleware de CORS rejeita a origem -> erro tratado pelo handler central
    expect(res.status).toBeGreaterThanOrEqual(400);
  });

  test('permite requisição sem header Origin', async () => {
    const res = await request(app).get('/api');
    expect(res.status).toBe(200);
  });
});
