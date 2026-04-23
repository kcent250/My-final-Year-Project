const express = require('express');
const { query } = require('../db/pool');
const { authenticate, authorize } = require('../middleware/auth');
const { auditLog } = require('../middleware/audit');

const router = express.Router();
router.use(authenticate);

// ══════════════════════════════════════════════════════════
//  ICGLR CERTIFICATES
// ══════════════════════════════════════════════════════════

// GET /certificates
router.get('/certificates', async (req, res) => {
  try {
    const result = await query(
      `SELECT c.*, u.full_name as issued_by_name
       FROM icglr_certificates c
       LEFT JOIN users u ON c.issued_by = u.id
       ORDER BY c.issue_date DESC`
    );
    res.json({ data: result.rows, total: result.rowCount });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /certificates
router.post('/certificates', authorize('ADMIN','RMB_OFFICER'), async (req, res) => {
  const { manifestId, destination, mineralType, weightKg, valueUsd, expiryDate } = req.body;
  if (!destination || !mineralType) {
    return res.status(400).json({ error: 'destination and mineralType required' });
  }

  const year = new Date().getFullYear();
  const seq = await query('SELECT COUNT(*) FROM icglr_certificates');
  const certNo = `ICGLR-RW-${year}-${String(parseInt(seq.rows[0].count) + 1000).padStart(4,'0')}`;

  try {
    const result = await query(
      `INSERT INTO icglr_certificates
         (cert_no, manifest_id, destination, mineral_type, weight_kg, value_usd, expiry_date, issued_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING *`,
      [certNo, manifestId || null, destination, mineralType, weightKg || null, valueUsd || null,
       expiryDate || null, req.user.id]
    );
    await auditLog(req.user.id, req.user.username, 'ISSUE_CERTIFICATE', 'icglr_certificate',
      result.rows[0].id, { cert_no: certNo }, req.ip);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ══════════════════════════════════════════════════════════
//  ALERTS
// ══════════════════════════════════════════════════════════

// GET /alerts
router.get('/alerts', async (req, res) => {
  const { status, type } = req.query;
  const conditions = [];
  const params = [];
  let i = 1;

  if (status) { conditions.push(`status = $${i++}`); params.push(status); }
  if (type)   { conditions.push(`type = $${i++}`);   params.push(type); }

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

  try {
    const result = await query(
      `SELECT a.*, b.batch_code, o.name as operator_name
       FROM alerts a
       LEFT JOIN mineral_batches b ON a.batch_id = b.id
       LEFT JOIN operators o ON a.operator_id = o.id
       ${where}
       ORDER BY
         CASE type WHEN 'CRITICAL' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'MEDIUM' THEN 3 ELSE 4 END,
         a.created_at DESC`,
      params
    );
    res.json({ data: result.rows, total: result.rowCount });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /alerts/:id
router.patch('/alerts/:id', authorize('ADMIN','RMB_OFFICER'), async (req, res) => {
  const { status } = req.body;
  const validStatuses = ['OPEN','IN_REVIEW','RESOLVED','DISMISSED'];
  if (!validStatuses.includes(status)) return res.status(400).json({ error: 'Invalid status' });

  try {
    const result = await query(
      `UPDATE alerts SET status = $1,
         resolved_by = CASE WHEN $1 IN ('RESOLVED','DISMISSED') THEN $2 ELSE resolved_by END,
         resolved_at = CASE WHEN $1 IN ('RESOLVED','DISMISSED') THEN NOW() ELSE resolved_at END
       WHERE id = $3
       RETURNING *`,
      [status, req.user.id, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Alert not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /alerts (create)
router.post('/alerts', authorize('ADMIN','RMB_OFFICER'), async (req, res) => {
  const { type, title, description, batchId, operatorId } = req.body;
  if (!type || !title) return res.status(400).json({ error: 'type and title required' });

  try {
    const result = await query(
      `INSERT INTO alerts (type, title, description, batch_id, operator_id)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [type, title, description || null, batchId || null, operatorId || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ══════════════════════════════════════════════════════════
//  AUDIT LOG
// ══════════════════════════════════════════════════════════

// GET /audit
router.get('/audit', authorize('ADMIN','AUDITOR','RMB_OFFICER'), async (req, res) => {
  const { userId, action, page = 1, limit = 100 } = req.query;
  const conditions = [];
  const params = [];
  let i = 1;

  if (userId) { conditions.push(`user_id = $${i++}`); params.push(userId); }
  if (action) { conditions.push(`action ILIKE $${i++}`); params.push(`%${action}%`); }

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
  const offset = (parseInt(page) - 1) * parseInt(limit);

  try {
    const [rows, count] = await Promise.all([
      query(
        `SELECT a.*, u.full_name
         FROM audit_logs a
         LEFT JOIN users u ON a.user_id = u.id
         ${where}
         ORDER BY a.created_at DESC
         LIMIT $${i} OFFSET $${i+1}`,
        [...params, parseInt(limit), offset]
      ),
      query(`SELECT COUNT(*) FROM audit_logs ${where}`, params),
    ]);
    res.json({ data: rows.rows, total: parseInt(count.rows[0].count) });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ══════════════════════════════════════════════════════════
//  MINES
// ══════════════════════════════════════════════════════════

// GET /mines
router.get('/mines', async (req, res) => {
  try {
    const result = await query(
      `SELECT m.*, o.name as operator_name
       FROM mines m
       LEFT JOIN operators o ON m.operator_id = o.id
       ORDER BY m.name`
    );
    res.json({ data: result.rows, total: result.rowCount });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /mines
router.post('/mines', authorize('ADMIN','RMB_OFFICER'), async (req, res) => {
  const { name, code, province, district, latitude, longitude, mineralTypes, licenseNo, operatorId } = req.body;
  if (!name || !code || !province) {
    return res.status(400).json({ error: 'name, code, and province required' });
  }
  try {
    const result = await query(
      `INSERT INTO mines (name, code, province, district, latitude, longitude, mineral_types, license_no, operator_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [name, code, province, district || null, latitude || null, longitude || null,
       mineralTypes || [], licenseNo || null, operatorId || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Mine code already exists' });
    res.status(500).json({ error: 'Server error' });
  }
});

// ══════════════════════════════════════════════════════════
//  ANALYTICS / DASHBOARD
// ══════════════════════════════════════════════════════════

// GET /analytics/dashboard
router.get('/analytics/dashboard', async (req, res) => {
  try {
    const [batchStats, typeBreakdown, statusBreakdown, monthlyTrend, exportStats, alertCounts] =
      await Promise.all([
        // Total batch counts
        query(`
          SELECT
            COUNT(*) as total,
            SUM(CASE WHEN status = 'EXPORTED' THEN 1 ELSE 0 END) as exported,
            SUM(CASE WHEN status = 'IN_TRANSIT' THEN 1 ELSE 0 END) as in_transit,
            SUM(CASE WHEN status = 'SUSPENDED' THEN 1 ELSE 0 END) as suspended,
            SUM(CASE WHEN status = 'EXTRACTED' THEN 1 ELSE 0 END) as extracted,
            SUM(CASE WHEN status = 'AT_WAREHOUSE' THEN 1 ELSE 0 END) as at_warehouse,
            SUM(weight_kg) as total_weight_kg
          FROM mineral_batches
        `),
        // By mineral type
        query(`
          SELECT mineral_type, COUNT(*) as count, SUM(weight_kg) as total_weight
          FROM mineral_batches
          GROUP BY mineral_type
          ORDER BY count DESC
        `),
        // By status
        query(`
          SELECT status, COUNT(*) as count
          FROM mineral_batches
          GROUP BY status
        `),
        // Monthly trend (last 6 months)
        query(`
          SELECT
            TO_CHAR(DATE_TRUNC('month', created_at), 'Mon YYYY') as month,
            DATE_TRUNC('month', created_at) as month_date,
            COUNT(*) as batches,
            SUM(weight_kg) as weight
          FROM mineral_batches
          WHERE created_at >= NOW() - INTERVAL '6 months'
          GROUP BY DATE_TRUNC('month', created_at)
          ORDER BY month_date ASC
        `),
        // Export stats
        query(`
          SELECT
            COUNT(*) as total_manifests,
            SUM(CASE WHEN status = 'CLEARED' THEN 1 ELSE 0 END) as cleared,
            SUM(total_value_usd) as total_value_usd,
            SUM(total_weight_kg) as total_weight_kg
          FROM export_manifests
        `),
        // Alert counts
        query(`
          SELECT status, COUNT(*) as count FROM alerts GROUP BY status
        `),
      ]);

    res.json({
      batches: batchStats.rows[0],
      byType: typeBreakdown.rows,
      byStatus: statusBreakdown.rows,
      monthlyTrend: monthlyTrend.rows,
      exports: exportStats.rows[0],
      alerts: alertCounts.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
