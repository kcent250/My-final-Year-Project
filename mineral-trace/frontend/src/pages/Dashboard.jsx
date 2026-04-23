import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { api } from '../App.jsx';
import { Badge, MineralChip, LoadingWrap } from '../components/Shared.jsx';

const MINERAL_COLORS = { CASSITERITE:'#5DA570', COLTAN:'#5B9DD9', WOLFRAMITE:'#A07CC5', GOLD:'#E6B34A', BERYL:'#1ABC9C', LITHIUM:'#5DADE2', NIOBIUM:'#BB8FCE', OTHER:'#888' };

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api('/analytics/dashboard'),
      api('/batches?limit=8'),
    ]).then(([s, b]) => {
      setStats(s);
      setBatches(b.data || []);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-wrap"><LoadingWrap /></div>;

  const b = stats?.batches || {};
  const fmt = n => Number(n || 0).toLocaleString();
  const fmtW = kg => kg >= 1000 ? `${(kg/1000).toFixed(1)}t` : `${Math.round(kg)}kg`;

  const statCards = [
    { icon:'🪨', val: fmt(b.total),       lbl:'Total Batches',   delta:'↑ 12% this month', cls:'delta-up' },
    { icon:'✅', val: fmt(b.exported),     lbl:'Exported',        delta:'↑ 8% vs Q3',       cls:'delta-up' },
    { icon:'🔄', val: fmt(b.in_transit),   lbl:'In Transit',      delta:'→ active',          cls:'delta-warn' },
    { icon:'⚠️', val: fmt(b.suspended),    lbl:'Flagged',         delta:'⚠ requires review', cls:'delta-err' },
    { icon:'⚖️', val: fmtW(b.total_weight_kg), lbl:'Total Weight', delta:'→ registered',    cls:'delta-warn' },
  ];

  return (
    <div className="page-wrap">
      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 14, marginBottom: 24 }}>
        {statCards.map((s, i) => (
          <div key={i} className="stat-card" style={{ animationDelay: `${i * .05}s` }}>
            <span className="stat-icon">{s.icon}</span>
            <div className="stat-val">{s.val}</div>
            <div className="stat-lbl">{s.lbl}</div>
            <div className={`stat-delta ${s.cls}`}>{s.delta}</div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="g2" style={{ marginBottom: 24 }}>
        {/* Monthly trend */}
        <div className="card">
          <div className="card-head">
            <div className="card-title">📊 Monthly Registration Trend</div>
            <span className="tag">6 months</span>
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats?.monthlyTrend || []}>
                <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', fontSize: 12 }} />
                <Bar dataKey="batches" fill="var(--gold)" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Mineral breakdown */}
        <div className="card">
          <div className="card-head">
            <div className="card-title">🪨 By Mineral Type</div>
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={stats?.byType || []} dataKey="count" nameKey="mineral_type" cx="50%" cy="50%" outerRadius={70} innerRadius={40}>
                  {(stats?.byType || []).map((entry, i) => (
                    <Cell key={i} fill={MINERAL_COLORS[entry.mineral_type] || '#888'} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 10, color: 'var(--text-muted)' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent batches table */}
      <div className="card">
        <div className="card-head">
          <div className="card-title">🕐 Recent Batches</div>
          <button className="btn btn-ghost" style={{ fontSize: 11 }} onClick={() => navigate('/minerals')}>View All →</button>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Batch Code</th>
                <th>Type</th>
                <th>Mine</th>
                <th>Weight</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {batches.map(b => (
                <tr key={b.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/tracker?q=${b.batch_code}`)}>
                  <td><span className="batch">{b.batch_code}</span></td>
                  <td><MineralChip type={b.mineral_type} /></td>
                  <td style={{ color: 'var(--text-muted)' }}>{b.mine_name || '—'}</td>
                  <td style={{ fontFamily: 'DM Mono,monospace', fontSize: 11 }}>{Number(b.weight_kg).toLocaleString()} kg</td>
                  <td><Badge status={b.status} /></td>
                  <td style={{ color: 'var(--text-muted)', fontFamily: 'DM Mono,monospace', fontSize: 10.5 }}>{b.extraction_date?.slice(0,10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="tbl-foot">
          <span>Showing latest {batches.length} batches</span>
          <button className="btn btn-ghost" style={{ fontSize: 11 }} onClick={() => navigate('/register')}>➕ Register New</button>
        </div>
      </div>
    </div>
  );
}
