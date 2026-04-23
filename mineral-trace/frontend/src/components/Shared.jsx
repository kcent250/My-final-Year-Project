export function Badge({ status }) {
  const s = (status || '').toLowerCase().replace(/ /g, '_');
  const labels = {
    extracted: 'Extracted', in_transit: 'In Transit', at_warehouse: 'At Warehouse',
    exported: 'Exported', suspended: 'Suspended', rejected: 'Rejected',
    draft: 'Draft', submitted: 'Submitted', icglr_pending: 'ICGLR Pending',
    approved: 'Approved', cleared: 'Cleared', active: 'Active', expired: 'Expired',
    pending: 'Pending', valid: 'Valid', issued: 'Issued', revoked: 'Revoked',
    open: 'Open', in_review: 'In Review', resolved: 'Resolved', dismissed: 'Dismissed',
    critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low',
  };
  return <span className={`badge b-${s}`}>{labels[s] || status}</span>;
}

export function MineralChip({ type }) {
  const t = (type || '').toLowerCase();
  const icons = {
    cassiterite: '🪨', coltan: '⚫', wolframite: '🔩',
    gold: '🟡', beryl: '💎', lithium: '⚡', niobium: '🔮', other: '🪙',
  };
  return (
    <span className={`mchip mc-${t}`}>
      {icons[t] || '🪙'} {type}
    </span>
  );
}

export function Spinner({ size = 20 }) {
  return (
    <div style={{ width: size, height: size, border: '2px solid var(--border)', borderTopColor: 'var(--gold)', borderRadius: '50%', animation: 'spin .7s linear infinite' }} />
  );
}

export function LoadingWrap() {
  return (
    <div className="loading-wrap">
      <Spinner /> Loading…
    </div>
  );
}

export function EmptyState({ icon = '📭', message = 'No data found' }) {
  return (
    <div className="tbl-empty">
      <div style={{ fontSize: 32, marginBottom: 8 }}>{icon}</div>
      {message}
    </div>
  );
}
