import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, useToast } from '../App.jsx';
import { Badge, MineralChip, Spinner } from '../components/Shared.jsx';

const STEPS = ['Extracted','In Transit','At Warehouse','Exported'];
const statusStep = { EXTRACTED:0, IN_TRANSIT:1, AT_WAREHOUSE:2, EXPORTED:3, SUSPENDED:1, REJECTED:1 };

const EVENT_ICONS = {
  EXTRACTION:'⛏️', WEIGHING:'⚖️', TRANSPORT:'🚛', WAREHOUSE_IN:'🏭',
  WAREHOUSE_OUT:'📦', EXPORT_CLEARED:'✈️', INSPECTION:'🔍', CERTIFICATION:'📜',
  DEFAULT:'📋',
};

export default function Tracker() {
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q) { setQuery(q); trackMineral(q); }
  }, [searchParams.get('q')]);

  const trackMineral = async (q = query) => {
    if (!q?.trim()) return;
    setLoading(true); setResult(null);
    try {
      const data = await api(`/batches/${encodeURIComponent(q.trim().toUpperCase())}`);
      setResult(data);
    } catch (err) {
      toast('Not Found', `No batch found for "${q}"`, 'err');
    } finally {
      setLoading(false);
    }
  };

  const curStep = result ? (statusStep[result.status] ?? 0) : -1;

  return (
    <div className="page-wrap">
      {/* Hero search */}
      <div style={{ maxWidth: 560, margin: '0 auto 32px', textAlign: 'center' }}>
        <div style={{ fontSize: 32, marginBottom: 10 }}>🔍</div>
        <div style={{ fontFamily: 'Syne,sans-serif', fontSize: 22, fontWeight: 800, marginBottom: 6 }}>Chain of Custody Tracker</div>
        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 22 }}>Enter a batch code to trace its complete supply chain history</div>
        <div style={{ display: 'flex', gap: 9 }}>
          <input
            className="finput"
            style={{ fontFamily: 'DM Mono,monospace', textTransform: 'uppercase', letterSpacing: '.05em', fontSize: 13 }}
            placeholder="e.g. RMB-2024-CAS-000001"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && trackMineral()}
          />
          <button className="btn btn-gold" onClick={() => trackMineral()} disabled={loading} style={{ padding: '8px 18px' }}>
            {loading ? <Spinner size={16} /> : '🔍 Track'}
          </button>
        </div>
        {/* Quick examples */}
        <div style={{ marginTop: 12, display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
          {['RMB-2024-CAS-000001','RMB-2024-COL-000002','RMB-2024-GLD-000003'].map(code => (
            <button key={code} className="btn btn-ghost" style={{ fontSize: 10, padding: '3px 8px', fontFamily: 'DM Mono,monospace' }}
              onClick={() => { setQuery(code); trackMineral(code); }}>
              {code}
            </button>
          ))}
        </div>
      </div>

      {/* Result */}
      {result && (
        <div style={{ animation: 'fadeUp .35s ease' }}>
          {/* Batch header */}
          <div className="card" style={{ marginBottom: 18 }}>
            <div className="card-body">
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <span className="batch" style={{ fontSize: 13 }}>{result.batch_code}</span>
                    <Badge status={result.status} />
                  </div>
                  <MineralChip type={result.mineral_type} />
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginTop: 16 }}>
                    {[
                      ['Mine', result.mine_name || '—'],
                      ['Location', result.location || '—'],
                      ['Weight', `${Number(result.weight_kg).toLocaleString()} kg`],
                      ['Grade', result.grade || '—'],
                      ['Extraction Date', result.extraction_date?.slice(0,10) || '—'],
                      ['Registered By', result.registered_by_name || '—'],
                    ].map(([lbl, val]) => (
                      <div key={lbl}>
                        <div style={{ fontSize: 9.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 3 }}>{lbl}</div>
                        <div style={{ fontSize: 12.5, fontWeight: 500 }}>{val}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Journey stepper */}
          <div className="card" style={{ marginBottom: 18 }}>
            <div className="card-head">
              <div className="card-title">🗺️ Journey Progress</div>
            </div>
            <div className="card-body">
              <div style={{ display: 'flex', alignItems: 'center' }}>
                {STEPS.map((step, i) => (
                  <div key={step} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, position: 'relative' }}>
                    {i < STEPS.length - 1 && (
                      <div style={{ position: 'absolute', left: '50%', top: 16, width: '100%', height: 2, background: i < curStep ? 'var(--ok)' : 'var(--bg-surface)', zIndex: 0 }} />
                    )}
                    <div style={{
                      width: 32, height: 32, borderRadius: '50%', zIndex: 1,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 11, fontWeight: 700, border: '2px solid',
                      background: i < curStep ? 'var(--ok)' : i === curStep ? 'var(--gold)' : 'var(--bg-surface)',
                      borderColor: i < curStep ? 'var(--ok)' : i === curStep ? 'var(--gold)' : 'var(--bg-surface)',
                      color: i <= curStep ? (i < curStep ? '#fff' : '#0B0906') : 'var(--text-muted)',
                    }}>
                      {i < curStep ? '✓' : i + 1}
                    </div>
                    <div style={{ fontSize: 9.5, color: 'var(--text-muted)', textAlign: 'center', marginTop: 5, maxWidth: 60, lineHeight: 1.3 }}>{step}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Custody timeline */}
          <div className="card">
            <div className="card-head">
              <div className="card-title">📋 Complete Supply Chain History</div>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{result.custody_chain?.length || 0} events</span>
            </div>
            <div className="card-body">
              {result.custody_chain?.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>No custody events recorded yet.</div>
              ) : (
                <div className="timeline">
                  {result.custody_chain?.map((ev, i) => (
                    <div key={ev.id} className="tl-item" style={{ animationDelay: `${i * .07}s` }}>
                      <div className="tl-dot"><div className="tl-dot-inner" /></div>
                      <div className="tl-date">{new Date(ev.event_date).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })}</div>
                      <div className="tl-title">{EVENT_ICONS[ev.event_type] || '📋'} {ev.event_type.replace(/_/g,' ')}</div>
                      <div className="tl-body">
                        <strong>{ev.actor_name || 'System'}</strong>{ev.location ? ` · ${ev.location}` : ''}
                        {ev.document_ref && (
                          <><br /><span style={{ fontFamily: 'DM Mono,monospace', fontSize: 10, color: 'var(--gold)' }}>{ev.document_ref}</span></>
                        )}
                        {ev.description && <><br />{ev.description}</>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
