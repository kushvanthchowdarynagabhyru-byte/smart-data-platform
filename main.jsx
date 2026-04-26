import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './styles/global.css';
import Layout from './components/Layout';
import Overview from './pages/Overview';
import Pipelines from './pages/Pipelines';
import Catalog from './pages/Catalog';
import QueryEditor from './pages/QueryEditor';
import Lineage from './pages/Lineage';
import Alerts from './pages/Alerts';
import Governance from './pages/Governance';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Overview />} />
          <Route path="pipelines" element={<Pipelines />} />
          <Route path="catalog" element={<Catalog />} />
          <Route path="query" element={<QueryEditor />} />
          <Route path="lineage" element={<Lineage />} />
          <Route path="alerts" element={<Alerts />} />
          <Route path="governance" element={<Governance />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
