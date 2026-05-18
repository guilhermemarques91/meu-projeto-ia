const logger = require('./logger');

const REQUIRED = [
  'JWT_SECRET',
  'JWT_REFRESH_SECRET',
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
];

const KNOWN_WEAK = [
  'erp_jwt_s3cr3t_2024_dev_only',
  'erp_refresh_s3cr3t_2024_dev_only',
  'troque_por_um_segredo_forte',
  'troque_por_outro_segredo_forte',
  'secret',
  'changeme',
];

function validateEnv() {
  const missing = REQUIRED.filter((k) => !process.env[k]);
  if (missing.length) {
    logger.error('Variáveis de ambiente obrigatórias não configuradas', { missing });
    if (process.env.NODE_ENV === 'production') process.exit(1);
  }

  const weakSecrets = ['JWT_SECRET', 'JWT_REFRESH_SECRET'].filter(
    (k) => process.env[k] && KNOWN_WEAK.includes(process.env[k])
  );

  if (weakSecrets.length) {
    const msg = 'Secrets padrão detectados — altere antes de ir para produção';
    if (process.env.NODE_ENV === 'production') {
      logger.error(msg, { variables: weakSecrets });
      process.exit(1);
    }
    logger.warn(msg, { variables: weakSecrets });
  }

  if (process.env.NODE_ENV === 'production') {
    const origins = (process.env.CORS_ORIGIN || '').split(',').map((s) => s.trim());
    const hasLocalhost = origins.some((o) => o.includes('localhost') || o.includes('127.0.0.1'));
    if (hasLocalhost) logger.warn('CORS_ORIGIN aponta para localhost em produção');

    if (!process.env.REDIS_PASSWORD) {
      logger.warn('Redis sem senha configurada em produção (REDIS_PASSWORD)');
    }
  }
}

module.exports = validateEnv;
