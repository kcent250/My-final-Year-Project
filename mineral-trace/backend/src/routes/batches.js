const express = require('express');
const { query, withTransaction } = require('../db/pool');
const { authenticate, authorize } = require('../middleware/auth');
const { auditLog } = require('../middleware/audit');

const router = express.Router();
router.use(authenticate);

// Batch code generator
const genBatchCode = (type) => {
  const codes = {
    CASSITERITE:'CAS', COLTAN:'COL', WOLFRAMITE:'WOL',
    GOLD:'GLD', BERYL:'BER', LITHIUM:'LIT', NIOBIUM:'NIO', OTHER:'MIN'
  };
  const seq = String(Math.floor(Math.random() * 900000) + 100000).padStart(6, '0');
  const year = new Date().getFullYear();
  return `RMB-${year}-${codes[type] || 'MIN'}-${seq}`;
};

// ── GET /batches ─────────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  const { status, type, mine, search, page = 1, limit = 50 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const conditions = [];
  const params = [];
  let i = 1;

  if (status) { conditions.push(`b.status = $${i++}`); params.push(status); }
  if (type)   { conditions.push(`b.mineral_type = $${i++}`); params.push(type); }
  if (mine)   { conditions.push(`b.mine_id = $${i++}`); params.push(mine); }
  if (search) {
    conditions.push(`(b.batch_code ILIKE $${i} OR b.mine_name ILIKE $${i} OR b.location ILIKE $${i})`);
    params.push(`%${search}%`); i++;
  }

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

  try {
    const [rows, count] = await Promise.all([
      query(
        `SELECT b.*, u.full_name as registered_by_name, o.name as operator_name
         FROM mineral_batches b
         LEFT JOIN users u ON b.registered_by = u.id
         LEFT JOIN operators o ON b.operator_id = o.id
         ${where}
         ORDER BY b.created_at DESC
         LIMIT $${i} OFFSET $${i+1}`,
        [...params, parseInt(limit), offset]
      ),
      query(`SELECT COUNT(*) FROM mineral_batches b ${where}`, params),
    ]);

    res.json({
      data: rows.rows,
      total: parseInt(count.rows[0].count),
      page: parseInt(page),
      limit: parseInt(limit),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── GET /batches/:id ─────────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const result = await query(
      `SELECT b.*, u.full_name as registered_by_name, o.name as operator_name, m.name as mine_full_name
       FROM mineral_batches b
       LEFT JOIN users u ON b.registered_by = u.id
       LEFT JOIN operators o ON b.operator_id = o.id
       LEFT JOIN mines m ON b.mine_id = m.id
       WHERE b.id = $1 OR b.batch_code = $1`,
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Batch not found' });

    // Fetch custody chain
    const custody = await query(
      `SELECT * FROM custody_events WHERE batch_id = $1 ORDER BY event_date ASC`,
      [result.rows[0].id]
    );

    res.json({ ...result.rows[0], custody_chain: custody.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── POST /batches ─────────────────────────────────────────────────────────────
router.post('/', authorize('ADMIN','RMB_OFFICER','MINE_OPERATOR'), async (req, res) => {
  const {
    mineralType, mineId, mineName, location, weightKg,
    grade, extractionDate, notes, operatorId
  } = req.body;

  if (!mineralType || !weightKg) {
    return res.status(400).json({ error: 'mineralType and weightKg are required' });
  }

  try {
    const batchCode = genBatchCode(mineralType);

    const result = await withTransaction(async (client) => {
      const r = await client.query(
        `INSERT INTO mineral_batches
           (batch_code, mineral_type, mine_id, mine_name, location, weight_kg, grade,
            status, extraction_date, registered_by, operator_id, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'EXTRACTED',$8,$9,$10,$11)
         RETURNING *`,
        [batchCode, mineralType, mineId || null, mineName || '', location || 'Rwanda',
         weightKg, grade || null, extractionDate || new Date().toISOString().slice(0,10),
         req.user.id, operatorId || null, notes || null]
      );

      // Create initial custody event
      await client.query(
        `INSERT INTO custody_events (batch_id, event_type, actor_id, actor_name, location, description)
         VALUES ($1,'EXTRACTION',$2,$3,$4,'Batch registered and extracted.')`,
        [r.rows[0].id, req.user.id, req.user.full_name, location || 'Rwanda']
      );

      return r.rows[0];
    });

    await auditLog(req.user.id, req.user.username, 'CREATE_BATCH', 'mineral_batch', result.id,
      { batch_code: batchCode }, req.ip);

    res.status(201).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── PATCH /batches/:id ────────────────────────────────────────────────────────
router.patch('/:id', authorize('ADMIN','RMB_OFFICER'), async (req, res) => {
  const { status, grade, notes, weightKg } = req.body;
  const updateFields = [];
  const params = [];
  let i = 1;

  if (status)   { updateFields.push(`status = $${i++}`);    params.push(status); }
  if (grade)    { updateFields.push(`grade = $${i++}`);     params.push(grade); }
  if (notes)    { updateFields.push(`notes = $${i++}`);     params.push(notes); }
  if (weightKg) { updateFields.push(`weight_kg = $${i++}`); params.push(weightKg); }

  if (!updateFields.length) return res.status(400).json({ error: 'No fields to update' });

  updateFields.push(`updated_at = NOW()`);
  params.push(req.params.id);

  try {
    const result = await query(
      `UPDATE mineral_batches SET ${updateFields.join(', ')} WHERE id = $${i} OR batch_code = $${i} RETURNING *`,
      params
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Batch not found' });

    // Add custody event if status changed
    if (status) {
      await query(
        `INSERT INTO custody_events (batch_id, event_type, actor_id, actor_name, description)
         VALUES ($1,$2,$3,$4,$5)`,
        [result.rows[0].id, `STATUS_CHANGE_${status}`, req.user.id, req.user.full_name,
         `Status updated to ${status} by ${req.user.full_name}`]
      );
    }

    await auditLog(req.user.id, req.user.username, 'UPDATE_BATCH', 'mineral_batch',
      result.rows[0].id, req.body, req.ip);

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── DELETE /batches/:id ───────────────────────────────────────────────────────
router.delete('/:id', authorize('ADMIN'), async (req, res) => {
  try {
    const result = await query(
      'DELETE FROM mineral_batches WHERE id = $1 OR batch_code = $1 RETURNING id, batch_code',
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Batch not found' });

    await auditLog(req.user.id, req.user.username, 'DELETE_BATCH', 'mineral_batch',
      result.rows[0].id, { batch_code: result.rows[0].batch_code }, req.ip);

    res.json({ message: 'Batch deleted', id: result.rows[0].id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── POST /batches/:id/custody ─────────────────────────────────────────────────
router.post('/:id/custody', authorize('ADMIN','RMB_OFFICER','MINE_OPERATOR','NEGOCIANT'), async (req, res) => {
  const { eventType, location, documentRef, description, metadata } = req.body;
  if (!eventType) return res.status(400).json({ error: 'eventType required' });

  try {
    // Find batch
    const batch = await query(
      'SELECT id FROM mineral_batches WHERE id = $1 OR batch_code = $1',
      [req.params.id]
    );
    if (!batch.rows[0]) return res.status(404).json({ error: 'Batch not found' });

    const result = await query(
      `INSERT INTO custody_events
         (batch_id, event_type, actor_id, actor_name, location, document_ref, description, metadata)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING *`,
      [batch.rows[0].id, eventType, req.user.id, req.user.full_name,
       location, documentRef, description, JSON.stringify(metadata || {})]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
