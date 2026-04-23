require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { pool } = require('./pool');

const migrations = [
  // ─── USERS ──────────────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS users (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username    VARCHAR(80) UNIQUE NOT NULL,
    email       VARCHAR(255) UNIQUE NOT NULL,
    full_name   VARCHAR(255) NOT NULL,
    password_hash TEXT NOT NULL,
    role        VARCHAR(50) NOT NULL
                  CHECK (role IN ('ADMIN','RMB_OFFICER','MINE_OPERATOR','NEGOCIANT','EXPORTER','AUDITOR')),
    is_active   BOOLEAN DEFAULT TRUE,
    last_login  TIMESTAMPTZ,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
  )`,

  // ─── MINES ──────────────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS mines (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(255) NOT NULL,
    code        VARCHAR(50) UNIQUE NOT NULL,
    province    VARCHAR(100) NOT NULL,
    district    VARCHAR(100),
    sector      VARCHAR(100),
    latitude    DECIMAL(10,7),
    longitude   DECIMAL(10,7),
    operator_id UUID REFERENCES users(id) ON DELETE SET NULL,
    status      VARCHAR(30) DEFAULT 'ACTIVE'
                  CHECK (status IN ('ACTIVE','SUSPENDED','CLOSED')),
    mineral_types TEXT[],
    license_no  VARCHAR(100),
    license_expiry DATE,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
  )`,

  // ─── OPERATORS ──────────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS operators (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(255) NOT NULL,
    email       VARCHAR(255),
    phone       VARCHAR(50),
    license_no  VARCHAR(100) UNIQUE NOT NULL,
    type        VARCHAR(50) NOT NULL
                  CHECK (type IN ('MINING_COMPANY','COOPERATIVE','NEGOCIANT','EXPORTER','TRADER')),
    province    VARCHAR(100),
    address     TEXT,
    status      VARCHAR(30) DEFAULT 'ACTIVE'
                  CHECK (status IN ('ACTIVE','SUSPENDED','EXPIRED','PENDING')),
    license_expiry DATE,
    user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
  )`,

  // ─── MINERAL BATCHES ────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS mineral_batches (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_code      VARCHAR(50) UNIQUE NOT NULL,
    mineral_type    VARCHAR(50) NOT NULL
                      CHECK (mineral_type IN ('CASSITERITE','COLTAN','WOLFRAMITE','GOLD','BERYL','LITHIUM','NIOBIUM','OTHER')),
    mine_id         UUID REFERENCES mines(id) ON DELETE SET NULL,
    mine_name       VARCHAR(255),
    location        VARCHAR(255),
    weight_kg       DECIMAL(12,3) NOT NULL CHECK (weight_kg > 0),
    grade           VARCHAR(50),
    status          VARCHAR(30) DEFAULT 'EXTRACTED'
                      CHECK (status IN ('EXTRACTED','IN_TRANSIT','AT_WAREHOUSE','EXPORTED','SUSPENDED','REJECTED')),
    extraction_date DATE NOT NULL DEFAULT CURRENT_DATE,
    registered_by   UUID REFERENCES users(id) ON DELETE SET NULL,
    operator_id     UUID REFERENCES operators(id) ON DELETE SET NULL,
    notes           TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
  )`,

  // ─── CUSTODY EVENTS ─────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS custody_events (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id    UUID NOT NULL REFERENCES mineral_batches(id) ON DELETE CASCADE,
    event_type  VARCHAR(80) NOT NULL,
    actor_id    UUID REFERENCES users(id) ON DELETE SET NULL,
    actor_name  VARCHAR(255),
    location    VARCHAR(255),
    document_ref VARCHAR(100),
    description TEXT,
    metadata    JSONB DEFAULT '{}',
    event_date  TIMESTAMPTZ DEFAULT NOW(),
    created_at  TIMESTAMPTZ DEFAULT NOW()
  )`,

  // ─── EXPORT MANIFESTS ───────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS export_manifests (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    manifest_no     VARCHAR(50) UNIQUE NOT NULL,
    exporter_id     UUID REFERENCES operators(id) ON DELETE SET NULL,
    exporter_name   VARCHAR(255),
    destination_country VARCHAR(100) NOT NULL,
    destination_company VARCHAR(255),
    total_weight_kg DECIMAL(12,3),
    total_value_usd DECIMAL(15,2),
    status          VARCHAR(30) DEFAULT 'DRAFT'
                      CHECK (status IN ('DRAFT','SUBMITTED','ICGLR_PENDING','APPROVED','CLEARED','REJECTED')),
    icglr_cert_no   VARCHAR(100),
    submission_date DATE,
    approval_date   DATE,
    notes           TEXT,
    created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
  )`,

  // ─── MANIFEST ↔ BATCH (many-to-many) ────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS manifest_batches (
    manifest_id UUID NOT NULL REFERENCES export_manifests(id) ON DELETE CASCADE,
    batch_id    UUID NOT NULL REFERENCES mineral_batches(id) ON DELETE CASCADE,
    PRIMARY KEY (manifest_id, batch_id)
  )`,

  // ─── ICGLR CERTIFICATES ─────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS icglr_certificates (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cert_no         VARCHAR(100) UNIQUE NOT NULL,
    manifest_id     UUID REFERENCES export_manifests(id) ON DELETE SET NULL,
    issuing_country VARCHAR(100) DEFAULT 'Rwanda',
    destination     VARCHAR(100),
    mineral_type    VARCHAR(50),
    weight_kg       DECIMAL(12,3),
    value_usd       DECIMAL(15,2),
    status          VARCHAR(30) DEFAULT 'ISSUED'
                      CHECK (status IN ('ISSUED','VALID','EXPIRED','REVOKED')),
    issue_date      DATE DEFAULT CURRENT_DATE,
    expiry_date     DATE,
    issued_by       UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
  )`,

  // ─── ALERTS / FLAGS ─────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS alerts (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type        VARCHAR(30) NOT NULL
                  CHECK (type IN ('CRITICAL','HIGH','MEDIUM','LOW')),
    title       VARCHAR(255) NOT NULL,
    description TEXT,
    batch_id    UUID REFERENCES mineral_batches(id) ON DELETE SET NULL,
    operator_id UUID REFERENCES operators(id) ON DELETE SET NULL,
    status      VARCHAR(30) DEFAULT 'OPEN'
                  CHECK (status IN ('OPEN','IN_REVIEW','RESOLVED','DISMISSED')),
    resolved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    resolved_at TIMESTAMPTZ,
    created_at  TIMESTAMPTZ DEFAULT NOW()
  )`,

  // ─── AUDIT LOG ──────────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    username    VARCHAR(80),
    action      VARCHAR(100) NOT NULL,
    entity_type VARCHAR(80),
    entity_id   UUID,
    details     JSONB DEFAULT '{}',
    ip_address  INET,
    created_at  TIMESTAMPTZ DEFAULT NOW()
  )`,

  // ─── INDEXES ────────────────────────────────────────────────────────────────
  `CREATE INDEX IF NOT EXISTS idx_batches_code      ON mineral_batches(batch_code)`,
  `CREATE INDEX IF NOT EXISTS idx_batches_status    ON mineral_batches(status)`,
  `CREATE INDEX IF NOT EXISTS idx_batches_type      ON mineral_batches(mineral_type)`,
  `CREATE INDEX IF NOT EXISTS idx_batches_mine      ON mineral_batches(mine_id)`,
  `CREATE INDEX IF NOT EXISTS idx_custody_batch     ON custody_events(batch_id)`,
  `CREATE INDEX IF NOT EXISTS idx_custody_date      ON custody_events(event_date)`,
  `CREATE INDEX IF NOT EXISTS idx_manifests_no      ON export_manifests(manifest_no)`,
  `CREATE INDEX IF NOT EXISTS idx_manifests_status  ON export_manifests(status)`,
  `CREATE INDEX IF NOT EXISTS idx_alerts_status     ON alerts(status)`,
  `CREATE INDEX IF NOT EXISTS idx_audit_user        ON audit_logs(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_audit_created     ON audit_logs(created_at)`,
];

async function migrate() {
  console.log('🚀 Running migrations…');
  for (const sql of migrations) {
    try {
      await pool.query(sql);
      const label = sql.trim().split('\n')[0].slice(0, 70);
      console.log('  ✓', label);
    } catch (err) {
      console.error('  ✗ Migration failed:', err.message);
      console.error('    SQL:', sql.trim().slice(0, 120));
      process.exit(1);
    }
  }
  console.log('✅ All migrations complete');
  await pool.end();
}

migrate();
