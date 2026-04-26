import { useState } from 'react';
import { AlertTriangle, Bell, CheckCircle, XCircle, Plus, Trash2 } from 'lucide-react';
import './Alerts.css';

const INITIAL_ALERTS = [
  { id: 'al1', name: 'High schema error rate', condition: 'schema_errors > 5',   severity: 'critical', pipeline: 'inventory_feed',      status: 'firing',   triggered: '3h ago' },
  { id: 'al2', name: 'Pipeline throughput drop', condition: 'throughput < 100',  severity: 'warning',  pipeline: 'product_catalog_etl', status: 'firing',   triggered: '1h ago' },
  { id: 'al3', name: 'Latency spike',            condition: 'avg_latency > 500', severity: 'warning',  pipeline: 'user_events_stream',  status: 'resolved', triggered: '6h ago' },
  { id: 'al4', name: 'Pipeline down',            condition: 'status = error',    severity: 'critical', pipeline: 'any',                 status: 'resolved', triggered: '1d ago' },
];

const SEV_CONFIG = {
  critical: { color: 'var(--red)',   bg: 'var(--red-light)',   icon: XCircle },
  warning:  { color: 'var(--amber)', bg: 'var(--amber-light)', icon: AlertTriangle },
  info:     { color: 'var(--blue)',  bg: 'var(--blue-light)',  icon: Bell },
};

function AlertRow({ alert, onAck, onDelete }) {
  const sev = SEV_CONFIG[alert.severity] || SEV_CONFIG.info;
  const Icon = sev.icon;
  return (
    <div className={`alert-row card ${alert.status === 'firing' ? 'firing' : ''}`}>
      <div className="ar-icon" style={{ background: sev.bg }}>
        <Icon size={14} color={sev.color} />
      </div>
      <div className="ar-body">
        <div className="ar-name">{alert.name}</div>
        <div className="ar-meta mono">
          <span style={{ background: sev.bg, color: sev.color }} className="ar-sev">{alert.severity}</span>
          {alert.pipeline} · {alert.condition}
        </div>
      </div>
      <div className="ar-triggered mono">{alert.triggered}</div>
      <div className="ar-status">
        {alert.status === 'firing'
          ? <span className="pill error">● firing</span>
          : <span className="pill active">✓ resolved</span>}
      </div>
      <div className="ar-actions">
        {alert.status === 'firing' && (
          <button className="btn sm" onClick={() => onAck(alert.id)}>Acknowledge</button>
        )}
        <button className="icon-btn danger" onClick={() => onDelete(alert.id)}><Trash2 size={13} /></button>
      </div>
    </div>
  );
}

function NewAlertModal({ onClose, onCreate }) {
  const [form, setForm] = useState({ name: '', condition: '', severity: 'warning', pipeline: '' });
  const handleSubmit = (e) => {
    e.preventDefault();
    onCreate({ ...form, id: 'al' + Date.now(), status: 'resolved', triggered: 'never' });
    onClose();
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal card" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title display">New Alert Rule</h2>
          <button className="icon-btn" onClick={onClose}>✕</button>
        </div>
        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label>Alert name</label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. High latency" required autoFocus />
          </div>
          <div className="form-field">
            <label>Condition</label>
            <input value={form.condition} onChange={e => setForm(f => ({ ...f, condition: e.target.value }))} placeholder="e.g. avg_latency > 500" required />
          </div>
          <div className="form-field">
            <label>Pipeline (or "any")</label>
            <input value={form.pipeline} onChange={e => setForm(f => ({ ...f, pipeline: e.target.value }))} placeholder="user_events_stream" required />
          </div>
          <div className="form-field">
            <label>Severity</label>
            <select value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value }))}>
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn primary">Create rule</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Alerts() {
  const [alerts, setAlerts] = useState(INITIAL_ALERTS);
  const [filter, setFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);

  const handleAck = (id) => setAlerts(prev => prev.map(a => a.id === id ? { ...a, status: 'resolved', triggered: 'just now' } : a));
  const handleDelete = (id) => setAlerts(prev => prev.filter(a => a.id !== id));
  const handleCreate = (alert) => setAlerts(prev => [alert, ...prev]);

  const firing = alerts.filter(a => a.status === 'firing').length;
  const filtered = alerts.filter(a => filter === 'all' ? true : filter === 'firing' ? a.status === 'firing' : a.status === 'resolved');

  return (
    <div className="alerts-page fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title display">Alerts</h1>
          <p className="page-sub">
            <span style={{ color: firing > 0 ? 'var(--red)' : 'var(--txt2)' }} className="mono">{firing} firing</span>
            {' · '}
            <span className="mono">{alerts.length - firing} resolved</span>
          </p>
        </div>
        <button className="btn primary" onClick={() => setShowModal(true)}>
          <Plus size={13} style={{ marginRight: 4 }} /> New rule
        </button>
      </div>

      <div className="filter-tabs" style={{ marginBottom: 16 }}>
        {['all', 'firing', 'resolved'].map(f => (
          <button key={f} className={`filter-tab ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            {f}
            {f === 'firing' && firing > 0 && <span className="tab-badge">{firing}</span>}
          </button>
        ))}
      </div>

      <div className="alerts-list">
        {filtered.length === 0 && <div className="empty-state">No alerts in this view</div>}
        {filtered.map(alert => (
          <AlertRow key={alert.id} alert={alert} onAck={handleAck} onDelete={handleDelete} />
        ))}
      </div>

      {showModal && <NewAlertModal onClose={() => setShowModal(false)} onCreate={handleCreate} />}
    </div>
  );
}
