const db = require('../config/database');

async function log({ userId, action, entity, entityId, ip }) {
  await db.query(
    `INSERT INTO audit_logs (user_id, action, entity, entity_id, ip)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId ?? null, action, entity ?? null, entityId ?? null, ip ?? null]
  );
}

module.exports = { log };
