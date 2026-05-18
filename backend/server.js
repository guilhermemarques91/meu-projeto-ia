require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const validateEnv  = require('./config/validateEnv');
const logger       = require('./config/logger');
const redis        = require('./config/redis');
const pool         = require('./config/database');
const requestId    = require('./middleware/requestId');
const routes       = require('./routes');

validateEnv();

const app  = express();
const PORT = process.env.PORT || 3000;

// CORS — suporta múltiplas origens separadas por vírgula
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',').map((s) => s.trim());

// Segurança
app.use(helmet());
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error(`Origem não permitida pelo CORS: ${origin}`));
  },
}));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }));

// Request ID — para rastreamento em logs
app.use(requestId);

// Logs e parsing
morgan.token('id', (req) => req.id);
app.use(morgan(':id :method :url :status :response-time ms'));
app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ extended: true, limit: '50kb' }));

// Health check — verifica BD e Redis
app.get('/health', async (req, res) => {
  const checks = { server: 'ok', db: 'unknown', redis: 'unknown' };
  let httpStatus = 200;

  try {
    await pool.query('SELECT 1');
    checks.db = 'ok';
  } catch (err) {
    checks.db = 'error';
    httpStatus = 503;
    logger.error('Health check: DB falhou', { message: err.message });
  }

  try {
    if (redis.isReady) {
      await redis.ping();
      checks.redis = 'ok';
    } else {
      checks.redis = 'unavailable';
    }
  } catch {
    checks.redis = 'unavailable'; // degradado mas não crítico
  }

  res.status(httpStatus).json({
    status: httpStatus === 200 ? 'OK' : 'DEGRADED',
    checks,
    timestamp: new Date(),
    uptime: process.uptime(),
  });
});

// API info
app.get('/api', (req, res) => {
  res.status(200).json({ message: 'ERP System API', version: '1.0.0', status: 'Running' });
});

// Root
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'ERP System Backend',
    api: 'http://localhost:3000/api',
    health: 'http://localhost:3000/health',
  });
});

// Rotas da aplicação
app.use('/api', routes);

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found', path: req.path, method: req.method });
});

// Error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error', { requestId: req.id, message: err.message, path: req.path });
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

if (require.main === module) {
  redis.connect().catch((err) => logger.warn('Redis indisponível — blacklist de tokens desativada', { message: err.message }));

  app.listen(PORT, () => {
    logger.info('Servidor iniciado', { port: PORT, env: process.env.NODE_ENV || 'development' });
    console.log(`✓ Server running on port ${PORT}`);
    console.log(`✓ Health check: http://localhost:${PORT}/health`);
    console.log(`✓ API: http://localhost:${PORT}/api`);
  });
}

module.exports = app;
