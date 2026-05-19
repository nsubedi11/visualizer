import React, { useState } from 'react';
import ClarifyDetail from './ClarifyDetail';

const COLS = [
  { key: 'entry_idx',      label: '#' },
  { key: 'clip_uid',       label: 'Clip UID' },
  { key: 'query',          label: 'Query' },
  { key: 'template_key',   label: 'Template' },
  { key: 'gt_span',        label: 'GT Span' },
  { key: 'clarifier_type', label: 'Clarifier' },
  { key: 'qa_count',       label: 'Q&A' },
];

const fmtCell = (entry, key) => {
  if (key === 'clip_uid')       return String(entry.clip_uid).slice(0, 8) + '…';
  if (key === 'query')          return String(entry.query).slice(0, 70) + (entry.query?.length > 70 ? '…' : '');
  if (key === 'gt_span')        return entry.gt_span ? `${entry.gt_span[0].toFixed(1)}–${entry.gt_span[1].toFixed(1)}s` : '—';
  if (key === 'qa_count')       return entry.qa_pairs?.length ?? 0;
  if (key === 'entry_idx')      return entry.entry_idx + 1;
  return entry[key] ?? '—';
};

const PAGE_SIZE = 100;

const ClarifyMenu = () => {
  const [path, setPath]               = useState('');
  const [files, setFiles]             = useState([]);
  const [directoryPath, setDirectoryPath] = useState('');
  const [currentFilePath, setCurrentFilePath] = useState('');
  const [entries, setEntries]         = useState(null);
  const [total, setTotal]             = useState(0);
  const [page, setPage]               = useState(0);
  const [filename, setFilename]       = useState('');
  const [selected, setSelected]       = useState(null);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState(null);

  const handlePathSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res  = await fetch('/api/check-clarify-files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path }),
      });
      const data = await res.json();
      if (data.error) { setError(data.error); setLoading(false); return; }
      setDirectoryPath(data.directoryPath);
      if (data.files.length === 0) {
        setError('No JSON files found at that path.');
        setLoading(false);
      } else if (data.files.length === 1) {
        await loadFile(data.directoryPath, data.files[0], 0);
      } else {
        setFiles(data.files);
        setLoading(false);
      }
    } catch (err) {
      setError(String(err));
      setLoading(false);
    }
  };

  const loadFile = async (dir, file, targetPage) => {
    setLoading(true);
    setError(null);
    const filePath = dir + '/' + file;
    try {
      const res  = await fetch('/api/get-clarify-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath, page: targetPage, pageSize: PAGE_SIZE }),
      });
      const data = await res.json();
      if (data.error) { setError(data.error); setLoading(false); return; }
      setEntries(data.entries);
      setTotal(data.total);
      setPage(data.page);
      setCurrentFilePath(filePath);
      setFilename(data.filename);
      setFiles([]);
      setLoading(false);
    } catch (err) {
      setError(String(err));
      setLoading(false);
    }
  };

  const goToPage = async (targetPage) => {
    setLoading(true);
    setError(null);
    try {
      const res  = await fetch('/api/get-clarify-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath: currentFilePath, page: targetPage, pageSize: PAGE_SIZE }),
      });
      const data = await res.json();
      if (data.error) { setError(data.error); setLoading(false); return; }
      setEntries(data.entries);
      setPage(data.page);
      setLoading(false);
    } catch (err) {
      setError(String(err));
      setLoading(false);
    }
  };

  // ── Detail view ────────────────────────────────────────────────────────────
  if (selected) {
    return <ClarifyDetail entry={selected} onBack={() => setSelected(null)} />;
  }

  // ── File picker ────────────────────────────────────────────────────────────
  if (files.length > 1 && !entries) {
    return (
      <div style={{ padding: 24, fontFamily: 'sans-serif' }}>
        <button onClick={() => setFiles([])}>← Back</button>
        <h2>Select a file</h2>
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {files.map(f => (
            <li key={f} style={{ margin: '6px 0' }}>
              <button onClick={() => loadFile(directoryPath, f, 0)}>{f}</button>
            </li>
          ))}
        </ul>
        {loading && <p>Loading…</p>}
      </div>
    );
  }

  // ── Entry table ────────────────────────────────────────────────────────────
  if (entries) {
    const totalPages = Math.ceil(total / PAGE_SIZE);
    return (
      <div style={{ padding: 16, fontFamily: 'sans-serif' }}>
        <button onClick={() => { setEntries(null); setFiles([]); setTotal(0); setPage(0); }}>← Back</button>
        <h2 style={{ display: 'inline', marginLeft: 16 }}>
          {filename} &nbsp;
          <span style={{ fontWeight: 400, fontSize: '0.7em', color: '#555' }}>
            ({total} entries)
          </span>
        </h2>
        <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={() => goToPage(page - 1)} disabled={page === 0 || loading}>← Prev</button>
          <span>Page {page + 1} of {totalPages} &nbsp;(showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total})</span>
          <button onClick={() => goToPage(page + 1)} disabled={page >= totalPages - 1 || loading}>Next →</button>
        </div>
        {loading && <p>Loading…</p>}
        <table className="text-pred-table" style={{ marginTop: 14 }}>
          <thead>
            <tr>
              {COLS.map(c => <th key={c.key}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {entries.map(e => (
              <tr key={e.annotation_uid} onClick={() => setSelected(e)} style={{ cursor: 'pointer' }}>
                {COLS.map(c => <td key={c.key}>{fmtCell(e, c.key)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={() => goToPage(page - 1)} disabled={page === 0 || loading}>← Prev</button>
          <span>Page {page + 1} of {totalPages}</span>
          <button onClick={() => goToPage(page + 1)} disabled={page >= totalPages - 1 || loading}>Next →</button>
        </div>
      </div>
    );
  }

  // ── Input form ─────────────────────────────────────────────────────────────
  return (
    <div style={{ padding: 24, fontFamily: 'sans-serif', maxWidth: 700 }}>
      <h2>Clarifying Q&amp;A Visualizer</h2>
      <p>
        Enter a path to a <code>clarify_*.json</code> file or a directory containing them.
      </p>
      <form onSubmit={handlePathSubmit}>
        <input
          type="text"
          value={path}
          onChange={e => setPath(e.target.value)}
          placeholder=".../NLQ_Clarify/clarify_qa_outputs"
          style={{ width: '100%', padding: '8px', fontSize: '0.95em', boxSizing: 'border-box' }}
        />
        <button type="submit" style={{ marginTop: 10 }} disabled={loading}>
          {loading ? 'Loading…' : 'Load'}
        </button>
      </form>
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </div>
  );
};

export default ClarifyMenu;
