import { useState } from 'react';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../App.jsx';

import Dashboard    from '../pages/Dashboard.jsx';
import Minerals     from '../pages/Minerals.jsx';
import Tracker      from '../pages/Tracker.jsx';
import RegisterBatch from '../pages/RegisterBatch.jsx';
import Exports      from '../pages/Exports.jsx';
import Certificates from '../pages/Certificates.jsx';
import Operators    from '../pages/Operators.jsx';
import Analytics    from '../pages/Analytics.jsx';
import Alerts       from '../pages/Alerts.jsx';
import AuditLog     from '../pages/AuditLog.jsx';
import Settings     from '../pages/Settings.jsx';

const NAV = [
  { group: 'Main' },
  { path: '/',            icon: '📊', label: 'Dashboard' },
  { path: '/minerals',    icon: '🪨', label: 'Minerals Registry' },
  { path: '/tracker',     icon: '🔍', label: 'Chain of Custody' },
  { path: '/register',    icon: '➕', label: 'Register Batch' },
  { group: 'Operations' },
  { path: '/exports',     icon: '🚢', label: 'Export Manifests' },
  { path: '/certificates',icon: '📜', label: 'ICGLR Certificates' },
  { path: '/operators',   icon: '👥', label: 'Operators' },
  { group: 'Analytics' },
  { path: '/analytics',   icon: '📈', label: 'Reports & Stats' },
  { group: 'Admin' },
  { path: '/alerts',      icon: '⚠️', label: 'Alerts & Flags', badge: true },
  { path: '/audit',       icon: '📋', label: 'Audit Log' },
  { path: '/settings',    icon: '⚙️', label: 'Settings' },
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [search, setSearch] = useState('');

  const initials = user?.fullName
    ? user.fullName.split(' ').map(w => w[0]).slice(0,2).join('')
    : 'U';

  const pageTitle = (() => {
    const found = NAV.find(n => n.path === location.pathname);
    return found?.label || 'Dashboard';
  })();

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* SIDEBAR */}
      <nav style={{
        position: 'fixed', left: 0, top: 0, bottom: 0, width: 'var(--sidebar-w)',
        background: 'var(--bg-card)', borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column', zIndex: 100, overflow: 'hidden',
      }}>
        {/* Logo */}
        <div style={{ padding: '20px 18px 16px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 10 }}>
            <div style={{
              width: 38, height: 38, background: 'linear-gradient(135deg,var(--gold),#7A5010)',
              borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 17, boxShadow: '0 3px 10px rgba(200,144,42,.3)',
            }}>💎</div>
            <div>
              <div style={{ fontFamily: 'Syne,sans-serif', fontSize: 13, fontWeight: 800, color: 'var(--gold-lt)', lineHeight: 1.2 }}>Mineral Trace</div>
              <div style={{ fontSize: 9.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.08em' }}>Rwanda Minerals Board</div>
            </div>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: 'rgba(200,144,42,.1)', border: '1px solid var(--border)', borderRadius: 20, padding: '3px 10px', fontSize: 10, color: 'var(--gold)', letterSpacing: '.04em' }}>
            🇷🇼 Government of Rwanda
          </div>
        </div>

        {/* Nav */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>
          {NAV.map((item, i) => {
            if (item.group) {
              return <div key={i} style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-dim)', letterSpacing: '.12em', textTransform: 'uppercase', padding: '10px 8px 4px', marginTop: 4 }}>{item.group}</div>;
            }
            const isActive = location.pathname === item.path;
            return (
              <div key={item.path} onClick={() => navigate(item.path)} style={{
                display: 'flex', alignItems: 'center', gap: 9,
                padding: '8px 10px', borderRadius: 8, cursor: 'pointer',
                transition: '.18s', fontSize: 13, marginBottom: 1,
                border: '1px solid transparent', position: 'relative',
                background: isActive ? 'var(--gold-dim)' : 'transparent',
                color: isActive ? 'var(--gold-lt)' : 'var(--text-muted)',
                borderColor: isActive ? 'var(--border)' : 'transparent',
                fontWeight: isActive ? 500 : 400,
              }}>
                {isActive && <div style={{ position: 'absolute', left: 0, top: '22%', bottom: '22%', width: 3, background: 'var(--gold)', borderRadius: '0 3px 3px 0' }} />}
                <span style={{ fontSize: 15, width: 18, textAlign: 'center', flexShrink: 0 }}>{item.icon}</span>
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.badge && <span style={{ background: 'var(--err)', color: '#fff', fontSize: 9.5, padding: '1px 6px', borderRadius: 10, fontWeight: 700 }}>!</span>}
              </div>
            );
          })}
        </div>

        {/* User footer */}
        <div style={{ padding: '14px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '9px 10px', borderRadius: 8, border: '1px solid var(--border)' }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg,var(--gold),#5C3200)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#fff', flexShrink: 0 }}>{initials}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.fullName || user?.username}</div>
              <div style={{ fontSize: 9.5, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '.06em' }}>{user?.role?.replace('_',' ')}</div>
            </div>
            <button onClick={logout} className="btn btn-ghost" style={{ padding: '4px 8px', fontSize: 11 }}>↩</button>
          </div>
        </div>
      </nav>

      {/* MAIN */}
      <main style={{ marginLeft: 'var(--sidebar-w)', minHeight: '100vh', display: 'flex', flexDirection: 'column', flex: 1 }}>
        {/* Header */}
        <header style={{
          position: 'sticky', top: 0, zIndex: 90,
          background: 'rgba(11,9,6,.88)', backdropFilter: 'blur(14px)',
          borderBottom: '1px solid var(--border)', padding: '0 26px',
          height: 58, display: 'flex', alignItems: 'center', gap: 14,
        }}>
          <div style={{ fontFamily: 'Syne,sans-serif', fontSize: 16, fontWeight: 700, flex: 1 }}>{pageTitle}</div>
          <div className="search-wrap" style={{ width: 240 }}>
            <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>🔍</span>
            <input
              type="text"
              placeholder="Search batch, mine, location…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && search.trim()) {
                  navigate(`/tracker?q=${encodeURIComponent(search.trim())}`);
                  setSearch('');
                }
              }}
            />
          </div>
          <button className="btn btn-gold" onClick={() => navigate('/register')}>➕ Register</button>
          <button className="btn btn-ghost" onClick={() => navigate('/alerts')} style={{ position: 'relative' }}>
            🔔
            <span className="pulse-anim" style={{ position: 'absolute', top: 3, right: 3, width: 7, height: 7, borderRadius: '50%', background: 'var(--err)', border: '2px solid var(--bg-card)' }} />
          </button>
        </header>

        {/* Pages */}
        <Routes>
          <Route path="/"             element={<Dashboard />} />
          <Route path="/minerals"     element={<Minerals />} />
          <Route path="/tracker"      element={<Tracker />} />
          <Route path="/register"     element={<RegisterBatch />} />
          <Route path="/exports"      element={<Exports />} />
          <Route path="/certificates" element={<Certificates />} />
          <Route path="/operators"    element={<Operators />} />
          <Route path="/analytics"    element={<Analytics />} />
          <Route path="/alerts"       element={<Alerts />} />
          <Route path="/audit"        element={<AuditLog />} />
          <Route path="/settings"     element={<Settings />} />
          <Route path="*"             element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
