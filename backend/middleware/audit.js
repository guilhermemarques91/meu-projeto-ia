const AuditModel = require('../models/audit.model');
const logger = require('../config/logger');

function auditMiddleware(action, entity) {
  return (req, res, next) => {
    res.on('finish', () => {
      if (res.statusCode >= 400) return;
      AuditModel.log({
        userId: req.user?.id,
        action,
        entity,
        entityId: req.params?.id ?? null,
        ip: req.ip,
      }).catch((err) => logger.error('Falha ao gravar audit log', { message: err.message }));
    });
    next();
  };
}

module.exports = auditMiddleware;
