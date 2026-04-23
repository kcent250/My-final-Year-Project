const express = require('express');
const { query } = require('../db/pool');
const { authenticate, authorize } = require('../middleware/auth');
const { auditLog } = require('../middleware/audit');

const router = express.Router();
router.use(authenticate);

// GET /operators
router.get('/', async (req, res) => {
  const { status, type, search, page = 1, limit = 50 } = req.query;
  const conditions = [];
  const params = [];
  let i = 1;

  if (status) { conditions.push(`status = $${i++}`); params.push(status); }
  if (type)   { conditions.push(`type = $${i++}`);   params.push(type); }
  if (search) {
    conditions.push(`(name ILIKE $${i} OR license_no ILIKE $${i} OR email ILIKE $${i})`);
    params.push(`%${search}%`); i++;
  }

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
  const offset = (parseInt(page) - 1) * parseInt(limit);

  try {
    const [rows, count] = await Promise.all([
      query(`SELECT * FROM operators ${where} ORDER BY name LIMIT $${i} OFFSET $${i+1}`,
        [...params, parseInt(limit), offset]),
      query(`SELECT COUNT(*) FROM operators ${where}`, params),
    ]);
    res.json({ data: rows.rows, total: parseInt(count.rows[0].count) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /operators/:id
router.get('/:id', async (req, res) => {
  try {
    const result = await query('SELECT * FROM operators WHERE id = $1', [req.params.id]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Operator not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /operators
router.post('/', authorize('ADMIN','RMB_OFFICER'), async (req, res) => {
  const { name, email, phone, licenseNo, type, province, address, licenseExpiry } = req.body;
  if (!name || !licenseNo || !type) {
    return res.status(400).json({ error: 'name, licenseNo, and type are required' });
  }

  try {
    const result = await query(
      `INSERT INTO operators (name, email, phone, license_no, type, province, address, license_expiry)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING *`,
      [name, email || null, phone || null, licenseNo, type, province || null, address || null, licenseExpiry || null]
    );
    await auditLog(req.user.id, req.user.username, 'CREATE_OPERATOR', 'operator', result.rows[0].id, { name }, req.ip);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'License number already exists' });
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /operators/:id
router.patch('/:id', authorize('ADMIN','RMB_OFFICER'), async (req, res) => {
  const { status, name, email, phone, licenseExpiry } = req.body;
  const fields = [];
  const params = [];
  let i = 1;

  if (status)       { fields.push(`status = $${i++}`);          params.push(status); }
  if (name)         { fields.push(`name = $${i++}`);            params.push(name); }
  if (email)        { fields.push(`email = $${i++}`);           params.push(email); }
  if (phone)        { fields.push(`phone = $${i++}`);           params.push(phone); }
  if (licenseExpiry){ fields.push(`license_expiry = $${i++}`);  params.push(licenseExpiry); }

  if (!fields.length) return res.status(400).json({ error: 'Nothing to update' });
  fields.push(`updated_at = NOW()`);
  params.push(req.params.id);

  try {
    const result = await query(
      `UPDATE operators SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
      params
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Operator not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
