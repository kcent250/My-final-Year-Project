import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, useToast } from '../App.jsx';

const TYPES = ['CASSITERITE','COLTAN','WOLFRAMITE','GOLD','BERYL','LITHIUM','NIOBIUM','OTHER'];
const PROVINCES = ['Kigali','Eastern','Western','Northern','Southern'];

export default function RegisterBatch() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [mines, setMines] = useState([]);
  const [operators, setOperators] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    mineralType: '', mineId: '', mineName: '', location: '',
    weightKg: '', grade: '', extractionDate: new Date().toISOString().slice(0,10),
    operatorId: '', notes: '',
  });

  useEffect(() => {
    Promise.all([api('/mines'), api('/operators')]).then(([m, o]) => {
      setMines(m.data || []);
      setOperators(o.data || []);
    });
  }, []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const onMineSelect = (mineId) => {
    const mine = mines.find(m => m.id === mineId);
    set('mineId', mineId);
    if (mine) {
      set('mineName', mine.name);
      set('location', mine.province + ' Province');
    }
  };

  const submit = async () => {
    if (!form.mineralType || !form.weightKg) {
      toast('Validation', 'Mineral type and weight are required', 'err'); return;
    }
    setLoading(true);
    try {
      const batch = await api('/batches', { method: 'POST', body: form });
      toast('Batch Registered!', `${batch.batch_code} created successfully`);
      navigate(`/tracker?q=${batch.batch_code}`);
    } catch (err) {
      toast('Error', err.message, 'err');
    } finally {
      setLoading(false);
    }
  };

  const Field = ({ label, children }) => (
    <div className="fg">{label && <label className="flabel">{label}</label>}{children}</div>
  );

  return (
    <div className="page-wrap" style={{ maxWidth: 760 }}>
      <div className="card">
        <div className="card-head">
          <div className="card-title">➕ Register New Mineral Batch</div>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>All fields marked * are required</span>
        </div>
        <div className="card-body">
          {/* Section 1 */}
          <div style={{ marginBottom: 8, fontFamily: 'Syne,sans-serif', fontSize: 12, fontWeight: 700, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '.06em' }}>⛏ Mineral Information</div>
          <div className="form-grid" style={{ marginBottom: 24 }}>
            <Field label="Mineral Type *">
              <select className="finput" value={form.mineralType} onChange={e => set('mineralType', e.target.value)}>
                <option value="">Select type…</option>
                {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Weight (kg) *">
              <input className="finput" type="number" min="0.001" step="0.001"
                value={form.weightKg} onChange={e => set('weightKg', e.target.value)}
                placeholder="e.g. 1250.500" />
            </Field>
            <Field label="Grade / Purity">
              <input className="finput" value={form.grade} onChange={e => set('grade', e.target.value)}
                placeholder="e.g. 62% Sn" />
            </Field>
            <Field label="Extraction Date *">
              <input className="finput" type="date" value={form.extractionDate}
                onChange={e => set('extractionDate', e.target.value)} />
            </Field>
          </div>

          {/* Section 2 */}
          <div style={{ marginBottom: 8, fontFamily: 'Syne,sans-serif', fontSize: 12, fontWeight: 700, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '.06em' }}>📍 Origin Information</div>
          <div className="form-grid" style={{ marginBottom: 24 }}>
            <Field label="Mine Site">
              <select className="finput" value={form.mineId} onChange={e => onMineSelect(e.target.value)}>
                <option value="">Select mine…</option>
                {mines.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </Field>
            <Field label="Mine Name (if not listed)">
              <input className="finput" value={form.mineName} onChange={e => set('mineName', e.target.value)}
                placeholder="Mine name" />
            </Field>
            <Field label="Province">
              <select className="finput" value={form.location} onChange={e => set('location', e.target.value)}>
                <option value="">Select province…</option>
                {PROVINCES.map(p => <option key={p} value={p + ' Province'}>{p}</option>)}
              </select>
            </Field>
            <Field label="Operator">
              <select className="finput" value={form.operatorId} onChange={e => set('operatorId', e.target.value)}>
                <option value="">Select operator…</option>
                {operators.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </Field>
          </div>

          {/* Notes */}
          <Field label="Additional Notes">
            <textarea className="finput" value={form.notes} onChange={e => set('notes', e.target.value)}
              placeholder="Any additional information about this batch…" />
          </Field>

          {/* Info box */}
          <div className="alert alert-info" style={{ marginTop: 18 }}>
            ℹ️ A unique batch code (e.g. <strong>RMB-2025-CAS-000012</strong>) will be automatically generated upon registration. The batch will be immediately trackable via the Chain of Custody tracker.
          </div>
        </div>
        <div className="modal-foot">
          <button className="btn btn-ghost" onClick={() => navigate('/minerals')}>Cancel</button>
          <button className="btn btn-gold" onClick={submit} disabled={loading} style={{ padding: '8px 22px' }}>
            {loading ? '⏳ Registering…' : '✅ Register Batch'}
          </button>
        </div>
      </div>
    </div>
  );
}
