# Smart Data Platform

A full-stack data platform dashboard with real-time pipeline monitoring, data catalog, SQL query editor, lineage graph, alert management, and governance controls.

---

## Tech Stack

| Layer     | Technology |
|-----------|-----------|
| Frontend  | React 18, Vite, React Router, Recharts |
| Backend   | Node.js, Express, Socket.io |
| Styling   | Pure CSS with CSS variables (dark mode ready) |
| Real-time | WebSocket via Socket.io |

---

## Quick Start

### 1. Start the Backend

```bash
cd backend
npm install
npm run dev
# API running at http://localhost:4000
```

### 2. Start the Frontend

```bash
cd frontend
npm install
npm run dev
# UI running at http://localhost:3000
```

Open **http://localhost:3000** in your browser.

---

## Project Structure

```
smart-data-platform/
├── backend/
│   ├── server.js           # Express API + Socket.io server
│   └── package.json
│
└── frontend/
    ├── index.html
    ├── vite.config.js       # Proxy /api → localhost:4000
    ├── package.json
    └── src/
        ├── main.jsx         # React entry + router
        ├── styles/
        │   └── global.css   # Design tokens, resets, shared classes
        ├── utils/
        │   └── api.js       # All HTTP calls
        ├── hooks/
        │   └── useSocket.js # Socket.io React hook
        ├── components/
        │   ├── Layout.jsx   # Sidebar + top pipeline bar
        │   └── Layout.css
        └── pages/
            ├── Overview.jsx      # Dashboard: metrics, charts, activity
            ├── Pipelines.jsx     # Pipeline CRUD with live status
            ├── Catalog.jsx       # Data table browser
            ├── QueryEditor.jsx   # SQL editor with results
            ├── Lineage.jsx       # Interactive data lineage graph
            ├── Alerts.jsx        # Alert rules management
            └── Governance.jsx    # Access control + PII policies
```

---

## Features

### Overview Dashboard
- Live metric cards (records/sec, pipeline health, latency, schema errors)
- 24-hour area chart (ingestion throughput)
- Pipeline status table
- Activity feed
- Storage utilization bars

### Pipelines
- Full CRUD: create, pause/resume, delete
- Search and filter by status
- Real-time throughput updates via WebSocket

### Data Catalog
- Browse all registered tables
- Search by table name or schema
- Per-table schema preview

### Query Editor
- SQL textarea with Ctrl+Enter to run
- Syntax-aware UI
- Save and reuse queries
- Results table with execution time

### Data Lineage
- Interactive SVG graph: Sources → Processing → Storage → Consumers
- Hover/click to highlight upstream/downstream paths
- Detail panel showing related nodes

### Alerts
- Alert rules with severity levels (info / warning / critical)
- Fire/acknowledge/resolve workflow
- Create custom alert rules

### Governance
- Access control rules (RBAC)
- PII field policies (mask / redact / hash)
- Summary compliance stats

---

## API Endpoints

| Method | Path                          | Description             |
|--------|-------------------------------|-------------------------|
| GET    | /api/metrics                  | Current platform metrics|
| GET    | /api/metrics/throughput       | 24h chart data          |
| GET    | /api/metrics/storage          | Storage breakdown       |
| GET    | /api/pipelines                | List all pipelines      |
| POST   | /api/pipelines                | Create pipeline         |
| PATCH  | /api/pipelines/:id            | Update pipeline         |
| DELETE | /api/pipelines/:id            | Delete pipeline         |
| POST   | /api/pipelines/:id/toggle     | Pause / resume          |
| GET    | /api/activity                 | Recent activity feed    |
| GET    | /api/catalog                  | Data catalog tables     |
| GET    | /api/queries                  | Saved SQL queries       |
| POST   | /api/queries                  | Save a query            |
| POST   | /api/query/run                | Execute SQL (mock)      |

### WebSocket Events

| Event              | Direction    | Payload               |
|--------------------|--------------|-----------------------|
| metrics:update     | Server → Client | { records_per_sec, avg_latency_ms, pipeline_health } |
| pipeline:created   | Server → Client | Pipeline object       |
| pipeline:updated   | Server → Client | Pipeline object       |
| pipeline:deleted   | Server → Client | { id }               |
| activity:new       | Server → Client | Activity item         |

---

## Extending the Project

### Connect a real database
Replace the in-memory arrays in `backend/server.js` with Postgres queries using `pg` or `knex`.

### Add authentication
Add `express-jwt` middleware + a `/api/auth/login` route. Protect all routes with `requireAuth`.

### Real query execution
Replace the mock `/api/query/run` with an actual SQL client (e.g. `pg.query(sql)` or BigQuery SDK).

### Deploy
- **Backend**: Railway, Render, or any Node.js host
- **Frontend**: Vercel or Netlify (`npm run build` → deploy `dist/`)
- Set `VITE_API_URL=https://your-api.com` in frontend `.env`
