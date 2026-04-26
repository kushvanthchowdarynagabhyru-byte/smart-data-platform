import { useState } from 'react';
import './Lineage.css';

const NODES = [
  { id: 'kafka',    label: 'Kafka',           type: 'source',  x: 60,  y: 180, desc: 'Event stream source' },
  { id: 'postgres', label: 'Postgres',        type: 'source',  x: 60,  y: 300, desc: 'Operational DB' },
  { id: 'stripe',   label: 'Stripe API',      type: 'source',  x: 60,  y: 420, desc: 'Payment events' },
  { id: 's3',       label: 'S3 CSV',          type: 'source',  x: 60,  y: 540, desc: 'Flat file uploads' },

  { id: 'ingest',   label: 'Ingest layer',    type: 'process', x: 310, y: 240, desc: 'Raw data ingestion' },
  { id: 'transform',label: 'Transform',       type: 'process', x: 310, y: 400, desc: 'Clean & normalize' },

  { id: 'warehouse',label: 'Data Warehouse',  type: 'store',   x: 560, y: 180, desc: 'Structured analytics store' },
  { id: 'lake',     label: 'Data Lake',       type: 'store',   x: 560, y: 360, desc: 'Raw & semi-structured' },
  { id: 'features', label: 'Feature Store',   type: 'store',   x: 560, y: 520, desc: 'ML feature vectors' },

  { id: 'bi',       label: 'BI Dashboard',    type: 'consume', x: 800, y: 140, desc: 'Business intelligence' },
  { id: 'ml',       label: 'ML Pipeline',     type: 'consume', x: 800, y: 320, desc: 'Model training' },
  { id: 'api',      label: 'Product API',     type: 'consume', x: 800, y: 480, desc: 'Customer-facing API' },
];

const EDGES = [
  { from: 'kafka',    to: 'ingest' },
  { from: 'postgres', to: 'ingest' },
  { from: 'stripe',   to: 'transform' },
  { from: 's3',       to: 'transform' },
  { from: 'ingest',   to: 'warehouse' },
  { from: 'ingest',   to: 'lake' },
  { from: 'transform',to: 'lake' },
  { from: 'transform',to: 'features' },
  { from: 'warehouse',to: 'bi' },
  { from: 'warehouse',to: 'ml' },
  { from: 'lake',     to: 'ml' },
  { from: 'lake',     to: 'api' },
  { from: 'features', to: 'ml' },
  { from: 'features', to: 'api' },
];

const TYPE_COLOR = {
  source:  { bg: '#E1F5EE', stroke: '#1D9E75', text: '#0F6E56' },
  process: { bg: '#E6F1FB', stroke: '#185FA5', text: '#0C447C' },
  store:   { bg: '#FAEEDA', stroke: '#BA7517', text: '#633806' },
  consume: { bg: '#EEEDFE', stroke: '#534AB7', text: '#3C3489' },
};

const TYPE_LABEL = { source: 'Source', process: 'Transform', store: 'Storage', consume: 'Consumer' };

function getNode(id) { return NODES.find(n => n.id === id); }

function EdgePath({ edge, highlighted, dimmed }) {
  const from = getNode(edge.from);
  const to = getNode(edge.to);
  if (!from || !to) return null;
  const x1 = from.x + 90, y1 = from.y + 22;
  const x2 = to.x, y2 = to.y + 22;
  const cx = (x1 + x2) / 2;
  return (
    <path
      d={`M${x1},${y1} C${cx},${y1} ${cx},${y2} ${x2},${y2}`}
      fill="none"
      stroke={highlighted ? '#1D9E75' : '#c4c2bb'}
      strokeWidth={highlighted ? 2 : 0.8}
      strokeOpacity={dimmed ? 0.15 : 1}
      markerEnd={highlighted ? 'url(#arrow-green)' : 'url(#arrow-gray)'}
      style={{ transition: 'all 0.2s' }}
    />
  );
}

export default function Lineage() {
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);

  const activeId = hovered || selected;
  const relatedIds = activeId
    ? new Set([
        activeId,
        ...EDGES.filter(e => e.from === activeId || e.to === activeId).flatMap(e => [e.from, e.to]),
      ])
    : null;

  return (
    <div className="lineage fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title display">Data Lineage</h1>
          <p className="page-sub">Hover or click any node to trace data flow</p>
        </div>
        <div className="lineage-legend">
          {Object.entries(TYPE_LABEL).map(([type, label]) => (
            <div key={type} className="legend-chip" style={{ background: TYPE_COLOR[type].bg, color: TYPE_COLOR[type].text, border: `0.5px solid ${TYPE_COLOR[type].stroke}` }}>
              {label}
            </div>
          ))}
        </div>
      </div>

      <div className="lineage-canvas card">
        <svg width="100%" viewBox="0 0 960 680" style={{ display: 'block' }}>
          <defs>
            <marker id="arrow-gray" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M2 1L8 5L2 9" fill="none" stroke="#c4c2bb" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </marker>
            <marker id="arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M2 1L8 5L2 9" fill="none" stroke="#1D9E75" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </marker>
          </defs>

          {/* Edges */}
          {EDGES.map((edge, i) => {
            const highlighted = relatedIds
              ? relatedIds.has(edge.from) && relatedIds.has(edge.to)
              : false;
            const dimmed = relatedIds
              ? !(relatedIds.has(edge.from) && relatedIds.has(edge.to))
              : false;
            return <EdgePath key={i} edge={edge} highlighted={highlighted} dimmed={dimmed} />;
          })}

          {/* Nodes */}
          {NODES.map(node => {
            const c = TYPE_COLOR[node.type];
            const isActive = activeId === node.id;
            const isDimmed = relatedIds && !relatedIds.has(node.id);
            return (
              <g
                key={node.id}
                style={{ cursor: 'pointer', opacity: isDimmed ? 0.25 : 1, transition: 'opacity 0.2s' }}
                onClick={() => setSelected(selected === node.id ? null : node.id)}
                onMouseEnter={() => setHovered(node.id)}
                onMouseLeave={() => setHovered(null)}
              >
                <rect
                  x={node.x} y={node.y}
                  width={90} height={44}
                  rx={8}
                  fill={c.bg}
                  stroke={isActive ? c.stroke : c.stroke + '55'}
                  strokeWidth={isActive ? 1.5 : 0.5}
                />
                <text
                  x={node.x + 45} y={node.y + 16}
                  textAnchor="middle" dominantBaseline="central"
                  fontSize={11} fontWeight="600"
                  fill={c.text}
                  fontFamily="var(--font-sans)"
                >
                  {node.label.length > 10 ? node.label.slice(0, 10) + '…' : node.label}
                </text>
                <text
                  x={node.x + 45} y={node.y + 32}
                  textAnchor="middle" dominantBaseline="central"
                  fontSize={9} fill={c.text} opacity={0.7}
                  fontFamily="var(--font-sans)"
                >
                  {TYPE_LABEL[node.type]}
                </text>
              </g>
            );
          })}

          {/* Column headers */}
          {[
            { x: 60,  label: 'Sources' },
            { x: 310, label: 'Processing' },
            { x: 560, label: 'Storage' },
            { x: 800, label: 'Consumers' },
          ].map(h => (
            <text key={h.x} x={h.x + 45} y={30}
              textAnchor="middle"
              fontSize={10} fontWeight="500" fill="#9c9a92" letterSpacing="0.08em"
              fontFamily="var(--font-sans)"
              textDecoration="none"
              style={{ textTransform: 'uppercase' }}
            >
              {h.label.toUpperCase()}
            </text>
          ))}
        </svg>
      </div>

      {/* Detail panel */}
      {selected && (() => {
        const node = getNode(selected);
        const upstream = EDGES.filter(e => e.to === selected).map(e => getNode(e.from));
        const downstream = EDGES.filter(e => e.from === selected).map(e => getNode(e.to));
        const c = TYPE_COLOR[node.type];
        return (
          <div className="lineage-detail card fade-in">
            <div className="ld-header">
              <div className="ld-badge" style={{ background: c.bg, color: c.text, border: `0.5px solid ${c.stroke}` }}>
                {TYPE_LABEL[node.type]}
              </div>
              <div className="ld-name">{node.label}</div>
              <div className="ld-desc">{node.desc}</div>
            </div>
            <div className="ld-flows">
              {upstream.length > 0 && (
                <div className="ld-flow-section">
                  <div className="ldf-label">Upstream ({upstream.length})</div>
                  {upstream.map(n => (
                    <div key={n.id} className="ldf-node" onClick={() => setSelected(n.id)}
                      style={{ borderColor: TYPE_COLOR[n.type].stroke + '55', color: TYPE_COLOR[n.type].text }}>
                      ← {n.label}
                    </div>
                  ))}
                </div>
              )}
              {downstream.length > 0 && (
                <div className="ld-flow-section">
                  <div className="ldf-label">Downstream ({downstream.length})</div>
                  {downstream.map(n => (
                    <div key={n.id} className="ldf-node" onClick={() => setSelected(n.id)}
                      style={{ borderColor: TYPE_COLOR[n.type].stroke + '55', color: TYPE_COLOR[n.type].text }}>
                      → {n.label}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
