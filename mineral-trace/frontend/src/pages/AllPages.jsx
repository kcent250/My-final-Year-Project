// ─── ICGLR CERTIFICATES ───────────────────────────────────────────────────────
import { useState, useEffect } from 'react';
import { api, useToast } from '../App.jsx';
import { Badge, LoadingWrap, EmptyState } from '../components/Shared.jsx';
import Modal from '../components/Modal.jsx';

export function Certificates() {
  const { toast } = useToast();
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newModal, setNewModal] = useState(false);
  const [form, setForm] = useState({ destination:'', mineralType:'', weightKg:'', valueUsd:'', expiryDate:'' });

  const load = async () => {
    setLoading(true);
    try { const d = await api('/certificates'); setCerts(d.data||[]); }
    catch(e) { toast('Error', e.message, 'err'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const create = async () => {
    if (!form.destination || !form.mineralType) { toast('Validation','Destination and type required','err'); return; }
    try {
      await api('/certificates', { method:'POST', body:form });
      toast('Certificate Issued','New ICGLR certificate issued');
      setNewModal(false); load();
    } catch(e) { toast('Error', e.message, 'err'); }
  };

  return (
    <div className="page-wrap">
      <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:18 }}>
        <button className="btn btn-gold" onClick={() => setNewModal(true)}>📜 Issue Certificate</button>
      </div>

      {/* Cert cards grid */}
      {loading ? <LoadingWrap /> : certs.length===0 ? <EmptyState icon="📜" message="No certificates found" /> : (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(340px,1fr))', gap:16 }}>
          {certs.map(c => (
            <div key={c.id} className="cert-card">
              <div className="cert-watermark">ICGLR</div>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:16 }}>
                <div>
                  <div style={{ fontFamily:'DM Mono,monospace', fontSize:11, color:'var(--gold)', marginBottom:4 }}>{c.cert_no}</div>
                  <Badge status={c.status} />
                </div>
                <span style={{ fontSize:24 }}>🇷🇼</span>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, fontSize:12 }}>
                {[
                  ['Destination', c.destination],
                  ['Mineral', c.mineral_type],
                  ['Weight', c.weight_kg ? `${Number(c.weight_kg).toLocaleString()} kg` : '—'],
                  ['Value', c.value_usd ? `$${Number(c.value_usd).toLocaleString()}` : '—'],
                  ['Issue Date', c.issue_date?.slice(0,10) || '—'],
                  ['Expiry', c.expiry_date?.slice(0,10) || '—'],
                ].map(([lbl,val]) => (
                  <div key={lbl}>
                    <div style={{ fontSize:9.5, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:2 }}>{lbl}</div>
                    <div style={{ fontWeight:500 }}>{val}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={newModal} onClose={() => setNewModal(false)} title="📜 Issue ICGLR Certificate"
        footer={<>
          <button className="btn btn-ghost" onClick={() => setNewModal(false)}>Cancel</button>
          <button className="btn btn-gold" onClick={create}>Issue Certificate</button>
        </>}>
        <div className="form-grid">
          <div className="fg"><label className="flabel">Destination Country *</label>
            <input className="finput" value={form.destination} onChange={e => setForm(f=>({...f,destination:e.target.value}))} placeholder="e.g. Germany" /></div>
          <div className="fg"><label className="flabel">Mineral Type *</label>
            <select className="finput" value={form.mineralType} onChange={e => setForm(f=>({...f,mineralType:e.target.value}))}>
              <option value="">Select…</option>
              {['CASSITERITE','COLTAN','WOLFRAMITE','GOLD','BERYL','LITHIUM','NIOBIUM'].map(t=><option key={t} value={t}>{t}</option>)}
            </select></div>
          <div className="fg"><label className="flabel">Weight (kg)</label>
            <input className="finput" type="number" value={form.weightKg} onChange={e => setForm(f=>({...f,weightKg:e.target.value}))} /></div>
          <div className="fg"><label className="flabel">Value (USD)</label>
            <input className="finput" type="number" value={form.valueUsd} onChange={e => setForm(f=>({...f,valueUsd:e.target.value}))} /></div>
          <div className="fg form-full"><label className="flabel">Expiry Date</label>
            <input className="finput" type="date" value={form.expiryDate} onChange={e => setForm(f=>({...f,expiryDate:e.target.value}))} /></div>
        </div>
      </Modal>
    </div>
  );
}

// ─── OPERATORS ────────────────────────────────────────────────────────────────
export function Operators() {
  const { toast } = useToast();
  const [ops, setOps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [newModal, setNewModal] = useState(false);
  const [form, setForm] = useState({ name:'', email:'', phone:'', licenseNo:'', type:'MINING_COMPANY', province:'', licenseExpiry:'' });

  const load = async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams({ limit:100, ...(search?{search}:{}) });
      const d = await api(`/operators?${p}`);
      setOps(d.data||[]);
    } catch(e) { toast('Error',e.message,'err'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [search]);

  const addOp = async () => {
    if (!form.name || !form.licenseNo) { toast('Validation','Name and license number required','err'); return; }
    try {
      await api('/operators', { method:'POST', body:form });
      toast('Operator Added', form.name); setNewModal(false); load();
    } catch(e) { toast('Error',e.message,'err'); }
  };

  const suspend = async (op) => {
    const newStatus = op.status==='ACTIVE' ? 'SUSPENDED':'ACTIVE';
    try {
      await api(`/operators/${op.id}`, { method:'PATCH', body:{status:newStatus} });
      toast('Updated',`${op.name} → ${newStatus}`); load();
    } catch(e) { toast('Error',e.message,'err'); }
  };

  return (
    <div className="page-wrap">
      <div className="card" style={{ marginBottom:18 }}>
        <div className="card-body" style={{ paddingTop:14, paddingBottom:14 }}>
          <div className="filter-row">
            <div className="search-wrap" style={{ flex:1 }}>
              <span style={{ color:'var(--text-muted)' }}>🔍</span>
              <input placeholder="Search operators…" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <button className="btn btn-gold" onClick={() => setNewModal(true)}>👤 Add Operator</button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head"><div className="card-title">👥 Licensed Operators</div><span style={{fontSize:12,color:'var(--text-muted)'}}>{ops.length} operators</span></div>
        <div className="tbl-wrap">
          {loading ? <LoadingWrap /> : ops.length===0 ? <EmptyState icon="👥" /> : (
            <table>
              <thead><tr><th>Name</th><th>License No.</th><th>Type</th><th>Province</th><th>Email</th><th>Expiry</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {ops.map(o => (
                  <tr key={o.id}>
                    <td style={{fontWeight:500}}>{o.name}</td>
                    <td><span className="batch">{o.license_no}</span></td>
                    <td style={{fontSize:11,color:'var(--text-muted)'}}>{o.type?.replace(/_/g,' ')}</td>
                    <td style={{fontSize:12}}>{o.province||'—'}</td>
                    <td style={{fontSize:11,color:'var(--text-muted)'}}>{o.email||'—'}</td>
                    <td style={{fontFamily:'DM Mono,monospace',fontSize:10.5,color:o.license_expiry&&new Date(o.license_expiry)<new Date()?'var(--err)':'var(--text-muted)'}}>{o.license_expiry?.slice(0,10)||'—'}</td>
                    <td><Badge status={o.status} /></td>
                    <td><button className="btn btn-ghost" style={{fontSize:10,padding:'3px 8px'}} onClick={() => suspend(o)}>{o.status==='ACTIVE'?'Suspend':'Activate'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Modal open={newModal} onClose={() => setNewModal(false)} title="👤 Add Operator"
        footer={<><button className="btn btn-ghost" onClick={() => setNewModal(false)}>Cancel</button><button className="btn btn-gold" onClick={addOp}>Add Operator</button></>} wide>
        <div className="form-grid">
          <div className="fg"><label className="flabel">Company Name *</label><input className="finput" value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="Company name" /></div>
          <div className="fg"><label className="flabel">License No. *</label><input className="finput" value={form.licenseNo} onChange={e=>setForm(f=>({...f,licenseNo:e.target.value}))} placeholder="RMB-MN-2024-001" /></div>
          <div className="fg"><label className="flabel">Email</label><input className="finput" type="email" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} /></div>
          <div className="fg"><label className="flabel">Phone</label><input className="finput" value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))} placeholder="+250…" /></div>
          <div className="fg"><label className="flabel">Type</label>
            <select className="finput" value={form.type} onChange={e=>setForm(f=>({...f,type:e.target.value}))}>
              {['MINING_COMPANY','COOPERATIVE','NEGOCIANT','EXPORTER','TRADER'].map(t=><option key={t} value={t}>{t.replace(/_/g,' ')}</option>)}
            </select></div>
          <div className="fg"><label className="flabel">Province</label>
            <select className="finput" value={form.province} onChange={e=>setForm(f=>({...f,province:e.target.value}))}>
              <option value="">Select…</option>
              {['Kigali','Eastern','Western','Northern','Southern'].map(p=><option key={p} value={p}>{p}</option>)}
            </select></div>
          <div className="fg form-full"><label className="flabel">License Expiry</label><input className="finput" type="date" value={form.licenseExpiry} onChange={e=>setForm(f=>({...f,licenseExpiry:e.target.value}))} /></div>
        </div>
      </Modal>
    </div>
  );
}

// ─── ALERTS ───────────────────────────────────────────────────────────────────
export function Alerts() {
  const { toast } = useToast();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('OPEN');
  const [newModal, setNewModal] = useState(false);
  const [form, setForm] = useState({ type:'HIGH', title:'', description:'' });

  const load = async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams({ ...(filter?{status:filter}:{}) });
      const d = await api(`/alerts?${p}`);
      setAlerts(d.data||[]);
    } catch(e) { toast('Error',e.message,'err'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [filter]);

  const updateStatus = async (id, status) => {
    try {
      await api(`/alerts/${id}`, { method:'PATCH', body:{status} });
      toast('Alert Updated', status); load();
    } catch(e) { toast('Error',e.message,'err'); }
  };

  const createAlert = async () => {
    if (!form.title) { toast('Validation','Title required','err'); return; }
    try {
      await api('/alerts', { method:'POST', body:form });
      toast('Alert Created', form.title); setNewModal(false); load();
    } catch(e) { toast('Error',e.message,'err'); }
  };

  const typeColors = { CRITICAL:'var(--err)', HIGH:'var(--warn)', MEDIUM:'var(--info)', LOW:'var(--ok)' };

  return (
    <div className="page-wrap">
      <div style={{ display:'flex', gap:8, marginBottom:18, alignItems:'center', flexWrap:'wrap' }}>
        <div className="tab-bar" style={{ marginBottom:0, flex:1 }}>
          {['OPEN','IN_REVIEW','RESOLVED',''].map(s => (
            <button key={s} className={`tab ${filter===s?'active':''}`} onClick={()=>setFilter(s)}>
              {s||'All'}
            </button>
          ))}
        </div>
        <button className="btn btn-gold" onClick={() => setNewModal(true)}>⚠️ Create Alert</button>
      </div>

      <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
        {loading ? <LoadingWrap /> : alerts.length===0 ? <EmptyState icon="✅" message="No alerts found" /> :
          alerts.map(a => (
            <div key={a.id} style={{ background:'var(--bg-card)', border:`1px solid ${typeColors[a.type]}44`, borderLeft:`3px solid ${typeColors[a.type]}`, borderRadius:'var(--r)', padding:'14px 18px', display:'flex', alignItems:'flex-start', gap:14 }}>
              <div style={{ flex:1 }}>
                <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
                  <Badge status={a.type} />
                  <span style={{ fontWeight:600, fontSize:13 }}>{a.title}</span>
                </div>
                {a.description && <div style={{ fontSize:12, color:'var(--text-muted)', marginBottom:6 }}>{a.description}</div>}
                <div style={{ fontSize:10.5, color:'var(--text-dim)', fontFamily:'DM Mono,monospace' }}>
                  {new Date(a.created_at).toLocaleDateString()} · <Badge status={a.status} />
                  {a.batch_code && <> · <span className="batch">{a.batch_code}</span></>}
                </div>
              </div>
              <div style={{ display:'flex', gap:6, flexShrink:0 }}>
                {a.status === 'OPEN' && <button className="btn btn-ghost" style={{fontSize:10,padding:'3px 8px'}} onClick={() => updateStatus(a.id,'IN_REVIEW')}>Review</button>}
                {a.status !== 'RESOLVED' && <button className="btn btn-ghost" style={{fontSize:10,padding:'3px 8px'}} onClick={() => updateStatus(a.id,'RESOLVED')}>Resolve</button>}
                {a.status !== 'DISMISSED' && <button className="btn btn-ghost" style={{fontSize:10,padding:'3px 8px'}} onClick={() => updateStatus(a.id,'DISMISSED')}>Dismiss</button>}
              </div>
            </div>
          ))
        }
      </div>

      <Modal open={newModal} onClose={() => setNewModal(false)} title="⚠️ Create Alert"
        footer={<><button className="btn btn-ghost" onClick={() => setNewModal(false)}>Cancel</button><button className="btn btn-gold" onClick={createAlert}>Create</button></>}>
        <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <div className="fg"><label className="flabel">Severity</label>
            <select className="finput" value={form.type} onChange={e=>setForm(f=>({...f,type:e.target.value}))}>
              {['CRITICAL','HIGH','MEDIUM','LOW'].map(t=><option key={t} value={t}>{t}</option>)}
            </select></div>
          <div className="fg"><label className="flabel">Title *</label><input className="finput" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} placeholder="Alert title…" /></div>
          <div className="fg"><label className="flabel">Description</label><textarea className="finput" value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} placeholder="Detailed description…" /></div>
        </div>
      </Modal>
    </div>
  );
}

// ─── AUDIT LOG ────────────────────────────────────────────────────────────────
export function AuditLog() {
  const { toast } = useToast();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams({ limit:100, ...(search?{action:search}:{}) });
      const d = await api(`/audit?${p}`);
      setLogs(d.data||[]);
    } catch(e) { toast('Error',e.message,'err'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [search]);

  const actionColor = (a) => {
    if (a.includes('DELETE')) return 'var(--err)';
    if (a.includes('CREATE')) return 'var(--ok)';
    if (a.includes('UPDATE')) return 'var(--warn)';
    return 'var(--text-muted)';
  };

  return (
    <div className="page-wrap">
      <div className="card" style={{ marginBottom:18 }}>
        <div className="card-body" style={{ paddingTop:14, paddingBottom:14 }}>
          <div className="filter-row">
            <div className="search-wrap" style={{ flex:1 }}>
              <span style={{ color:'var(--text-muted)' }}>🔍</span>
              <input placeholder="Filter by action…" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <button className="btn btn-ghost" onClick={load}>🔄 Refresh</button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head"><div className="card-title">📋 Audit Log</div><span style={{fontSize:12,color:'var(--text-muted)'}}>{logs.length} entries</span></div>
        <div className="tbl-wrap">
          {loading ? <LoadingWrap /> : logs.length===0 ? <EmptyState icon="📋" /> : (
            <table>
              <thead><tr><th>Time</th><th>User</th><th>Action</th><th>Entity</th><th>IP Address</th></tr></thead>
              <tbody>
                {logs.map(l => (
                  <tr key={l.id}>
                    <td style={{fontFamily:'DM Mono,monospace',fontSize:10.5,color:'var(--text-muted)'}}>{new Date(l.created_at).toLocaleString()}</td>
                    <td style={{fontSize:12}}>{l.full_name||l.username||'System'}</td>
                    <td><span style={{fontFamily:'DM Mono,monospace',fontSize:10.5,color:actionColor(l.action)}}>{l.action}</span></td>
                    <td style={{fontSize:11,color:'var(--text-muted)'}}>{l.entity_type||'—'}</td>
                    <td style={{fontFamily:'DM Mono,monospace',fontSize:10.5,color:'var(--text-dim)'}}>{l.ip_address||'—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── ANALYTICS ────────────────────────────────────────────────────────────────
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';

export function Analytics() {
  const { toast } = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/analytics/dashboard')
      .then(setStats)
      .catch(e => toast('Error', e.message, 'err'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-wrap"><LoadingWrap /></div>;
  if (!stats) return null;

  const b = stats.batches||{};
  const exported = parseInt(b.exported||0);
  const total = parseInt(b.total||0);
  const compliancePct = total ? Math.round((exported/total)*100) : 0;

  return (
    <div className="page-wrap">
      {/* Key metrics */}
      <div className="g3" style={{ marginBottom:24 }}>
        <div className="report-metric">
          <div className="report-metric-val" style={{ color:'var(--gold)' }}>{compliancePct}%</div>
          <div className="report-metric-lbl">Export Rate</div>
        </div>
        <div className="report-metric">
          <div className="report-metric-val">{parseInt(b.total||0).toLocaleString()}</div>
          <div className="report-metric-lbl">Total Batches</div>
        </div>
        <div className="report-metric">
          <div className="report-metric-val">${parseInt(stats.exports?.total_value_usd||0).toLocaleString()}</div>
          <div className="report-metric-lbl">Total Export Value (USD)</div>
        </div>
      </div>

      <div className="g2" style={{ marginBottom:24 }}>
        {/* Monthly trend */}
        <div className="card">
          <div className="card-head"><div className="card-title">📈 Batch Registrations by Month</div></div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stats.monthlyTrend||[]}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(200,144,42,.08)" />
                <XAxis dataKey="month" tick={{ fill:'var(--text-muted)', fontSize:10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill:'var(--text-muted)', fontSize:10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:8, color:'var(--text)', fontSize:12 }} />
                <Bar dataKey="batches" fill="var(--gold)" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* By type */}
        <div className="card">
          <div className="card-head"><div className="card-title">🪨 Production by Mineral Type</div></div>
          <div className="card-body">
            {(stats.byType||[]).map(t => (
              <div key={t.mineral_type} style={{ marginBottom:12 }}>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, marginBottom:4 }}>
                  <span>{t.mineral_type}</span>
                  <span style={{ fontFamily:'DM Mono,monospace', fontSize:10.5, color:'var(--text-muted)' }}>{parseInt(t.count)} batches</span>
                </div>
                <div className="pbar">
                  <div className="pbar-fill" style={{ width:`${Math.min(100,(t.count/Math.max(...(stats.byType||[{count:1}]).map(x=>x.count)))*100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Status breakdown */}
      <div className="card">
        <div className="card-head"><div className="card-title">📊 Batch Status Distribution</div></div>
        <div className="card-body">
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))', gap:12 }}>
            {(stats.byStatus||[]).map(s => (
              <div key={s.status} className="report-metric">
                <div className="report-metric-val">{parseInt(s.count)}</div>
                <div className="report-metric-lbl"><Badge status={s.status} /></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── SETTINGS ─────────────────────────────────────────────────────────────────
import { useAuth } from '../App.jsx';

export function Settings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [pw, setPw] = useState({ current:'', newPw:'', confirm:'' });

  const changePassword = async () => {
    if (!pw.current || !pw.newPw) { toast('Validation','Fill all password fields','err'); return; }
    if (pw.newPw !== pw.confirm) { toast('Mismatch','New passwords do not match','err'); return; }
    if (pw.newPw.length < 8) { toast('Validation','Password must be at least 8 characters','err'); return; }
    toast('Info','Password change endpoint not yet implemented','warn');
  };

  return (
    <div className="page-wrap" style={{ maxWidth:640 }}>
      {/* Profile */}
      <div className="card" style={{ marginBottom:18 }}>
        <div className="card-head"><div className="card-title">👤 Profile</div></div>
        <div className="card-body">
          <div style={{ display:'flex', alignItems:'center', gap:16, marginBottom:20 }}>
            <div style={{ width:56, height:56, borderRadius:'50%', background:'linear-gradient(135deg,var(--gold),#5C3200)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, fontWeight:700, color:'#fff' }}>
              {user?.fullName?.split(' ').map(w=>w[0]).slice(0,2).join('')}
            </div>
            <div>
              <div style={{ fontFamily:'Syne,sans-serif', fontSize:16, fontWeight:700 }}>{user?.fullName}</div>
              <div style={{ fontSize:12, color:'var(--text-muted)' }}>{user?.email}</div>
              <div style={{ marginTop:4 }}><Badge status={user?.role?.replace('_',' ')} /></div>
            </div>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
            {[['Username', user?.username],['Email', user?.email],['Role', user?.role?.replace(/_/g,' ')],['User ID', user?.id?.slice(0,8)+'…']].map(([l,v]) => (
              <div key={l}><div style={{ fontSize:10,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'.06em',marginBottom:3 }}>{l}</div>
              <div style={{ fontSize:12.5, fontFamily: l==='User ID'?'DM Mono,monospace':'inherit' }}>{v||'—'}</div></div>
            ))}
          </div>
        </div>
      </div>

      {/* Change Password */}
      <div className="card">
        <div className="card-head"><div className="card-title">🔒 Change Password</div></div>
        <div className="card-body">
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            <div className="fg"><label className="flabel">Current Password</label><input className="finput" type="password" value={pw.current} onChange={e=>setPw(p=>({...p,current:e.target.value}))} placeholder="••••••••" /></div>
            <div className="fg"><label className="flabel">New Password</label><input className="finput" type="password" value={pw.newPw} onChange={e=>setPw(p=>({...p,newPw:e.target.value}))} placeholder="Min. 8 characters" /></div>
            <div className="fg"><label className="flabel">Confirm New Password</label><input className="finput" type="password" value={pw.confirm} onChange={e=>setPw(p=>({...p,confirm:e.target.value}))} placeholder="Repeat password" /></div>
            <button className="btn btn-gold" style={{ width:'fit-content' }} onClick={changePassword}>Update Password</button>
          </div>
        </div>
      </div>
    </div>
  );
}
