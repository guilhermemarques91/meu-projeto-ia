process.env.JWT_SECRET = 'test-secret';

jest.mock('../../config/redis', () => ({ isReady: false, get: jest.fn() }));
jest.mock('../../models/audit.model', () => ({ log: jest.fn() }));

const jwt = require('jsonwebtoken');
const redis = require('../../config/redis');
const AuditModel = require('../../models/audit.model');

const authMiddleware = require('../../middleware/auth');
const authorize = require('../../middleware/authorize');
const auditMiddleware = require('../../middleware/audit');
const validateEnv = require('../../config/validateEnv');

function mockRes() {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}

beforeEach(() => {
  jest.clearAllMocks();
  redis.isReady = false;
});

// ── authMiddleware ───────────────────────────────────────────────────────────
describe('authMiddleware', () => {
  test('rejeita 401 sem header Authorization', async () => {
    const res = mockRes();
    await authMiddleware({ headers: {} }, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test('rejeita 401 com header sem prefixo Bearer', async () => {
    const res = mockRes();
    await authMiddleware({ headers: { authorization: 'Basic abc' } }, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test('rejeita 401 com token inválido', async () => {
    const res = mockRes();
    await authMiddleware({ headers: { authorization: 'Bearer token-falso' } }, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test('aceita token válido e popula req.user', async () => {
    const token = jwt.sign({ id: 'u1', perfil: 'admin' }, process.env.JWT_SECRET);
    const req = { headers: { authorization: `Bearer ${token}` } };
    const nextFn = jest.fn();
    await authMiddleware(req, mockRes(), nextFn);
    expect(req.user.id).toBe('u1');
    expect(nextFn).toHaveBeenCalled();
  });

  test('rejeita 401 quando token está na blacklist do Redis', async () => {
    redis.isReady = true;
    redis.get.mockResolvedValue('1');
    const token = jwt.sign({ id: 'u1' }, process.env.JWT_SECRET);
    const res = mockRes();
    await authMiddleware({ headers: { authorization: `Bearer ${token}` } }, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Token revogado' });
  });

  test('continua quando Redis está pronto mas token não está na blacklist', async () => {
    redis.isReady = true;
    redis.get.mockResolvedValue(null);
    const token = jwt.sign({ id: 'u1' }, process.env.JWT_SECRET);
    const nextFn = jest.fn();
    await authMiddleware({ headers: { authorization: `Bearer ${token}` } }, mockRes(), nextFn);
    expect(nextFn).toHaveBeenCalled();
  });

  test('continua quando consulta ao Redis lança erro', async () => {
    redis.isReady = true;
    redis.get.mockRejectedValue(new Error('Redis down'));
    const token = jwt.sign({ id: 'u1' }, process.env.JWT_SECRET);
    const nextFn = jest.fn();
    await authMiddleware({ headers: { authorization: `Bearer ${token}` } }, mockRes(), nextFn);
    expect(nextFn).toHaveBeenCalled();
  });
});

// ── authorize ────────────────────────────────────────────────────────────────
describe('authorize', () => {
  test('rejeita 401 quando req.user ausente', () => {
    const res = mockRes();
    authorize(['admin'])({}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test('rejeita 403 quando perfil não está na lista', () => {
    const res = mockRes();
    authorize(['admin'])({ user: { perfil: 'operador' } }, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(403);
  });

  test('permite quando perfil está autorizado', () => {
    const nextFn = jest.fn();
    authorize(['admin'])({ user: { perfil: 'admin' } }, mockRes(), nextFn);
    expect(nextFn).toHaveBeenCalled();
  });

  test('permite qualquer usuário autenticado quando lista de roles é vazia', () => {
    const nextFn = jest.fn();
    authorize()({ user: { perfil: 'operador' } }, mockRes(), nextFn);
    expect(nextFn).toHaveBeenCalled();
  });
});

// ── auditMiddleware ──────────────────────────────────────────────────────────
describe('auditMiddleware', () => {
  function fakeRes() {
    const listeners = {};
    return {
      statusCode: 200,
      on: (evt, cb) => { listeners[evt] = cb; },
      emit: (evt) => listeners[evt]?.(),
    };
  }

  test('grava audit log em resposta de sucesso', () => {
    AuditModel.log.mockResolvedValue();
    const res = fakeRes();
    const nextFn = jest.fn();
    auditMiddleware('CREATE', 'product')({ user: { id: 'u1' }, params: { id: 'p1' }, ip: '1.1.1.1' }, res, nextFn);
    expect(nextFn).toHaveBeenCalled();
    res.emit('finish');
    expect(AuditModel.log).toHaveBeenCalledWith(expect.objectContaining({ action: 'CREATE', entity: 'product' }));
  });

  test('não grava audit log quando statusCode >= 400', () => {
    const res = fakeRes();
    res.statusCode = 404;
    auditMiddleware('CREATE', 'product')({ params: {} }, res, jest.fn());
    res.emit('finish');
    expect(AuditModel.log).not.toHaveBeenCalled();
  });
});

// ── validateEnv ──────────────────────────────────────────────────────────────
describe('validateEnv', () => {
  const originalEnv = { ...process.env };
  afterEach(() => { process.env = { ...originalEnv }; });

  test('executa sem lançar com env completo e secrets fortes', () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'um-segredo-bem-forte';
    process.env.JWT_REFRESH_SECRET = 'outro-segredo-bem-forte';
    Object.assign(process.env, {
      DB_HOST: 'h', DB_PORT: '5432', DB_NAME: 'n', DB_USER: 'u', DB_PASSWORD: 'p',
    });
    expect(() => validateEnv()).not.toThrow();
  });

  test('apenas avisa (não encerra) com secret fraco fora de produção', () => {
    process.env.NODE_ENV = 'development';
    process.env.JWT_SECRET = 'secret';
    expect(() => validateEnv()).not.toThrow();
  });

  test('em produção: variável faltante chama process.exit', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.DB_HOST;
    const exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => {});
    validateEnv();
    expect(exitSpy).toHaveBeenCalledWith(1);
    exitSpy.mockRestore();
  });

  test('em produção: secret fraco chama process.exit', () => {
    process.env.NODE_ENV = 'production';
    Object.assign(process.env, {
      JWT_SECRET: 'changeme', JWT_REFRESH_SECRET: 'forte',
      DB_HOST: 'h', DB_PORT: '5432', DB_NAME: 'n', DB_USER: 'u', DB_PASSWORD: 'p',
    });
    const exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => {});
    validateEnv();
    expect(exitSpy).toHaveBeenCalledWith(1);
    exitSpy.mockRestore();
  });

  test('em produção: avisa sobre CORS localhost e Redis sem senha', () => {
    process.env.NODE_ENV = 'production';
    Object.assign(process.env, {
      JWT_SECRET: 'segredo-forte', JWT_REFRESH_SECRET: 'outro-forte',
      DB_HOST: 'h', DB_PORT: '5432', DB_NAME: 'n', DB_USER: 'u', DB_PASSWORD: 'p',
      CORS_ORIGIN: 'http://localhost:5173',
    });
    delete process.env.REDIS_PASSWORD;
    const exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => {});
    expect(() => validateEnv()).not.toThrow();
    expect(exitSpy).not.toHaveBeenCalled();
    exitSpy.mockRestore();
  });
});

// ── config/database (pool) ───────────────────────────────────────────────────
describe('config/database', () => {
  test('exporta um pool com método query', () => {
    const dbPool = jest.requireActual('../../config/database');
    expect(typeof dbPool.query).toBe('function');
    // Dispara o handler de erro registrado no pool (cobre a linha do listener).
    expect(() => dbPool.emit('error', new Error('pool error simulado'))).not.toThrow();
  });
});
