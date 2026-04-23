# Mineral Trace Platform
### Rwanda Minerals Board – Full-Stack Mineral Traceability System

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Database | PostgreSQL 14+ |
| Backend | Node.js + Express |
| Auth | JWT (bcryptjs) |
| Frontend | React 18 + Vite |
| Charts | Recharts |
| Routing | React Router v6 |

---

## Quick Start

### 1. Prerequisites

- Node.js 18+
- PostgreSQL 14+ running locally

### 2. Database Setup

```bash
# Create the database
psql -U postgres -c "CREATE DATABASE mineral_trace;"
```

### 3. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env and set your DB_PASSWORD and JWT_SECRET

# Run migrations (creates all tables)
npm run migrate

# Seed demo data
npm run seed

# Start dev server (port 3001)
npm run dev
```

### 4. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start dev server (port 5173)
npm run dev
```

### 5. Access the app

Open http://localhost:5173

**Demo Accounts:**

| Username | Password | Role |
|----------|----------|------|
| rmb_admin | Admin@RMB2024 | Admin |
| jp_habimana | Admin@RMB2024 | RMB Officer |
| mc_uwimana | Admin@RMB2024 | Mine Operator |
| ak_nkurunziza | Admin@RMB2024 | Exporter |
| ig_mutoni | Admin@RMB2024 | Négociant |

---

## API Endpoints

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | /api/auth/login | Login |
| POST | /api/auth/register | Register |
| GET | /api/auth/me | Get current user |

### Batches
| Method | Path | Description |
|--------|------|-------------|
| GET | /api/batches | List all batches (filterable) |
| GET | /api/batches/:id | Get batch + custody chain |
| POST | /api/batches | Register new batch |
| PATCH | /api/batches/:id | Update batch |
| DELETE | /api/batches/:id | Delete batch (Admin only) |
| POST | /api/batches/:id/custody | Add custody event |

### Operators
| Method | Path | Description |
|--------|------|-------------|
| GET | /api/operators | List operators |
| GET | /api/operators/:id | Get operator |
| POST | /api/operators | Add operator |
| PATCH | /api/operators/:id | Update operator |

### Manifests
| Method | Path | Description |
|--------|------|-------------|
| GET | /api/manifests | List export manifests |
| GET | /api/manifests/:id | Get manifest + batches |
| POST | /api/manifests | Create manifest |
| PATCH | /api/manifests/:id/status | Update manifest status |

### Other
| Method | Path | Description |
|--------|------|-------------|
| GET | /api/certificates | List ICGLR certificates |
| POST | /api/certificates | Issue certificate |
| GET | /api/alerts | List alerts |
| POST | /api/alerts | Create alert |
| PATCH | /api/alerts/:id | Update alert status |
| GET | /api/audit | Audit log |
| GET | /api/mines | List mine sites |
| POST | /api/mines | Add mine site |
| GET | /api/analytics/dashboard | Dashboard stats |

---

## Role Permissions

| Role | Can Do |
|------|--------|
| ADMIN | Everything |
| RMB_OFFICER | Create/update batches, operators, manifests, certs, alerts |
| MINE_OPERATOR | Register batches, add custody events |
| EXPORTER | Create manifests |
| NEGOCIANT | Add custody events |
| AUDITOR | Read-only: audit log, all data |

---

## Database Schema

```
users → mineral_batches → custody_events
                       ↘ manifest_batches → export_manifests → icglr_certificates
operators → mines
alerts
audit_logs
```

---

## Production Deployment

```bash
# Backend: set NODE_ENV=production and use PM2
npm install -g pm2
pm2 start src/index.js --name mineral-trace-api

# Frontend: build static files
npm run build
# Serve dist/ with nginx or any static host
```

---

## Features

- 🔐 JWT authentication with role-based access control
- 🪨 Mineral batch registry with unique RMB batch codes
- 🔍 Real-time chain of custody tracking
- 🚢 Export manifest management
- 📜 ICGLR certificate issuance
- 👥 Operator license management
- ⚠️ Alert & flag system
- 📋 Full audit logging (every action tracked)
- 📊 Analytics dashboard with charts
- 🗺️ Mine site management
- 🌍 Multi-language ready (EN/RW/FR strings)
