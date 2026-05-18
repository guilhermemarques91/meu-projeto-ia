const jwt = require('jsonwebtoken');
const redis = require('../config/redis');

async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token não fornecido' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });

    if (redis.isReady) {
      try {
        const revogado = await redis.get(`bl:${token}`);
        if (revogado) return res.status(401).json({ error: 'Token revogado' });
      } catch { /* Redis indisponível — continua sem verificação de blacklist */ }
    }

    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ error: 'Token inválido ou expirado' });
  }
}

module.exports = authMiddleware;
module.exports.authenticate = authMiddleware;
