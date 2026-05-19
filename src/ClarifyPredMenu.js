import React, { useState } from 'react';
import PredictionVisualization from './PredictionVisualization';
import PredictionVideoClip from './PredictionVideoClip';

// ── QA pair components (mirrors ClarifyDetail style) ─────────────────────────

const Collapsible = ({ label, content }) => {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ marginTop: 6 }}>
      <button onClick={() => setOpen(o => !o)} style={{
        background: 'none', border: '1px solid #ccc', borderRadius: 4,
        padding: '2px 10px', fontSize: '0.78em', cursor: 'pointer', color: '#555',
      }}>
        {open ? '▲' : '▶'} {label}
      </button>
      {open && (
        <pre style={{
          marginTop: 6, padding: '10px 14px', background: '#f8f8f8',
          border: '1px solid #ddd', borderRadius: 4, fontSize: '0.78em',
          whiteSpace: 'pre-wrap', wordBreak: 'break-word', maxHeight: 400, overflowY: 'auto',
        }}>
          {content}
        </pre>
      )}
    </div>
  );
};

const QAChat = ({ pair, idx, used }) => (
  <div style={{ marginBottom: 20, opacity: used === false ? 0.45 : 1 }}>
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 6 }}>
      <div style={{
        maxWidth: '72%', background: used ? '#e8f0fe' : '#f3f3f3',
        borderRadius: '16px 16px 4px 16px', padding: '10px 14px', fontSize: '0.92em',
      }}>
        <div style={{ fontWeight: 600, fontSize: '0.78em', color: used ? '#3c6bc9' : '#888', marginBottom: 4 }}>
          Q{idx + 1}{used ? ' ✓' : ''}
        </div>
        <div>{pair.question}</div>
        {pair.explanation && (
          <div style={{ marginTop: 4, fontSize: '0.8em', color: '#666', fontStyle: 'italic' }}>
            {pair.explanation}
          </div>
        )}
      </div>
    </div>
    <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 4 }}>
      <div style={{
        maxWidth: '72%', background: used ? '#f0fdf4' : '#f9f9f9',
        borderRadius: '16px 16px 16px 4px', padding: '10px 14px', fontSize: '0.92em',
        border: `1px solid ${used ? '#d1fae5' : '#e5e5e5'}`,
      }}>
        <div style={{ fontWeight: 600, fontSize: '0.78em', color: used ? '#15803d' : '#888', marginBottom: 4 }}>
          A{idx + 1}
        </div>
        <div>{pair.answer || <span style={{ color: '#999', fontStyle: 'italic' }}>No answer</span>}</div>
      </div>
    </div>
    {pair.clarifier_prompt && (
      <div style={{ paddingLeft: 8 }}>
        <Collapsible label="Clarifier prompt" content={pair.clarifier_prompt} />
      </div>
    )}
  </div>
);

const COLS = [
  { key: 'entry_idx', label: '#' },
  { key: 'clip_uid',  label: 'Clip UID' },
  { key: 'query',     label: 'Query' },
  { key: 'gt_span',   label: 'GT Span' },
  { key: 'top_pred',  label: 'Top Pred' },
  { key: 'top_score', label: 'Score' },
  { key: 'top_iou',   label: 'IoU' },
];

const fmtCell = (e, key) => {
  if (key === 'entry_idx') return e.entry_idx + 1;
  if (key === 'clip_uid')  return String(e.clip_uid).slice(0, 8) + '…';
  if (key === 'query')     return String(e.query).slice(0, 70) + (e.query?.length > 70 ? '…' : '');
  if (key === 'gt_span')   return e.gt_spans?.[0] ? `${e.gt_spans[0][0].toFixed(1)}–${e.gt_spans[0][1].toFixed(1)}s` : '—';
  if (key === 'top_pred')  return e.preds?.[0]    ? `${e.preds[0][0].toFixed(1)}–${e.preds[0][1].toFixed(1)}s`    : '—';
  if (key === 'top_score') return e.scores?.[0]   != null ? e.scores[0].toFixed(3) : '—';
  if (key === 'top_iou')   return e.top1_iou      != null ? e.top1_iou.toFixed(3)  : '—';
  return e[key] ?? '—';
};

const rowStyle = (e) => {
  const iou = e.top1_iou ?? 0;
  if (iou >= 0.5) return { background: '#d4edda' };
  if (iou >= 0.3) return { background: '#fff3cd' };
  return {};
};

const PAGE_SIZE = 100;


// ── Detail view ─────────────────────────────────────────────────────────────

const ClarifyPredDetail = ({ entry, onBack }) => {
  const [currentTime, setCurrentTime] = useState(0);

  const qaIdPrefix = entry.annotation_uid + '__qa';
  // Build ordered list of used QA pairs from clarify_ids_used order
  const usedPairs = (entry.clarify_ids_used || []).map(cid => {
    const idx = parseInt(cid.replace(qaIdPrefix, ''), 10);
    return { idx, pair: entry.qa_pairs?.[idx] };
  }).filter(x => x.pair != null);

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', padding: 20, fontFamily: 'sans-serif' }}>
      <button onClick={onBack}>← Back to list</button>

      {/* Header */}
      <div style={{
        background: '#f5f7fa', borderLeft: '4px solid #4a90d9',
        padding: '12px 16px', borderRadius: '0 6px 6px 0', margin: '14px 0',
      }}>
        <div style={{ fontSize: '0.8em', color: '#888', fontFamily: 'monospace', marginBottom: 6 }}>
          {entry.annotation_uid} · clip: {entry.clip_uid}
        </div>
        <div style={{ fontWeight: 700, fontSize: '1.05em', marginBottom: 6 }}>{entry.query}</div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: '0.82em' }}>
          {entry.template && (
            <span style={{ background: '#e0e7ff', color: '#3730a3', borderRadius: 4, padding: '2px 8px' }}>
              {entry.template}
            </span>
          )}
          {entry.slot_x && (
            <span style={{ background: '#fef3c7', color: '#92400e', borderRadius: 4, padding: '2px 8px' }}>
              slot: {entry.slot_x}
            </span>
          )}
          {entry.clarifier_type && (
            <span style={{ background: '#fce7f3', color: '#9d174d', borderRadius: 4, padding: '2px 8px' }}>
              {entry.clarifier_type} clarifier
            </span>
          )}
          <span style={{ background: '#d1fae5', color: '#065f46', borderRadius: 4, padding: '2px 8px' }}>
            top IoU: {entry.top1_iou?.toFixed(3)}
          </span>
          <span style={{ background: '#e0f2fe', color: '#0369a1', borderRadius: 4, padding: '2px 8px' }}>
            {usedPairs.length} QA used
          </span>
        </div>
      </div>

      {/* QA pairs (used only, in order) */}
      {usedPairs.length > 0 && (
        <>
          <h3 style={{ marginTop: 4, marginBottom: 12, borderBottom: '1px solid #eee', paddingBottom: 6 }}>
            Clarifying Q&amp;A ({usedPairs.length} pairs)
          </h3>
          {entry.questioner_prompt && (
            <div style={{ marginBottom: 12 }}>
              <Collapsible label="Questioner prompt" content={entry.questioner_prompt} />
            </div>
          )}
          {usedPairs.map(({ idx, pair }, order) => (
            <QAChat key={order} pair={pair} idx={idx} used={true} />
          ))}
        </>
      )}

      {/* Timeline + video */}
      <PredictionVisualization annotation={entry} currentTime={currentTime} duration={entry.duration} />
      <PredictionVideoClip annotation={entry} onTimeUpdate={setCurrentTime} taskType="nlq" />
    </div>
  );
};


// ── Main menu ────────────────────────────────────────────────────────────────

const ClarifyPredMenu = () => {
  const [path, setPath]           = useState('');
  const [dirPath, setDirPath]     = useState('');
  // epochs: [{name: 'epoch000', kfiles: ['val_k0_pred.pkl', ...]}, ...]
  const [epochs, setEpochs]       = useState([]);
  const [epoch, setEpoch]         = useState('');
  const [kfiles, setKfiles]       = useState([]);   // kfiles for selected epoch
  const [kfile, setKfile]         = useState(null); // null = all merged
  const [entries, setEntries]     = useState(null);
  const [total, setTotal]         = useState(0);
  const [page, setPage]           = useState(0);
  const [selected, setSelected]   = useState(null);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState(null);

  const handlePathSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res  = await fetch('/api/check-clarify-pred-dir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path }),
      });
      const data = await res.json();
      if (data.error) { setError(data.error); setLoading(false); return; }
      setDirPath(data.dirPath);
      setEpochs(data.epochs);  // [{name, kfiles}, ...]
      setLoading(false);
    } catch (err) {
      setError(String(err));
      setLoading(false);
    }
  };

  // Called after selecting an epoch — show kfile picker
  const selectEpoch = (ep) => {
    setEpoch(ep.name);
    setKfiles(ep.kfiles);
  };

  const _loadData = async (dir, ep, kf, targetPage) => {
    setLoading(true);
    setError(null);
    try {
      const res  = await fetch('/api/get-clarify-pred-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dirPath: dir, epoch: ep, kfile: kf, page: targetPage, pageSize: PAGE_SIZE }),
      });
      const data = await res.json();
      if (data.error) { setError(data.error); setLoading(false); return; }
      setEntries(data.entries);
      setTotal(data.total);
      setPage(data.page);
      setKfile(kf);
      setKfiles([]);
      setEpochs([]);
      setLoading(false);
    } catch (err) {
      setError(String(err));
      setLoading(false);
    }
  };

  const loadKfile = (kf) => _loadData(dirPath, epoch, kf, 0);
  const goToPage  = (pg)  => _loadData(dirPath, epoch, kfile, pg);

  const resetToKfiles = () => { setEntries(null); setKfiles(epochs.find(e => e.name === epoch)?.kfiles ?? []); };
  const resetToEpochs = () => { setEntries(null); setKfiles([]); setEpoch(''); };
  const resetToPath   = () => { resetToEpochs(); setEpochs([]); };

  // ── Detail ────────────────────────────────────────────────────────────────
  if (selected) {
    return <ClarifyPredDetail entry={selected} onBack={() => setSelected(null)} />;
  }

  // ── Table ─────────────────────────────────────────────────────────────────
  if (entries) {
    const label = `${epoch} / ${kfile ?? 'all merged'}`;
    const totalPages = Math.ceil(total / PAGE_SIZE);
    const Pager = () => (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button onClick={() => goToPage(page - 1)} disabled={page === 0 || loading}>← Prev</button>
        <span>Page {page + 1} of {totalPages} &nbsp;({page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total})</span>
        <button onClick={() => goToPage(page + 1)} disabled={page >= totalPages - 1 || loading}>Next →</button>
      </div>
    );
    return (
      <div style={{ padding: 16, fontFamily: 'sans-serif' }}>
        <button onClick={resetToKfiles}>← Back</button>
        <h2 style={{ display: 'inline', marginLeft: 16 }}>
          {label} &nbsp;
          <span style={{ fontWeight: 400, fontSize: '0.7em', color: '#555' }}>({total} predictions, sorted by IoU ↑)</span>
        </h2>
        <div style={{ marginTop: 10 }}><Pager /></div>
        {loading && <p>Loading…</p>}
        <table className="text-pred-table" style={{ marginTop: 14 }}>
          <thead>
            <tr>{COLS.map(c => <th key={c.key}>{c.label}</th>)}</tr>
          </thead>
          <tbody>
            {entries.map(e => (
              <tr key={e.query_id || e.annotation_uid} onClick={() => setSelected(e)}
                  style={{ cursor: 'pointer', ...rowStyle(e) }}>
                {COLS.map(c => <td key={c.key}>{fmtCell(e, c.key)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ marginTop: 10 }}><Pager /></div>
      </div>
    );
  }

  // ── K-fold picker ─────────────────────────────────────────────────────────
  if (kfiles.length > 0) {
    return (
      <div style={{ padding: 24, fontFamily: 'sans-serif' }}>
        <button onClick={resetToEpochs}>← Back</button>
        <h2>{epoch} — select k-fold</h2>
        <ul style={{ listStyle: 'none', padding: 0 }}>
          <li style={{ margin: '6px 0' }}>
            <button onClick={() => loadKfile(null)}>All (merged)</button>
          </li>
          {kfiles.map(kf => (
            <li key={kf} style={{ margin: '6px 0' }}>
              <button onClick={() => loadKfile(kf)}>{kf}</button>
            </li>
          ))}
        </ul>
        {loading && <p>Loading…</p>}
        {error && <p style={{ color: 'red' }}>{error}</p>}
      </div>
    );
  }

  // ── Epoch picker ─────────────────────────────────────────────────────────
  if (epochs.length > 0) {
    return (
      <div style={{ padding: 24, fontFamily: 'sans-serif' }}>
        <button onClick={resetToPath}>← Back</button>
        <h2>Select an epoch</h2>
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {epochs.map(ep => (
            <li key={ep.name} style={{ margin: '6px 0' }}>
              <button onClick={() => selectEpoch(ep)}>
                {ep.name} &nbsp;<span style={{ color: '#888', fontSize: '0.85em' }}>({ep.kfiles.length} files)</span>
              </button>
            </li>
          ))}
        </ul>
        {loading && <p>Loading…</p>}
      </div>
    );
  }

  // ── Path input ────────────────────────────────────────────────────────────
  return (
    <div style={{ padding: 24, fontFamily: 'sans-serif', maxWidth: 700 }}>
      <h2>Clarify Prediction Visualizer</h2>
      <p>
        Enter path to a results directory containing <code>epoch*/val_k*_pred.pkl</code> files.
      </p>
      <form onSubmit={handlePathSubmit}>
        <input
          type="text"
          value={path}
          onChange={e => setPath(e.target.value)}
          placeholder=".../results/pred_nlq_clarify_lr1e-5"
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

export default ClarifyPredMenu;
