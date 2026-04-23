import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, useToast } from '../App.jsx';
import { Badge, MineralChip, LoadingWrap, EmptyState } from '../components/Shared.jsx';
import Modal from '../components/Modal.jsx';

const TYPES = ['CASSITERITE','COLTAN','WOLFRAMITE','GOLD','BERYL','LITHIUM','NIOBIUM','OTHER'];
const STATUSES = ['EXTRACTED','IN_TRANSIT','AT_WAREHOUSE','EXPORTED','SUSPENDED','REJECTED'];

export default function Minerals() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [batches, setBatches] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', type: '', search: '', page: 1 });
  const [editModal, setEditModal] = useState(null); // batch to edit
  const [editData, setEditData] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: 50, ...Object.fromEntries(Object.entries(filters).filter(([,v]) => v)) });
      const data = await api(`/batches?${params}`);
      setBatches(data.data || []);
      setTotal(data.total || 0);
    } catch (err) {
      toast('Error', err.message, 'err');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const openEdit = (batch) => {
    setEditModal(batch);
    setEditData({ status: batch.status, grade: batch.grade || '', notes: batch.notes || '' });
  };

  const saveEdit = async () => {
    try {
      await api(`/batches/${editModal.id}`, { method: 'PATCH', body: editData });
      toast('Updated', `Batch ${editModal.batch_code} updated`);
      setEditModal(null);
      load();
    } catch (err) {
      toast('Error', err.message, 'err');
    }
  };

  const deleteBatch = async (batch) => {
    if (!confirm(`Delete batch ${batch.batch_code}? This cannot be undone.`)) return;
    try {
      await api(`/batches/${batch.id}`, { method: 'DELETE' });
      toast('Deleted', `Batch ${batch.batch_code} removed`);
      load();
    } catch (err) {
      toast('Error', err.message, 'err');
    }
  };

  return (
    <div className="page-wrap">
      {/* Filters */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-body" style={{ paddingTop: 14, paddingBottom: 14 }}>
          <div className="filter-row">
            <div className="search-wrap" style={{ flex: 1, minWidth: 200 }}>
              <span style={{ color: 'var(--text-muted)' }}>🔍</span>
              <input placeholder="Search batch code, mine, location…"
                value={filters.search}
                onChange={e => setFilters(f => ({ ...f, search: e.target.value, page: 1 }))} />
            </div>
            <select className="fsel" value={filters.type} onChange={e => setFilters(f => ({ ...f, type: e.target.value, page: 1 }))}>
              <option value="">All Types</option>
              {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <select className="fsel" value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value, page: 1 }))}>
              <option value="">All Statuses</option>
              {STATUSES.map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
            </select>
            <button className="btn btn-ghost" onClick={load} style={{ fontSize: 11 }}>🔄 Refresh</button>
            <button className="btn btn-gold" onClick={() => navigate('/register')}>➕ Register Batch</button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div className="card-head">
          <div className="card-title">🪨 Minerals Registry</div>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{total.toLocaleString()} batches</span>
        </div>
        <div className="tbl-wrap">
          {loading ? <LoadingWrap /> : batches.length === 0 ? <EmptyState icon="🪨" message="No batches found" /> : (
            <table>
              <thead>
                <tr>
                  <th>Batch Code</th>
                  <th>Type</th>
                  <th>Mine / Location</th>
                  <th>Weight (kg)</th>
                  <th>Grade</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {batches.map(b => (
                  <tr key={b.id}>
                    <td>
                      <span className="batch" style={{ cursor: 'pointer' }}
                        onClick={() => navigate(`/tracker?q=${b.batch_code}`)}>
                        {b.batch_code}
                      </span>
                    </td>
                    <td><MineralChip type={b.mineral_type} /></td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{b.mine_name || '—'}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{b.location}</div>
                    </td>
                    <td style={{ fontFamily: 'DM Mono,monospace', fontSize: 11 }}>{Number(b.weight_kg).toLocaleString()}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 11 }}>{b.grade || '—'}</td>
                    <td><Badge status={b.status} /></td>
                    <td style={{ fontFamily: 'DM Mono,monospace', fontSize: 10.5, color: 'var(--text-muted)' }}>
                      {b.extraction_date?.slice(0,10)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button className="btn btn-ghost" style={{ fontSize: 10, padding: '3px 8px' }}
                          onClick={() => navigate(`/tracker?q=${b.batch_code}`)}>Track</button>
                        <button className="btn btn-ghost" style={{ fontSize: 10, padding: '3px 8px' }}
                          onClick={() => openEdit(b)}>Edit</button>
                        <button className="btn btn-danger" style={{ fontSize: 10, padding: '3px 8px' }}
                          onClick={() => deleteBatch(b)}>Del</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="tbl-foot">
          <span>Showing {batches.length} of {total.toLocaleString()}</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn btn-ghost" style={{ fontSize: 11 }}
              disabled={filters.page <= 1}
              onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))}>← Prev</button>
            <span style={{ fontSize: 12, padding: '4px 8px' }}>Page {filters.page}</span>
            <button className="btn btn-ghost" style={{ fontSize: 11 }}
              disabled={batches.length < 50}
              onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))}>Next →</button>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <Modal open={!!editModal} onClose={() => setEditModal(null)} title={`Edit Batch — ${editModal?.batch_code}`}
        footer={<>
          <button className="btn btn-ghost" onClick={() => setEditModal(null)}>Cancel</button>
          <button className="btn btn-gold" onClick={saveEdit}>Save Changes</button>
        </>}>
        {editModal && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="fg">
              <label className="flabel">Status</label>
              <select className="finput" value={editData.status} onChange={e => setEditData(d => ({ ...d, status: e.target.value }))}>
                {STATUSES.map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
              </select>
            </div>
            <div className="fg">
              <label className="flabel">Grade</label>
              <input className="finput" value={editData.grade} onChange={e => setEditData(d => ({ ...d, grade: e.target.value }))} placeholder="e.g. 62% Sn" />
            </div>
            <div className="fg">
              <label className="flabel">Notes</label>
              <textarea className="finput" value={editData.notes} onChange={e => setEditData(d => ({ ...d, notes: e.target.value }))} placeholder="Internal notes…" />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
