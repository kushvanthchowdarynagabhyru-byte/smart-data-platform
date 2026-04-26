import { useState } from 'react';
import { Shield, Lock, User, Eye, Edit, Trash2, Plus } from 'lucide-react';
import './Governance.css';

const ACCESS_RULES = [
  { id: 'r1', principal: 'data-eng',    resource: '*',              permission: 'admin',     type: 'team' },
  { id: 'r2', principal: 'bi-team',     resource: 'analytics_agg',  permission: 'read',      type: 'team' },
  { id: 'r3', principal: 'finance',     resource: 'payments',       permission: 'read/write', type: 'team' },
  { id: 'r4', principal: 'ml-platform', resource: 'feature_store',  permission: 'read',      type: 'service' },
  { id: 'r5', principal: 'product',     resource: 'product_catalog', permission: 'read/write', type: 'team' },
  { id: 'r6', principal: 'external-api', resource: 'inventory',     permission: 'read',      type: 'service' },
];

const PII_FIELDS = [
  { table: 'crm_contacts', field: 'email',        policy: 'mask',    owner: 'crm-team' },
  { table: 'crm_contacts', field: 'phone',        policy: 'mask',    owner: 'crm-team' },
  { table: 'payments',     field: 'card_number',  policy: 'redact',  owner: 'finance' },
  { table: 'payments',     field: 'billing_addr', policy: 'mask',    owner: 'finance' },
  { table: 'user_events',  field: 'user_id',      policy: 'hash',    owner: 'data-eng' },
];

const PERM_COLOR = {
  admin: { bg: '#EEEDFE', color: '#3C3489' },
  'read/write': { bg: '#E1F5EE', color: '#0F6E56' },
  read: { bg: '#E6F1FB', color: '#0C447C' },
};
const POLICY_COLOR = {
  mask:   { bg: '#FAEEDA', color: '#633806' },
  redact: { bg: '#FCEBEB', color: '#A32D2D' },
  hash:   { bg: '#E6F1FB', color: '#0C447C' },
};

export default function Governance() {
  const [rules, setRules] = useState(ACCESS_RULES);
  const [tab, setTab] = useState('access');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ principal: '', resource: '', permission: 'read', type: 'team' });

  const handleAdd = (e) => {
    e.preventDefault();
    setRules(prev => [...prev, { ...form, id: 'r' + Date.now() }]);
    setShowModal(false);
    setForm({ principal: '', resource: '', permission: 'read', type: 'team' });
  };

  return (
    <div className="governance fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title display">Governance</h1>
          <p className="page-sub">Access control · PII policies · Compliance</p>
        </div>
        {tab === 'access' && (
          <button className="btn primary" onClick={() => setShowModal(true)}>
            <Plus size={13} style={{ marginRight: 4 }} /> Add rule
          </button>
        )}
      </div>

      {/* Summary cards */}
      <div className="gov-summary">
        <div className="card gov-stat">
          <div className="gs-icon" style={{ background: '#EEEDFE' }}><Shield size={16} color="#534AB7" /></div>
          <div>
            <div className="gs-value">{rules.length}</div>
            <div className="gs-label">Access rules</div>
          </div>
        </div>
        <div className="card gov-stat">
          <div className="gs-icon" style={{ background: '#FCEBEB' }}><Lock size={16} color="#A32D2D" /></div>
          <div>
            <div className="gs-value">{PII_FIELDS.length}</div>
            <div className="gs-label">PII fields</div>
          </div>
        </div>
        <div className="card gov-stat">
          <div className="gs-icon" style={{ background: '#E1F5EE' }}><User size={16} color="#1D9E75" /></div>
          <div>
            <div className="gs-value">{new Set(rules.map(r => r.principal)).size}</div>
            <div className="gs-label">Principals</div>
          </div>
        </div>
        <div className="card gov-stat">
          <div className="gs-icon" style={{ background: '#E6F1FB' }}><Eye size={16} color="#185FA5" /></div>
          <div>
            <div className="gs-value">GDPR</div>
            <div className="gs-label">Compliance mode</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="gov-tabs">
        <button className={`gov-tab ${tab === 'access' ? 'active' : ''}`} onClick={() => setTab('access')}>Access Control</button>
        <button className={`gov-tab ${tab === 'pii' ? 'active' : ''}`} onClick={() => setTab('pii')}>PII Policies</button>
      </div>

      {tab === 'access' && (
        <div className="card table-card">
          <div className="data-table">
            <div className="table-head" style={{ gridTemplateColumns: '1.5fr 1.5fr 1fr 80px 60px' }}>
              <span>Principal</span><span>Resource</span><span>Permission</span><span>Type</span><span></span>
            </div>
            {rules.map(r => {
              const pc = PERM_COLOR[r.permission] || PERM_COLOR.read;
              return (
                <div key={r.id} className="table-row" style={{ gridTemplateColumns: '1.5fr 1.5fr 1fr 80px 60px' }}>
                  <span className="table-name">{r.principal}</span>
                  <span className="mono">{r.resource}</span>
                  <span>
                    <span className="gov-badge" style={{ background: pc.bg, color: pc.color }}>{r.permission}</span>
                  </span>
                  <span className="mono" style={{ color: 'var(--txt2)', fontSize: 11 }}>{r.type}</span>
                  <span>
                    <button className="icon-btn danger sm" onClick={() => setRules(prev => prev.filter(x => x.id !== r.id))}>
                      <Trash2 size={12} />
                    </button>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'pii' && (
        <div className="card table-card">
          <div className="data-table">
            <div className="table-head" style={{ gridTemplateColumns: '1.5fr 1.5fr 1fr 1fr' }}>
              <span>Table</span><span>Field</span><span>Policy</span><span>Owner</span>
            </div>
            {PII_FIELDS.map((f, i) => {
              const pc = POLICY_COLOR[f.policy] || POLICY_COLOR.hash;
              return (
                <div key={i} className="table-row" style={{ gridTemplateColumns: '1.5fr 1.5fr 1fr 1fr' }}>
                  <span className="table-name">{f.table}</span>
                  <span className="mono">{f.field}</span>
                  <span><span className="gov-badge" style={{ background: pc.bg, color: pc.color }}>{f.policy}</span></span>
                  <span className="mono" style={{ color: 'var(--txt2)', fontSize: 11 }}>{f.owner}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title display">Add Access Rule</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form className="modal-form" onSubmit={handleAdd}>
              <div className="form-field">
                <label>Principal (team or service)</label>
                <input value={form.principal} onChange={e => setForm(f => ({ ...f, principal: e.target.value }))} placeholder="e.g. bi-team" required autoFocus />
              </div>
              <div className="form-field">
                <label>Resource (table or *)</label>
                <input value={form.resource} onChange={e => setForm(f => ({ ...f, resource: e.target.value }))} placeholder="e.g. payments or *" required />
              </div>
              <div className="form-field">
                <label>Permission</label>
                <select value={form.permission} onChange={e => setForm(f => ({ ...f, permission: e.target.value }))}>
                  <option value="read">Read</option>
                  <option value="read/write">Read / Write</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="form-field">
                <label>Type</label>
                <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                  <option value="team">Team</option>
                  <option value="service">Service</option>
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn primary">Add rule</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
