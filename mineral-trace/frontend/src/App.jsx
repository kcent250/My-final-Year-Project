import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage.jsx';
import AppShell from './components/AppShell.jsx';

// ─── Auth Context ─────────────────────────────────────────────────────────────
const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

// ─── Toast Context ────────────────────────────────────────────────────────────
const ToastCtx = createContext(null);
export const useToast = () => useContext(ToastCtx);

// ─── API helper ──────────────────────────────────────────────────────────────
export const api = async (path, options = {}) => {
  const token = localStorage.getItem('mt_token');
  const res = await fetch(`/api${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
};

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('mt_user') || 'null'); } catch { return null; }
  });
  const [toasts, setToasts] = useState([]);

  const login = useCallback((userData, token) => {
    localStorage.setItem('mt_token', token);
    localStorage.setItem('mt_user', JSON.stringify(userData));
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('mt_token');
    localStorage.removeItem('mt_user');
    setUser(null);
  }, []);

  const toast = useCallback((title, body, type = 'ok') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, title, body, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4500);
  }, []);

  return (
    <AuthCtx.Provider value={{ user, login, logout }}>
      <ToastCtx.Provider value={{ toast }}>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
            <Route path="/*" element={user ? <AppShell /> : <Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
        <ToastContainer toasts={toasts} />
      </ToastCtx.Provider>
    </AuthCtx.Provider>
  );
}

// ─── Toast Container ──────────────────────────────────────────────────────────
function ToastContainer({ toasts }) {
  if (!toasts.length) return null;
  return (
    <div style={{ position: 'fixed', bottom: 22, right: 22, zIndex: 999, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {toasts.map(t => (
        <div key={t.id} className="fade-up" style={{
          background: 'var(--bg-card)',
          border: `1px solid ${t.type === 'ok' ? 'var(--ok)' : t.type === 'warn' ? 'var(--warn)' : 'var(--err)'}`,
          borderRadius: 10, padding: '13px 16px',
          display: 'flex', gap: 10, alignItems: 'flex-start',
          boxShadow: 'var(--shadow)', minWidth: 270,
        }}>
          <span style={{ fontSize: 17 }}>
            {t.type === 'ok' ? '✅' : t.type === 'warn' ? '⚠️' : '❌'}
          </span>
          <div>
            <div style={{ fontWeight: 700, fontSize: 12.5 }}>{t.title}</div>
            {t.body && <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>{t.body}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}
