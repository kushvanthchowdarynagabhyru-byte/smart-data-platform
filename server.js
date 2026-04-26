const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json());

// ─── In-memory data store ───────────────────────────────────────────────────
let pipelines = [
  { id: 'p1', name: 'user_events_stream',  source: 'Kafka',    status: 'active',  throughput: 22100, lastRun: new Date(), errors: 0,   records: 8420000 },
  { id: 'p2', name: 'crm_daily_sync',      source: 'REST API', status: 'active',  throughput: 840,   lastRun: new Date(Date.now()-14*60000), errors: 0, records: 98440 },
  { id: 'p3', name: 'product_catalog_etl', source: 'Postgres', status: 'paused',  throughput: 0,     lastRun: new Date(Date.now()-72*60000), errors: 0, records: 12000 },
  { id: 'p4', name: 'payments_ledger',     source: 'Stripe',   status: 'active',  throughput: 112,   lastRun: new Date(), errors: 0,   records: 440200 },
  { id: 'p5', name: 'inventory_feed',      source: 'S3 CSV',   status: 'error',   throughput: 0,     lastRun: new Date(Date.now()-180*60000), errors: 3, records: 5200 },
  { id: 'p6', name: 'analytics_rollup',    source: 'Warehouse',status: 'active',  throughput: 5400,  lastRun: new Date(), errors: 0,   records: 2100000 },
];

let activity = [
  { id: 'a1', type: 'schema',   message: 'Schema migration applied on payments_ledger', time: new Date(Date.now()-2*60000), user: 'system' },
  { id: 'a2', type: 'error',    message: 'inventory_feed — malformed CSV row 4,201',     time: new Date(Date.now()-180*60000), user: 'ingest' },
  { id: 'a3', type: 'success',  message: 'crm_daily_sync completed 98,440 records',      time: new Date(Date.now()-14*60000), user: 'pipeline' },
  { id: 'a4', type: 'pause',    message: 'product_catalog_etl paused by admin',           time: new Date(Date.now()-72*60000), user: 'admin' },
  { id: 'a5', type: 'success',  message: 'payments_ledger processed 112k records',        time: new Date(Date.now()-30*60000), user: 'pipeline' },
];

const catalogTables = [
  { name: 'user_events',      schema: 'events',   rows: 84200000, size: '12.4 GB', updated: '2m ago',   owner: 'data-eng' },
  { name: 'crm_contacts',     schema: 'crm',      rows: 98440,    size: '440 MB',  updated: '14m ago',  owner: 'crm-team' },
  { name: 'product_catalog',  schema: 'products', rows: 12000,    size: '80 MB',   updated: '1h ago',   owner: 'product' },
  { name: 'payments',         schema: 'finance',  rows: 4402000,  size: '3.1 GB',  updated: 'just now', owner: 'finance' },
  { name: 'inventory',        schema: 'ops',      rows: 52000,    size: '210 MB',  updated: '3h ago',   owner: 'ops' },
  { name: 'analytics_agg',    schema: 'bi',       rows: 2100000,  size: '1.8 GB',  updated: 'just now', owner: 'bi-team' },
];

const savedQueries = [
  { id: 'q1', name: 'Top event sources',    sql: "SELECT source, COUNT(*) AS events\nFROM user_events\nWHERE ts > NOW() - INTERVAL '1 hour'\nGROUP BY source\nORDER BY events DESC\nLIMIT 10" },
  { id: 'q2', name: 'Active pipeline p50',  sql: "SELECT pipeline_name,\n  AVG(latency_ms) AS p50\nFROM pipeline_runs\nWHERE status = 'active'\nGROUP BY pipeline_name" },
  { id: 'q3', name: 'Revenue last 7 days',  sql: "SELECT DATE(created_at) AS day,\n  SUM(amount) AS revenue\nFROM payments\nWHERE created_at > NOW() - INTERVAL '7 days'\nGROUP BY day\nORDER BY day" },
];

// ─── Helpers ────────────────────────────────────────────────────────────────
function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  return `${Math.floor(s/3600)}h ago`;
}

function generateThroughputSeries() {
  const now = Date.now();
  return Array.from({ length: 24 }, (_, i) => ({
    time: new Date(now - (23 - i) * 3600000).toISOString(),
    records_in:  Math.floor(15000 + Math.sin(i * 0.4) * 5000 + Math.random() * 3000),
    records_out: Math.floor(14000 + Math.sin(i * 0.4) * 4500 + Math.random() * 2500),
  }));
}

// ─── REST Routes ─────────────────────────────────────────────────────────────

// Metrics overview
app.get('/api/metrics', (req, res) => {
  const active = pipelines.filter(p => p.status === 'active');
  const totalRps = active.reduce((s, p) => s + p.throughput, 0);
  const errorCount = pipelines.reduce((s, p) => s + p.errors, 0);
  res.json({
    records_per_sec: totalRps,
    pipeline_health: Math.round((active.length / pipelines.length) * 1000) / 10,
    avg_latency_ms: Math.floor(130 + Math.random() * 30),
    schema_errors: errorCount,
    active_pipelines: active.length,
    total_pipelines: pipelines.length,
  });
});

// Throughput chart
app.get('/api/metrics/throughput', (req, res) => {
  res.json(generateThroughputSeries());
});

// Storage
app.get('/api/metrics/storage', (req, res) => {
  res.json({
    total_tb: 2.4,
    breakdown: [
      { name: 'Analytics DB', used_pct: 58, size: '1.39 TB', color: '#1D9E75' },
      { name: 'Data Lake',    used_pct: 29, size: '0.70 TB', color: '#185FA5' },
      { name: 'Archive',      used_pct: 13, size: '0.31 TB', color: '#BA7517' },
    ],
  });
});

// Pipelines CRUD
app.get('/api/pipelines', (req, res) => {
  res.json(pipelines.map(p => ({ ...p, lastRun: timeAgo(p.lastRun) })));
});

app.get('/api/pipelines/:id', (req, res) => {
  const p = pipelines.find(p => p.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  res.json({ ...p, lastRun: timeAgo(p.lastRun) });
});

app.post('/api/pipelines', (req, res) => {
  const { name, source } = req.body;
  if (!name || !source) return res.status(400).json({ error: 'name and source required' });
  const newP = {
    id: 'p' + Date.now(), name, source,
    status: 'active', throughput: 0,
    lastRun: new Date(), errors: 0, records: 0,
  };
  pipelines.push(newP);
  addActivity('success', `Pipeline "${name}" created`, 'admin');
  io.emit('pipeline:created', newP);
  res.status(201).json(newP);
});

app.patch('/api/pipelines/:id', (req, res) => {
  const idx = pipelines.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  pipelines[idx] = { ...pipelines[idx], ...req.body };
  io.emit('pipeline:updated', pipelines[idx]);
  res.json(pipelines[idx]);
});

app.delete('/api/pipelines/:id', (req, res) => {
  const idx = pipelines.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  const removed = pipelines.splice(idx, 1)[0];
  addActivity('pause', `Pipeline "${removed.name}" deleted`, 'admin');
  io.emit('pipeline:deleted', { id: req.params.id });
  res.json({ ok: true });
});

// Toggle pipeline status
app.post('/api/pipelines/:id/toggle', (req, res) => {
  const p = pipelines.find(p => p.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  p.status = p.status === 'active' ? 'paused' : 'active';
  p.throughput = p.status === 'paused' ? 0 : Math.floor(Math.random() * 5000 + 500);
  addActivity(p.status === 'active' ? 'success' : 'pause', `Pipeline "${p.name}" ${p.status}`, 'admin');
  io.emit('pipeline:updated', p);
  res.json(p);
});

// Activity feed
app.get('/api/activity', (req, res) => {
  res.json(activity.slice(0, 20).map(a => ({ ...a, time: timeAgo(a.time) })));
});

// Data catalog
app.get('/api/catalog', (req, res) => {
  const q = (req.query.q || '').toLowerCase();
  res.json(q ? catalogTables.filter(t => t.name.includes(q) || t.schema.includes(q)) : catalogTables);
});

// Saved queries
app.get('/api/queries', (req, res) => res.json(savedQueries));

app.post('/api/queries', (req, res) => {
  const { name, sql } = req.body;
  if (!name || !sql) return res.status(400).json({ error: 'name and sql required' });
  const q = { id: 'q' + Date.now(), name, sql };
  savedQueries.push(q);
  res.status(201).json(q);
});

// Query execution (mock)
app.post('/api/query/run', (req, res) => {
  const { sql } = req.body;
  if (!sql) return res.status(400).json({ error: 'sql required' });
  setTimeout(() => {
    res.json({
      rows: [
        { source: 'mobile-app', events: 44200 },
        { source: 'web-browser', events: 31800 },
        { source: 'backend-api', events: 14200 },
        { source: 'iot-device', events: 8800 },
        { source: 'partner-feed', events: 3200 },
      ],
      columns: ['source', 'events'],
      execution_ms: Math.floor(40 + Math.random() * 120),
      rows_returned: 5,
    });
  }, 400 + Math.random() * 600);
});

// ─── Activity helper ─────────────────────────────────────────────────────────
function addActivity(type, message, user) {
  const entry = { id: 'a' + Date.now(), type, message, time: new Date(), user };
  activity.unshift(entry);
  if (activity.length > 50) activity.pop();
  io.emit('activity:new', { ...entry, time: 'just now' });
}

// ─── WebSocket live updates ───────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  socket.on('disconnect', () => console.log('Client disconnected:', socket.id));
});

// Simulate live metric changes
setInterval(() => {
  const active = pipelines.filter(p => p.status === 'active');
  active.forEach(p => {
    p.throughput = Math.max(50, p.throughput + Math.floor((Math.random() - 0.45) * 500));
    p.records += p.throughput;
  });
  const totalRps = active.reduce((s, p) => s + p.throughput, 0);
  io.emit('metrics:update', {
    records_per_sec: totalRps,
    avg_latency_ms: Math.floor(130 + Math.random() * 30),
    pipeline_health: Math.round((active.length / pipelines.length) * 1000) / 10,
  });
}, 2500);

// ─── Start ───────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`Smart Data Platform API running on http://localhost:${PORT}`));
