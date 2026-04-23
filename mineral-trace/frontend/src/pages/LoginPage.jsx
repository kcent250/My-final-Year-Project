import { useState } from 'react';
import { useAuth } from '../App.jsx';
import { api } from '../App.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const [tab, setTab] = useState('signin');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Sign in fields
  const [username, setUsername] = useState('rmb_admin');
  const [password, setPassword] = useState('Admin@RMB2024');

  // Register fields
  const [reg, setReg] = useState({ fullName: '', email: '', username: '', role: 'MINE_OPERATOR', password: '' });

  const doLogin = async (u = username, p = password) => {
    if (!u || !p) { setError('Please fill all fields'); return; }
    setLoading(true); setError('');
    try {
      const data = await api('/auth/login', { method: 'POST', body: { username: u, password: p } });
      login(data.user, data.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const doRegister = async () => {
    if (!reg.fullName || !reg.email || !reg.username || !reg.password) {
      setError('Please fill all fields'); return;
    }
    setLoading(true); setError('');
    try {
      const data = await api('/auth/register', { method: 'POST', body: reg });
      login(data.user, data.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'var(--bg)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      backgroundImage: 'radial-gradient(ellipse 60% 50% at 50% 0%,rgba(200,144,42,.08) 0%,transparent 70%)',
    }}>
      <div style={{
        width: '100%', maxWidth: 420,
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 20, padding: '40px 36px',
        boxShadow: 'var(--shadow), var(--shadow-g)',
        animation: 'scaleIn .3s ease', position: 'relative', overflow: 'hidden',
      }}>
        {/* Glow */}
        <div style={{ position: 'absolute', top: -60, right: -60, width: 200, height: 200, background: 'radial-gradient(circle,rgba(200,144,42,.12),transparent 70%)', pointerEvents: 'none' }} />

        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
          <div style={{ width: 46, height: 46, background: 'linear-gradient(135deg,var(--gold),#7A5010)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, boxShadow: '0 4px 16px rgba(200,144,42,.35)' }}>💎</div>
          <div>
            <div style={{ fontFamily: 'Syne,sans-serif', fontSize: 22, fontWeight: 800 }}>Mineral Trace</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.08em' }}>Rwanda Minerals Board</div>
          </div>
        </div>

        <div style={{ fontFamily: 'Syne,sans-serif', fontSize: 17, fontWeight: 700, marginBottom: 6 }}>Welcome back</div>
        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 28 }}>Sign in to access the RMB Traceability Platform</div>

        {/* Tabs */}
        <div style={{ display: 'flex', background: 'var(--bg-surface)', borderRadius: 8, padding: 3, marginBottom: 24 }}>
          {['signin','register'].map(t => (
            <button key={t} onClick={() => { setTab(t); setError(''); }} style={{
              flex: 1, padding: 7, borderRadius: 6, border: tab === t ? '1px solid var(--border)' : 'none',
              background: tab === t ? 'var(--gold-dim)' : 'none',
              color: tab === t ? 'var(--gold-lt)' : 'var(--text-muted)',
              fontFamily: 'DM Sans,sans-serif', fontSize: 12, fontWeight: 600, cursor: 'pointer', letterSpacing: '.04em',
            }}>{t === 'signin' ? 'Sign In' : 'Register'}</button>
          ))}
        </div>

        {error && <div className="alert alert-err" style={{ marginBottom: 14 }}>⚠️ {error}</div>}

        {tab === 'signin' ? (
          <>
            <div className="fg" style={{ marginBottom: 12 }}>
              <label className="flabel">Username or Email</label>
              <input className="finput" value={username} onChange={e => setUsername(e.target.value)}
                placeholder="e.g. rmb_admin" onKeyDown={e => e.key === 'Enter' && doLogin()} />
            </div>
            <div className="fg" style={{ marginBottom: 20 }}>
              <label className="flabel">Password</label>
              <input className="finput" type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="••••••••" onKeyDown={e => e.key === 'Enter' && doLogin()} />
            </div>
            <button className="btn btn-gold" style={{ width: '100%', justifyContent: 'center', padding: 10 }}
              onClick={() => doLogin()} disabled={loading}>
              {loading ? '…' : '🔐 Sign In'}
            </button>
          </>
        ) : (
          <>
            <div className="form-grid" style={{ gap: 11 }}>
              <div className="fg">
                <label className="flabel">Full Name</label>
                <input className="finput" value={reg.fullName} onChange={e => setReg(r => ({ ...r, fullName: e.target.value }))} placeholder="Jean Baptiste …" />
              </div>
              <div className="fg">
                <label className="flabel">Email</label>
                <input className="finput" type="email" value={reg.email} onChange={e => setReg(r => ({ ...r, email: e.target.value }))} placeholder="name@rmb.gov.rw" />
              </div>
              <div className="fg">
                <label className="flabel">Username</label>
                <input className="finput" value={reg.username} onChange={e => setReg(r => ({ ...r, username: e.target.value }))} placeholder="username" />
              </div>
              <div className="fg">
                <label className="flabel">Role</label>
                <select className="finput" value={reg.role} onChange={e => setReg(r => ({ ...r, role: e.target.value }))}>
                  <option value="MINE_OPERATOR">Mine Operator</option>
                  <option value="NEGOCIANT">Négociant</option>
                  <option value="EXPORTER">Exporter</option>
                  <option value="RMB_OFFICER">RMB Officer</option>
                </select>
              </div>
              <div className="fg form-full">
                <label className="flabel">Password</label>
                <input className="finput" type="password" value={reg.password} onChange={e => setReg(r => ({ ...r, password: e.target.value }))} placeholder="Min. 8 characters" />
              </div>
            </div>
            <button className="btn btn-gold" style={{ width: '100%', justifyContent: 'center', padding: 10, marginTop: 16 }}
              onClick={doRegister} disabled={loading}>
              {loading ? '…' : 'Create Account'}
            </button>
          </>
        )}

        {/* Gov seal */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(200,144,42,.07)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px', marginTop: 20, fontSize: 11, color: 'var(--text-muted)' }}>
          🇷🇼 <div><strong style={{ color: 'var(--text)', fontSize: 12 }}>Official Government System</strong><br />Authorized personnel only. All access is logged.</div>
        </div>

        {/* Demo accounts */}
        <div style={{ marginTop: 16, background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', marginBottom: 8 }}>Demo Accounts</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[['rmb_admin','Admin'],['jp_habimana','RMB Officer'],['mc_uwimana','Mine Op.'],['ak_nkurunziza','Exporter']].map(([u, label]) => (
              <button key={u} className="btn btn-ghost" style={{ fontSize: 10, padding: '4px 9px' }}
                onClick={() => doLogin(u, 'Admin@RMB2024')}>{label}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
