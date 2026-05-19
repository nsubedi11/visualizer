import React, { useState, useMemo } from 'react';
import TextPredDetail from './TextPredDetail';

// Columns shown per task type (no redundant "Task" column once filtered)
const COLS_BY_TASK = {
  description: [
    { key: 'sample_idx', label: '#' },
    { key: 'clip_uid',   label: 'Clip UID' },
    { key: 'query',      label: 'Query' },
    { key: 'meteor',     label: 'METEOR' },
    { key: 'rouge1',     label: 'ROUGE-1' },
    { key: 'rouge2',     label: 'ROUGE-2' },
    { key: 'rougeL',     label: 'ROUGE-L' },
  ],
  nlq: [
    { key: 'sample_idx', label: '#' },
    { key: 'clip_uid',   label: 'Clip UID' },
    { key: 'query',      label: 'Query' },
    { key: 'iou',        label: 'IoU' },
    { key: 'gt_start',   label: 'GT Start' },
    { key: 'gt_end',     label: 'GT End' },
    { key: 'meteor',     label: 'METEOR' },
    { key: 'rouge1',     label: 'ROUGE-1' },
    { key: 'rouge2',     label: 'ROUGE-2' },
    { key: 'rougeL',     label: 'ROUGE-L' },
  ],
  cat: [
    { key: 'sample_idx', label: '#' },
    { key: 'clip_uid',   label: 'Clip UID' },
    { key: 'query',      label: 'Query' },
    { key: 'precision',  label: 'Precision' },
    { key: 'recall',     label: 'Recall' },
    { key: 'f1',         label: 'F1' },
  ],
};

// Fallback when task_type is absent / unrecognised
const DEFAULT_COLS = COLS_BY_TASK.description;

const TASK_LABELS = {
  description: 'Description',
  nlq:         'NLQ (Natural Language Query)',
  cat:         'Categorisation',
};

const fmt = (val, key) => {
  if (key === 'clip_uid') return String(val).slice(0, 8) + '…';
  if (key === 'query')    return String(val).slice(0, 65) + (String(val).length > 65 ? '…' : '');
  if (typeof val === 'number') return val.toFixed(3);
  return val ?? '—';
};

const TextPredMenu = () => {
  const [path, setPath]               = useState('');
  const [stepFiles, setStepFiles]     = useState([]);
  const [directoryPath, setDirectoryPath] = useState('');
  const [predictions, setPredictions] = useState(null);   // all predictions from file
  const [step, setStep]               = useState(null);
  const [taskTypes, setTaskTypes]     = useState([]);      // unique task_type values found
  const [activeTask, setActiveTask]   = useState(null);    // currently selected task_type
  const [nlqStats, setNlqStats]       = useState(null);
  const [selected, setSelected]       = useState(null);    // row opened in detail
  const [sortConfig, setSortConfig]   = useState({ key: null, dir: 'asc' });
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState(null);

  // ── helpers ──────────────────────────────────────────────────────────────

  const cols = COLS_BY_TASK[activeTask] ?? DEFAULT_COLS;

  // metricType passed down to detail view so it knows which metric badges to show
  const metricType = activeTask === 'cat' ? 'cat' : activeTask === 'nlq' ? 'nlq' : 'desc';

  const handlePathSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/check-text-pred-files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path }),
      });
      const data = await res.json();
      if (data.error) { setError(data.error); setLoading(false); return; }
      setDirectoryPath(data.directoryPath);
      if (data.stepFiles.length === 0) {
        setError('No eval_predictions_step*.json files found.');
        setLoading(false);
      } else if (data.stepFiles.length === 1) {
        await loadFile(data.directoryPath, data.stepFiles[0]);
      } else {
        setStepFiles(data.stepFiles);
        setLoading(false);
      }
    } catch (err) {
      setError(String(err));
      setLoading(false);
    }
  };

  const loadFile = async (dir, filename) => {
    setLoading(true);
    setError(null);
    const filePath = dir + '/' + filename;
    try {
      const res = await fetch('/api/get-text-pred-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath }),
      });
      const data = await res.json();
      if (data.error) { setError(data.error); setLoading(false); return; }

      const preds = data.predictions;
      const types = [...new Set(preds.map(p => p.task_type).filter(Boolean))];

      setPredictions(preds);
      setStep(data.step);
      setTaskTypes(types);
      setNlqStats(data.nlqStats || null);
      // Auto-select if only one task type present
      setActiveTask(types.length === 1 ? types[0] : null);
      setLoading(false);
    } catch (err) {
      setError(String(err));
      setLoading(false);
    }
  };

  const handleSort = (key) => {
    setSortConfig(prev =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    );
  };

  const filteredPredictions = useMemo(() => {
    if (!predictions) return [];
    if (!activeTask) return predictions;
    return predictions.filter(p => p.task_type === activeTask);
  }, [predictions, activeTask]);

  const sortedPredictions = useMemo(() => {
    if (!sortConfig.key) return filteredPredictions;
    return [...filteredPredictions].sort((a, b) => {
      const av = a[sortConfig.key], bv = b[sortConfig.key];
      if (typeof av === 'number') return sortConfig.dir === 'asc' ? av - bv : bv - av;
      return sortConfig.dir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [filteredPredictions, sortConfig]);

  // ── Detail view ──────────────────────────────────────────────────────────
  if (selected) {
    return (
      <TextPredDetail
        prediction={selected}
        metricType={metricType}
        onBack={() => setSelected(null)}
      />
    );
  }

  // ── Step picker ──────────────────────────────────────────────────────────
  if (stepFiles.length > 1 && !predictions) {
    return (
      <div style={{ padding: 24, fontFamily: 'sans-serif' }}>
        <button onClick={() => setStepFiles([])}>← Back</button>
        <h2>Select a checkpoint</h2>
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {stepFiles.map(f => (
            <li key={f} style={{ margin: '6px 0' }}>
              <button onClick={() => loadFile(directoryPath, f)}>{f}</button>
            </li>
          ))}
        </ul>
        {loading && <p>Loading…</p>}
      </div>
    );
  }

  // ── Task-type picker ──────────────────────────────────────────────────────
  if (predictions && taskTypes.length > 1 && !activeTask) {
    const countByType = {};
    taskTypes.forEach(t => { countByType[t] = predictions.filter(p => p.task_type === t).length; });

    return (
      <div style={{ padding: 24, fontFamily: 'sans-serif' }}>
        <button onClick={() => { setPredictions(null); setStepFiles([]); }}>← Back</button>
        <h2 style={{ marginTop: 16 }}>
          Select task type {step != null ? `— step ${step}` : ''}
        </h2>
        <p style={{ color: '#555' }}>{predictions.length} total samples across {taskTypes.length} task types</p>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 12 }}>
          {taskTypes.map(t => (
            <button
              key={t}
              onClick={() => { setActiveTask(t); setSortConfig({ key: null, dir: 'asc' }); }}
              style={{
                padding: '14px 24px', fontSize: '1em', borderRadius: 8,
                border: '2px solid #2c7bb6', background: '#f0f7ff',
                cursor: 'pointer', textAlign: 'left',
              }}
            >
              <div style={{ fontWeight: 600 }}>{TASK_LABELS[t] ?? t}</div>
              <div style={{ fontSize: '0.85em', color: '#555', marginTop: 4 }}>
                {countByType[t]} samples
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ── Table view ──────────────────────────────────────────────────────────
  if (predictions && activeTask) {
    const canGoBackToTaskPicker = taskTypes.length > 1;
    return (
      <div style={{ padding: 16, fontFamily: 'sans-serif' }}>
        <button onClick={() => {
          if (canGoBackToTaskPicker) { setActiveTask(null); setSortConfig({ key: null, dir: 'asc' }); }
          else { setPredictions(null); setStepFiles([]); }
        }}>← Back</button>
        <h2 style={{ display: 'inline', marginLeft: 16 }}>
          {TASK_LABELS[activeTask] ?? activeTask}
          {step != null ? ` — step ${step}` : ''}
          {' '}({sortedPredictions.length} samples)
        </h2>
        {activeTask === 'nlq' && nlqStats && nlqStats.n > 0 && (
          <div style={{
            display: 'inline-flex', gap: 24, marginTop: 10, marginBottom: 4,
            padding: '8px 16px', background: '#f0f7ff', borderRadius: 8,
            fontSize: '0.9em', fontWeight: 600,
          }}>
            <span>Recall@1 IoU≥0.3: {(nlqStats.recall_at_03 * 100).toFixed(1)}%</span>
            <span>Recall@1 IoU≥0.5: {(nlqStats.recall_at_05 * 100).toFixed(1)}%</span>
            <span style={{ fontWeight: 400, color: '#555' }}>Mean IoU: {nlqStats.mean_iou.toFixed(3)}</span>
            <span style={{ fontWeight: 400, color: '#555' }}>n={nlqStats.n}</span>
          </div>
        )}
        <table className="text-pred-table" style={{ marginTop: 12 }}>
          <thead>
            <tr>
              {cols.map(c => (
                <th key={c.key} onClick={() => handleSort(c.key)}>
                  {c.label}
                  {sortConfig.key === c.key ? (sortConfig.dir === 'asc' ? ' ▲' : ' ▼') : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedPredictions.map(p => (
              <tr key={p.sample_idx} onClick={() => setSelected(p)}>
                {cols.map(c => (
                  <td key={c.key}>{fmt(p[c.key], c.key)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  // ── Input form ──────────────────────────────────────────────────────────
  return (
    <div style={{ padding: 24, fontFamily: 'sans-serif', maxWidth: 700 }}>
      <h2>Text Predictions Visualizer</h2>
      <p>Enter a path to a results directory or a specific <code>eval_predictions_step*.json</code> file.</p>
      <form onSubmit={handlePathSubmit}>
        <input
          type="text"
          value={path}
          onChange={e => setPath(e.target.value)}
          placeholder="/scratch/.../results/ego4d_desc_span_sft"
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

export default TextPredMenu;
