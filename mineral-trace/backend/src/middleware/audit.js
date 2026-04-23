const { query } = require('../db/pool');

const auditLog = async (userId, username, action, entityType, entityId, details, ip) => {
  try {
    await query(
      `INSERT INTO audit_logs (user_id, username, action, entity_type, entity_id, details, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [userId, username, action, entityType, entityId || null, JSON.stringify(details || {}), ip]
    );
  } catch (err) {
    console.error('Audit log failed:', err.message);
  }
};

module.exports = { auditLog };
