const express = require('express');
const { query, withTransaction } = require('../db/pool');
const { authenticate, authorize } = require('../middleware/auth');
const { auditLog } = require('../middleware/audit');

const router = express.Router();
router.use(authenticate);

// GET /manifests
router.get('/', async (req, res) => {
  const { status, search, page = 1, limit = 50 } = req.query;
  const conditions = [];
  const params = [];
  let i = 1;

  if (status) { conditions.push(`m.status = $${i++}`); params.push(status); }
  if (search) {
    conditions.push(`(m.manifest_no ILIKE $${i} OR m.exporter_name ILIKE $${i} OR m.destination_country ILIKE $${i})`);
    params.push(`%${search}%`); i++;
  }

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
  const offset = (parseInt(page) - 1) * parseInt(limit);

  try {
    const [rows, count] = await Promise.all([
      query(
        `SELECT m.*, COUNT(mb.batch_id) as batch_count
         FROM export_manifests m
         LEFT JOIN manifest_batches mb ON m.id = mb.manifest_id
         ${where}
         GROUP BY m.id
         ORDER BY m.created_at DESC
         LIMIT $${i} OFFSET $${i+1}`,
        [...params, parseInt(limit), offset]
      ),
      query(`SELECT COUNT(*) FROM export_manifests m ${where}`, params),
    ]);
    res.json({ data: rows.rows, total: parseInt(count.rows[0].count) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /manifests/:id
router.get('/:id', async (req, res) => {
  try {
    const result = await query(
      `SELECT m.*, COUNT(mb.batch_id) as batch_count
       FROM export_manifests m
       LEFT JOIN manifest_batches mb ON m.id = mb.manifest_id
       WHERE m.id = $1 OR m.manifest_no = $1
       GROUP BY m.id`,
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Manifest not found' });

    // Get associated batches
    const batches = await query(
      `SELECT b.* FROM mineral_batches b
       JOIN manifest_batches mb ON b.id = mb.batch_id
       WHERE mb.manifest_id = $1`,
      [result.rows[0].id]
    );

    res.json({ ...result.rows[0], batches: batches.rows });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /manifests
router.post('/', authorize('ADMIN','RMB_OFFICER','EXPORTER'), async (req, res) => {
  const {
    exporterName, exporterId, destinationCountry, destinationCompany,
    totalWeightKg, totalValueUsd, notes, batchIds
  } = req.body;

  if (!exporterName || !destinationCountry) {
    return res.status(400).json({ error: 'exporterName and destinationCountry required' });
  }

  try {
    const year = new Date().getFullYear();
    const seq = await query('SELECT COUNT(*) FROM export_manifests');
    const no = `EXP-${year}-KGL-${String(parseInt(seq.rows[0].count) + 3400).padStart(4,'0')}`;

    const result = await withTransaction(async (client) => {
      const r = await client.query(
        `INSERT INTO export_manifests
           (manifest_no, exporter_id, exporter_name, destination_country, destination_company,
            total_weight_kg, total_value_usd, notes, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         RETURNING *`,
        [no, exporterId || null, exporterName, destinationCountry, destinationCompany || null,
         totalWeightKg || null, totalValueUsd || null, notes || null, req.user.id]
      );

      // Link batches
      if (batchIds && batchIds.length > 0) {
        for (const bId of batchIds) {
          await client.query(
            'INSERT INTO manifest_batches (manifest_id, batch_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [r.rows[0].id, bId]
          );
        }
      }

      return r.rows[0];
    });

    await auditLog(req.user.id, req.user.username, 'CREATE_MANIFEST', 'export_manifest',
      result.id, { manifest_no: no }, req.ip);

    res.status(201).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /manifests/:id/status
router.patch('/:id/status', authorize('ADMIN','RMB_OFFICER'), async (req, res) => {
  const { status, icglrCertNo, notes } = req.body;
  const validStatuses = ['DRAFT','SUBMITTED','ICGLR_PENDING','APPROVED','CLEARED','REJECTED'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  try {
    const result = await query(
      `UPDATE export_manifests
       SET status = $1, icglr_cert_no = COALESCE($2, icglr_cert_no),
           notes = COALESCE($3, notes), updated_at = NOW(),
           approval_date = CASE WHEN $1 = 'APPROVED' THEN CURRENT_DATE ELSE approval_date END,
           submission_date = CASE WHEN $1 = 'SUBMITTED' AND submission_date IS NULL THEN CURRENT_DATE ELSE submission_date END
       WHERE id = $4 OR manifest_no = $4
       RETURNING *`,
      [status, icglrCertNo || null, notes || null, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Manifest not found' });

    await auditLog(req.user.id, req.user.username, 'UPDATE_MANIFEST_STATUS', 'export_manifest',
      result.rows[0].id, { status }, req.ip);

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
