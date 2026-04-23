require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const bcrypt = require('bcryptjs');
const { pool, withTransaction } = require('./pool');

async function seed() {
  console.log('🌱 Seeding database…');

  await withTransaction(async (client) => {

    // ── USERS ────────────────────────────────────────────────────────────────
    const hash = await bcrypt.hash('Admin@RMB2024', 12);
    const usersResult = await client.query(`
      INSERT INTO users (username, email, full_name, password_hash, role) VALUES
        ('rmb_admin',    'admin@rmb.gov.rw',      'System Administrator',  $1, 'ADMIN'),
        ('jp_habimana',  'jp.habimana@rmb.gov.rw','Jean Pierre Habimana',  $1, 'RMB_OFFICER'),
        ('mc_uwimana',   'mc.uwimana@mining.rw',  'Marie Claire Uwimana',  $1, 'MINE_OPERATOR'),
        ('ak_nkurunziza','a.nkurunziza@export.rw','Alexis Nkurunziza',     $1, 'EXPORTER'),
        ('ig_mutoni',    'ig.mutoni@trade.rw',    'Ines Grace Mutoni',     $1, 'NEGOCIANT'),
        ('audit_user',   'audit@rmb.gov.rw',      'Auditor General',       $1, 'AUDITOR')
      ON CONFLICT (username) DO NOTHING
      RETURNING id, username
    `, [hash]);

    const users = {};
    usersResult.rows.forEach(u => { users[u.username] = u.id; });
    if (!users['rmb_admin']) {
      // already seeded – fetch IDs
      const r = await client.query('SELECT id, username FROM users');
      r.rows.forEach(u => { users[u.username] = u.id; });
    }
    console.log('  ✓ Users');

    // ── OPERATORS ────────────────────────────────────────────────────────────
    const opsResult = await client.query(`
      INSERT INTO operators (name, email, phone, license_no, type, province, status, license_expiry, user_id) VALUES
        ('Bugarama Mining Co.',     'contact@bugarama.rw', '+250788100001', 'RMB-MN-2021-001', 'MINING_COMPANY', 'Western',  'ACTIVE',    '2026-06-30', $1),
        ('Gatumba Minerals Ltd.',   'info@gatumba.rw',     '+250788100002', 'RMB-MN-2020-002', 'MINING_COMPANY', 'Western',  'ACTIVE',    '2025-12-31', $1),
        ('Kivuwatt Cooperative',    'coop@kivuwatt.rw',    '+250788100003', 'RMB-CO-2022-003', 'COOPERATIVE',   'Eastern',  'ACTIVE',    '2026-03-15', $2),
        ('Great Lakes Exports',     'ops@gl-export.rw',    '+250788100004', 'RMB-EX-2021-004', 'EXPORTER',      'Kigali',   'ACTIVE',    '2025-09-30', $3),
        ('Kigali Trading House',    'trade@kth.rw',        '+250788100005', 'RMB-TR-2022-005', 'TRADER',        'Kigali',   'ACTIVE',    '2025-11-30', $4),
        ('Mutara Resources Ltd.',   'hr@mutara.rw',        '+250788100006', 'RMB-MN-2019-006', 'MINING_COMPANY', 'Northern', 'SUSPENDED', '2024-06-30', $2),
        ('Rutsiro Negociants SARL', 'contact@rutsiro.rw',  '+250788100007', 'RMB-NG-2023-007', 'NEGOCIANT',     'Western',  'ACTIVE',    '2026-08-31', $4)
      ON CONFLICT (license_no) DO NOTHING
      RETURNING id, name
    `, [users['mc_uwimana'], users['jp_habimana'], users['ak_nkurunziza'], users['ig_mutoni']]);

    const ops = {};
    opsResult.rows.forEach(o => { ops[o.name] = o.id; });
    if (Object.keys(ops).length === 0) {
      const r = await client.query('SELECT id, name FROM operators');
      r.rows.forEach(o => { ops[o.name] = o.id; });
    }
    console.log('  ✓ Operators');

    // ── MINES ────────────────────────────────────────────────────────────────
    const minesResult = await client.query(`
      INSERT INTO mines (name, code, province, district, latitude, longitude, status, mineral_types, license_no, operator_id) VALUES
        ('Bugarama Tin Mine',      'BGM-001', 'Western',  'Rusizi',     -2.6500, 28.8800, 'ACTIVE', ARRAY['CASSITERITE','WOLFRAMITE'], 'MIN-2021-W-001', $1),
        ('Gatumba Coltan Mine',    'GTM-001', 'Western',  'Ngororero',  -1.8800, 29.5200, 'ACTIVE', ARRAY['COLTAN','CASSITERITE'],    'MIN-2020-W-002', $2),
        ('Kivuwatt Gold Site',     'KWG-001', 'Eastern',  'Bugesera',   -2.2000, 30.2500, 'ACTIVE', ARRAY['GOLD'],                   'MIN-2022-E-001', $3),
        ('Nyungwe Wolframite',     'NYW-001', 'Southern', 'Nyamasheke', -2.4700, 29.1300, 'ACTIVE', ARRAY['WOLFRAMITE'],             'MIN-2021-S-001', $1),
        ('Mutara Niobium Prospect','MTR-001', 'Northern', 'Gicumbi',    -1.4800, 30.1000, 'SUSPENDED', ARRAY['NIOBIUM','BERYL'],    'MIN-2019-N-001', $3)
      ON CONFLICT (code) DO NOTHING
      RETURNING id, name
    `, [ops['Bugarama Mining Co.'], ops['Gatumba Minerals Ltd.'], ops['Kivuwatt Cooperative']]);

    const mines = {};
    minesResult.rows.forEach(m => { mines[m.name] = m.id; });
    if (Object.keys(mines).length === 0) {
      const r = await client.query('SELECT id, name FROM mines');
      r.rows.forEach(m => { mines[m.name] = m.id; });
    }
    console.log('  ✓ Mines');

    // ── MINERAL BATCHES ──────────────────────────────────────────────────────
    const batchRows = [
      ['RMB-2024-CAS-000001','CASSITERITE','Bugarama Tin Mine',     'Western Province', 1250.500,'62% Sn',  'EXPORTED',    '2024-01-12'],
      ['RMB-2024-COL-000002','COLTAN',     'Gatumba Coltan Mine',   'Western Province',  340.200,'28% Ta',  'EXPORTED',    '2024-01-20'],
      ['RMB-2024-GLD-000003','GOLD',       'Kivuwatt Gold Site',    'Eastern Province',   18.750,'22 ct',   'EXPORTED',    '2024-02-05'],
      ['RMB-2024-WOL-000004','WOLFRAMITE', 'Nyungwe Wolframite',    'Southern Province',  870.000,'65% WO3','EXPORTED',    '2024-02-18'],
      ['RMB-2024-CAS-000005','CASSITERITE','Bugarama Tin Mine',     'Western Province',  980.000,'58% Sn',  'AT_WAREHOUSE','2024-03-01'],
      ['RMB-2024-COL-000006','COLTAN',     'Gatumba Coltan Mine',   'Western Province',  420.800,'31% Ta',  'IN_TRANSIT',  '2024-03-10'],
      ['RMB-2024-GLD-000007','GOLD',       'Kivuwatt Gold Site',    'Eastern Province',   22.100,'24 ct',   'IN_TRANSIT',  '2024-03-15'],
      ['RMB-2024-CAS-000008','CASSITERITE','Bugarama Tin Mine',     'Western Province',  560.000,'61% Sn',  'EXTRACTED',   '2024-03-22'],
      ['RMB-2024-NIO-000009','NIOBIUM',    'Mutara Niobium Prospect','Northern Province', 210.000,'—',       'SUSPENDED',   '2024-02-28'],
      ['RMB-2024-WOL-000010','WOLFRAMITE', 'Nyungwe Wolframite',    'Southern Province',  730.500,'67% WO3','EXTRACTED',   '2024-03-25'],
    ];

    const batchInserts = [];
    for (const [code, type, mineName, loc, wt, grade, status, date] of batchRows) {
      const r = await client.query(`
        INSERT INTO mineral_batches (batch_code, mineral_type, mine_id, mine_name, location, weight_kg, grade, status, extraction_date, registered_by)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
        ON CONFLICT (batch_code) DO NOTHING
        RETURNING id, batch_code
      `, [code, type, mines[mineName] || null, mineName, loc, wt, grade, status, date, users['jp_habimana']]);
      if (r.rows[0]) batchInserts.push(r.rows[0]);
    }
    const batchMap = {};
    if (batchInserts.length === 0) {
      const r = await client.query('SELECT id, batch_code FROM mineral_batches');
      r.rows.forEach(b => { batchMap[b.batch_code] = b.id; });
    } else {
      batchInserts.forEach(b => { batchMap[b.batch_code] = b.id; });
    }
    console.log('  ✓ Mineral Batches');

    // ── CUSTODY EVENTS ───────────────────────────────────────────────────────
    const custodyData = [
      { code:'RMB-2024-CAS-000001', events:[
          {type:'EXTRACTION',      actor:'Jean Pierre Habimana',  loc:'Bugarama Mine Site',           doc:'EXT-2024-001', desc:'Raw ore extracted from Level 3 shaft.'},
          {type:'WEIGHING',         actor:'Marie Claire Uwimana',  loc:'Bugarama Weighing Station',   doc:'WGH-2024-001', desc:'Official weight recorded: 1,250.5 kg.'},
          {type:'TRANSPORT',        actor:'Kigali Trading House',   loc:'Bugarama → Kigali',           doc:'TRS-2024-001', desc:'Transported via RW-1 under escort.'},
          {type:'WAREHOUSE_IN',     actor:'Ines Grace Mutoni',      loc:'Kigali Mineral Depot, Kimihurura', doc:'WRH-2024-001', desc:'Received and stored.'},
          {type:'EXPORT_CLEARED',   actor:'Alexis Nkurunziza',      loc:'Kigali International Airport',doc:'EXP-2024-3398', desc:'Cleared Customs. Destination: Antwerp, Belgium.'},
        ]
      },
      { code:'RMB-2024-COL-000002', events:[
          {type:'EXTRACTION',    actor:'Jean Pierre Habimana', loc:'Gatumba Mine Site',         doc:'EXT-2024-002', desc:'Coltan extracted from open-pit section B.'},
          {type:'WEIGHING',      actor:'Marie Claire Uwimana', loc:'Gatumba Weighing Station',  doc:'WGH-2024-002', desc:'Net weight 340.2 kg confirmed.'},
          {type:'EXPORT_CLEARED',actor:'Alexis Nkurunziza',    loc:'Kigali Freight Terminal',   doc:'EXP-2024-3399', desc:'Exported to Doha, Qatar.'},
        ]
      },
    ];

    for (const { code, events } of custodyData) {
      const bId = batchMap[code];
      if (!bId) continue;
      for (const e of events) {
        await client.query(`
          INSERT INTO custody_events (batch_id, event_type, actor_name, location, document_ref, description, event_date)
          VALUES ($1,$2,$3,$4,$5,$6,NOW())
          ON CONFLICT DO NOTHING
        `, [bId, e.type, e.actor, e.loc, e.doc, e.desc]);
      }
    }
    console.log('  ✓ Custody Events');

    // ── EXPORT MANIFESTS ─────────────────────────────────────────────────────
    const manifests = await client.query(`
      INSERT INTO export_manifests
        (manifest_no, exporter_name, destination_country, destination_company, total_weight_kg, total_value_usd, status, icglr_cert_no, submission_date, approval_date, created_by)
      VALUES
        ('EXP-2024-KGL-3398','Great Lakes Exports','Belgium',  'Umicore SA',          1250.5,  186000,'CLEARED',      'ICGLR-RW-2024-0891','2024-01-25','2024-02-01', $1),
        ('EXP-2024-KGL-3399','Great Lakes Exports','Qatar',    'Al-Mashriq Minerals',  340.2,   98500,'CLEARED',      'ICGLR-RW-2024-0892','2024-02-01','2024-02-10', $1),
        ('EXP-2024-KGL-3400','Great Lakes Exports','Germany',  'H.C. Starck GmbH',     870.0,  124000,'APPROVED',     'ICGLR-RW-2024-0901','2024-02-20',NULL,         $1),
        ('EXP-2024-KGL-3401','Great Lakes Exports','UAE',      'Emirates Metals FZE',   18.75, 1125000,'ICGLR_PENDING',NULL,                '2024-03-05',NULL,         $1),
        ('EXP-2024-KGL-3402','Kigali Trading House','China',   'Yunnan Copper Co.',    420.8,   65000,'SUBMITTED',    NULL,                '2024-03-12',NULL,         $2),
        ('EXP-2024-KGL-3403','Kigali Trading House','UK',      'Metals UK Ltd',         22.1,  1350000,'DRAFT',       NULL,                NULL,         NULL,         $2)
      ON CONFLICT (manifest_no) DO NOTHING
      RETURNING id, manifest_no
    `, [users['ak_nkurunziza'], users['ig_mutoni']]);
    console.log('  ✓ Export Manifests');

    // ── ICGLR CERTIFICATES ───────────────────────────────────────────────────
    await client.query(`
      INSERT INTO icglr_certificates (cert_no, destination, mineral_type, weight_kg, value_usd, status, issue_date, expiry_date, issued_by)
      VALUES
        ('ICGLR-RW-2024-0891','Belgium', 'CASSITERITE',1250.5, 186000,'VALID',  '2024-02-01','2025-02-01',$1),
        ('ICGLR-RW-2024-0892','Qatar',   'COLTAN',      340.2,  98500,'VALID',  '2024-02-10','2025-02-10',$1),
        ('ICGLR-RW-2024-0901','Germany', 'WOLFRAMITE',  870.0, 124000,'ISSUED', '2024-02-25','2025-02-25',$1),
        ('ICGLR-RW-2024-0888','Japan',   'GOLD',         15.2, 912000,'EXPIRED','2023-11-01','2024-11-01',$1),
        ('ICGLR-RW-2024-0876','France',  'CASSITERITE',1100.0, 162000,'VALID',  '2024-01-10','2025-01-10',$1)
      ON CONFLICT (cert_no) DO NOTHING
    `, [users['rmb_admin']]);
    console.log('  ✓ ICGLR Certificates');

    // ── ALERTS ───────────────────────────────────────────────────────────────
    await client.query(`
      INSERT INTO alerts (type, title, description, status) VALUES
        ('CRITICAL','Unverified Batch Origin','Batch RMB-2024-NIO-000009 origin documents could not be verified.','OPEN'),
        ('HIGH',    'License Expiry Warning', 'Mutara Resources Ltd. license expired on 2024-06-30.','OPEN'),
        ('HIGH',    'Weight Discrepancy',     'Batch RMB-2024-COL-000006 shows 12 kg weight discrepancy between mine and warehouse.','IN_REVIEW'),
        ('MEDIUM',  'Missing Transport Doc',  'Batch RMB-2024-WOL-000010 is missing transport documentation.','OPEN'),
        ('LOW',     'Operator Info Incomplete','Kivuwatt Cooperative is missing GPS coordinates for mine site.','OPEN')
      ON CONFLICT DO NOTHING
    `);
    console.log('  ✓ Alerts');

    // ── AUDIT LOGS ───────────────────────────────────────────────────────────
    await client.query(`
      INSERT INTO audit_logs (user_id, username, action, entity_type, details) VALUES
        ($1,'rmb_admin',   'LOGIN',           'auth',           '{"ip":"196.12.1.1"}'),
        ($2,'jp_habimana', 'CREATE_BATCH',    'mineral_batch',  '{"batch_code":"RMB-2024-CAS-000008"}'),
        ($3,'mc_uwimana',  'UPDATE_BATCH',    'mineral_batch',  '{"batch_code":"RMB-2024-COL-000006","field":"status"}'),
        ($4,'ak_nkurunziza','CREATE_MANIFEST','export_manifest',  '{"manifest_no":"EXP-2024-KGL-3403"}'),
        ($1,'rmb_admin',   'RESOLVE_ALERT',   'alert',          '{"alert_id":"resolved"}')
    `, [users['rmb_admin'], users['jp_habimana'], users['mc_uwimana'], users['ak_nkurunziza']]);
    console.log('  ✓ Audit Logs');
  });

  console.log('\n✅ Database seeded successfully!');
  console.log('\n📋 Demo Login Credentials:');
  console.log('   rmb_admin    / Admin@RMB2024  (Admin)');
  console.log('   jp_habimana  / Admin@RMB2024  (RMB Officer)');
  console.log('   mc_uwimana   / Admin@RMB2024  (Mine Operator)');
  console.log('   ak_nkurunziza/ Admin@RMB2024  (Exporter)');
  await pool.end();
}

seed().catch(err => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
