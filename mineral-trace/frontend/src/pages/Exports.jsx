import { useState, useEffect, useCallback } from 'react';
import { api, useToast } from '../App.jsx';
import { Badge, LoadingWrap, EmptyState } from '../components/Shared.jsx';
import Modal from '../components/Modal.jsx';

const STATUSES = ['DRAFT','SUBMITTED','ICGLR_PENDING','APPROVED','CLEARED','REJECTED'];

export default function Exports() {
  const { toast } = useToast();
  const [manifests, setManifests] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [newModal, setNewModal] = useState(false);
  const [statusModal, setStatusModal] = useState(null);
  const [form, setForm] = useState({ exporterName:'', destinationCountry:'', destinationCompany:'', totalWeightKg:'', totalValueUsd:'', notes:'' });
  const [statusUpdate, setStatusUpdate] = useState({ status:'', icglrCertNo:'' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit:50, ...(search?{search}:{}), ...(statusFilter?{status:statusFilter}:{}) });
      const data = await api(`/manifests?${params}`);
      setManifests(data.data || []); setTotal(data.total||0);
    } catch(err) { toast('Error', err.message, 'err'); }
    finally { setLoading(false); }
  }, [search, statusFilter]);

  useEffect(() => { load(); }, [load]);

  const createManifest = async () => {
    if (!form.exporterName || !form.destinationCountry) {
      toast('Validation', 'Exporter name and destination country required', 'err'); return;
    }
    try {
      await api('/manifests', { method:'POST', body:form });
      toast('Manifest Created', 'Export manifest created successfully');
      setNewModal(false);
      setForm({ exporterName:'', destinationCountry:'', destinationCompany:'', totalWeightKg:'', totalValueUsd:'', notes:'' });
      load();
    } catch(err) { toast('Error', err.message, 'err'); }
  };

  const updateStatus = async () => {
    try {
      await api(`/manifests/${statusModal.id}/status`, { method:'PATCH', body: statusUpdate });
      toast('Status Updated', `Manifest ${statusModal.manifest_no} → ${statusUpdate.status}`);
      setStatusModal(null); load();
    } catch(err) { toast('Error', err.message, 'err'); }
  };

  return (
    <div className="page-wrap">
      {/* Filters */}
      <div className="card" style={{ marginBottom:18 }}>
        <div className="card-body" style={{ paddingTop:14, paddingBottom:14 }}>
          <div className="filter-row">
            <div className="search-wrap" style={{ flex:1 }}>
              <span style={{ color:'var(--text-muted)' }}>🔍</span>
              <input placeholder="Search manifest no, exporter, country…" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <select className="fsel" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              {STATUSES.map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
            </select>
            <button className="btn btn-gold" onClick={() => setNewModal(true)}>📄 New Manifest</button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div className="card-head">
          <div className="card-title">🚢 Export Manifests</div>
          <span style={{ fontSize:12, color:'var(--text-muted)' }}>{total} manifests</span>
        </div>
        <div className="tbl-wrap">
          {loading ? <LoadingWrap /> : manifests.length===0 ? <EmptyState icon="🚢" message="No manifests found" /> : (
            <table>
              <thead>
                <tr>
                  <th>Manifest No.</th>
                  <th>Exporter</th>
                  <th>Destination</th>
                  <th>Batches</th>
                  <th>Weight</th>
                  <th>Value (USD)</th>
                  <th>ICGLR Cert</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {manifests.map(m => (
                  <tr key={m.id}>
                    <td><span className="batch">{m.manifest_no}</span></td>
                    <td style={{ fontSize:12 }}>{m.exporter_name}</td>
                    <td style={{ fontSize:12 }}>🌍 {m.destination_country}{m.destination_company ? ` — ${m.destination_company}` : ''}</td>
                    <td style={{ textAlign:'center' }}>{m.batch_count || 0}</td>
                    <td style={{ fontFamily:'DM Mono,monospace', fontSize:11 }}>{m.total_weight_kg ? `${Number(m.total_weight_kg).toLocaleString()} kg` : '—'}</td>
                    <td style={{ fontFamily:'DM Mono,monospace', fontSize:11 }}>{m.total_value_usd ? `$${Number(m.total_value_usd).toLocaleString()}` : '—'}</td>
                    <td style={{ fontSize:10.5, fontFamily:'DM Mono,monospace', color: m.icglr_cert_no?'var(--gold)':'var(--text-muted)' }}>{m.icglr_cert_no || '—'}</td>
                    <td><Badge status={m.status} /></td>
                    <td>
                      <button className="btn btn-ghost" style={{ fontSize:10, padding:'3px 8px' }}
                        onClick={() => { setStatusModal(m); setStatusUpdate({ status: m.status, icglrCertNo: m.icglr_cert_no||'' }); }}>
                        Update Status
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="tbl-foot"><span>{manifests.length} of {total} shown</span></div>
      </div>

      {/* New Manifest Modal */}
      <Modal open={newModal} onClose={() => setNewModal(false)} title="📄 Create Export Manifest"
        footer={<>
          <button className="btn btn-ghost" onClick={() => setNewModal(false)}>Cancel</button>
          <button className="btn btn-gold" onClick={createManifest}>Create Manifest</button>
        </>} wide>
        <div className="form-grid">
          <div className="fg">
            <label className="flabel">Exporter Name *</label>
            <input className="finput" value={form.exporterName} onChange={e => setForm(f=>({...f, exporterName:e.target.value}))} placeholder="Company name" />
          </div>
          <div className="fg">
            <label className="flabel">Destination Country *</label>
            <input className="finput" value={form.destinationCountry} onChange={e => setForm(f=>({...f, destinationCountry:e.target.value}))} placeholder="e.g. Belgium" />
          </div>
          <div className="fg">
            <label className="flabel">Destination Company</label>
            <input className="finput" value={form.destinationCompany} onChange={e => setForm(f=>({...f, destinationCompany:e.target.value}))} placeholder="e.g. Umicore SA" />
          </div>
          <div className="fg">
            <label className="flabel">Total Weight (kg)</label>
            <input className="finput" type="number" value={form.totalWeightKg} onChange={e => setForm(f=>({...f, totalWeightKg:e.target.value}))} placeholder="0.000" />
          </div>
          <div className="fg">
            <label className="flabel">Total Value (USD)</label>
            <input className="finput" type="number" value={form.totalValueUsd} onChange={e => setForm(f=>({...f, totalValueUsd:e.target.value}))} placeholder="0.00" />
          </div>
          <div className="fg form-full">
            <label className="flabel">Notes</label>
            <textarea className="finput" value={form.notes} onChange={e => setForm(f=>({...f, notes:e.target.value}))} placeholder="Additional notes…" />
          </div>
        </div>
      </Modal>

      {/* Status Update Modal */}
      <Modal open={!!statusModal} onClose={() => setStatusModal(null)} title={`Update Status — ${statusModal?.manifest_no}`}
        footer={<>
          <button className="btn btn-ghost" onClick={() => setStatusModal(null)}>Cancel</button>
          <button className="btn btn-gold" onClick={updateStatus}>Update</button>
        </>}>
        {statusModal && (
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            <div className="fg">
              <label className="flabel">New Status</label>
              <select className="finput" value={statusUpdate.status} onChange={e => setStatusUpdate(s=>({...s, status:e.target.value}))}>
                {STATUSES.map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
              </select>
            </div>
            <div className="fg">
              <label className="flabel">ICGLR Certificate No.</label>
              <input className="finput" value={statusUpdate.icglrCertNo} onChange={e => setStatusUpdate(s=>({...s, icglrCertNo:e.target.value}))} placeholder="e.g. ICGLR-RW-2024-0901" />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
