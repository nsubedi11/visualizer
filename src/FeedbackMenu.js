import React, { useState, useRef } from 'react';
import FeedbackVisualization from './FeedbackVisualization';
import FeedbackVideoClip from './FeedbackVideoClip';

const FEEDBACK_TYPES = [
  { key: 'nlq_feedbacks',          label: 'NLQ',      taskType: 'nlq' },
  { key: 'goalstep_nlq_feedbacks', label: 'GoalStep', taskType: 'goalstep_nlq' },
  { key: 'hd_epic_nlq_feedbacks',  label: 'HD-Epic',  taskType: 'hd_epic_nlq' },
];

const PAGE_SIZE = 200;

const hasAnyFeedback = (clip) =>
  FEEDBACK_TYPES.some(ft => {
    const fb = clip[ft.key];
    return fb && fb.feedbacks && fb.feedbacks.length > 0;
  });

const hasDifficultUid = (clip) =>
  FEEDBACK_TYPES.some(ft => {
    const uids = clip[ft.key]?.annotation_uids || [];
    return uids.some(uid => uid && uid.includes('difficult'));
  });

const fetchPage = (filePath, page) =>
  fetch('/api/get_feedback_data', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path: filePath, page, pageSize: PAGE_SIZE }),
  }).then(r => r.json());

const FeedbackMenu = () => {
  const [path, setPath] = useState(
    "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/dataset/all_fb/train.json"
  );
  const [clips, setClips] = useState(null);
  const [loadedCount, setLoadedCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [filterDifficult, setFilterDifficult] = useState(true);
  const [selectedClip, setSelectedClip] = useState(null);
  const [selectedAnnotation, setSelectedAnnotation] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const activeLoad = useRef(null);  // tracks current load session to cancel stale updates

  const handlePathSubmit = async (e) => {
    e.preventDefault();
    const sessionId = {};
    activeLoad.current = sessionId;
    setLoading(true);
    setClips(null);
    setLoadedCount(0);
    setTotalCount(0);
    setSelectedClip(null);
    setSelectedAnnotation(null);

    try {
      // Page 0: fast first render
      const first = await fetchPage(path, 0);
      if (activeLoad.current !== sessionId) return;

      const total = first.total || 0;
      const firstBatch = (first.feedback_data || []).filter(hasAnyFeedback);
      setTotalCount(total);
      setClips(firstBatch);
      setLoadedCount(Math.min(PAGE_SIZE, total));

      // Remaining pages: fire all concurrently, append as each resolves
      const totalPages = Math.ceil(total / PAGE_SIZE);
      const remaining = Array.from({ length: totalPages - 1 }, (_, i) => fetchPage(path, i + 1));
      for (const promise of remaining) {
        const data = await promise;
        if (activeLoad.current !== sessionId) return;
        const batch = (data.feedback_data || []).filter(hasAnyFeedback);
        setClips(prev => [...(prev || []), ...batch]);
        setLoadedCount(prev => prev + PAGE_SIZE);
      }
    } catch (err) {
      console.error('Error loading feedback data:', err);
    } finally {
      if (activeLoad.current === sessionId) setLoading(false);
    }
  };

  const buildAnnotation = (clip, feedbackType, idx) => {
    const fb = clip[feedbackType.key];
    return {
      annotation_uid: `${clip.annotation_uid}__${feedbackType.key}__${idx}`,
      clip_uid: clip.annotation_uid,
      task_type: feedbackType.taskType,
      query: fb.sentences[idx],
      feedback: fb.feedbacks[idx],
      response: fb.feedbacks[idx],
      gt_span: fb.exact_times[idx],
      wrong_span: fb.pred_exact_times[idx],
      duration: clip.clip_duration,
      guidelines: fb.guidelines_followed ? fb.guidelines_followed[idx] : '',
    };
  };

  // View: annotation detail
  if (selectedAnnotation) {
    return (
      <div className="App">
        <button onClick={() => setSelectedAnnotation(null)}>← Back to clip</button>
        <p><strong>Clip:</strong> {selectedAnnotation.clip_uid}</p>
        <p><strong>Query:</strong> {selectedAnnotation.query}</p>
        <p><strong>Guidelines followed:</strong> {selectedAnnotation.guidelines}</p>
        <FeedbackVisualization
          currentTime={currentTime}
          duration={selectedAnnotation.duration}
          annotation={selectedAnnotation}
        />
        <FeedbackVideoClip
          annotation={selectedAnnotation}
          onTimeUpdate={setCurrentTime}
        />
        <textarea readOnly value={selectedAnnotation.feedback} cols={150} rows={6} />
      </div>
    );
  }

  // View: clip detail (query list grouped by feedback type)
  if (selectedClip) {
    return (
      <div>
        <button onClick={() => setSelectedClip(null)}>← Back to clip list</button>
        <h2>Clip: {selectedClip.annotation_uid}</h2>
        <p>Duration: {selectedClip.clip_duration?.toFixed(1)}s</p>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '12px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={filterDifficult}
            onChange={e => setFilterDifficult(e.target.checked)}
          />
          Only show "difficult" entries
        </label>
        {FEEDBACK_TYPES.map(ft => {
          const fb = selectedClip[ft.key];
          if (!fb || !fb.feedbacks || fb.feedbacks.length === 0) return null;
          const indices = fb.sentences
            .map((_, idx) => idx)
            .filter(idx => !filterDifficult || (fb.annotation_uids?.[idx] ?? '').includes('difficult'));
          if (indices.length === 0) return null;
          return (
            <div key={ft.key} style={{ marginBottom: '24px' }}>
              <h3>{ft.label} ({indices.length}{filterDifficult ? ' difficult' : ''} / {fb.feedbacks.length} total)</h3>
              <ul>
                {indices.map(idx => (
                  <li key={idx} style={{ marginBottom: '8px' }}>
                    <button onClick={() => setSelectedAnnotation(buildAnnotation(selectedClip, ft, idx))}>
                      [{idx}] {fb.sentences[idx]}
                    </button>
                    <span style={{ marginLeft: '12px', color: '#555', fontSize: '0.9em' }}>
                      {fb.feedbacks[idx]?.slice(0, 100)}…
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    );
  }

  // View: clip list
  if (clips !== null) {
    const pct = totalCount > 0 ? Math.min(100, Math.round((loadedCount / totalCount) * 100)) : 0;
    const visibleClips = filterDifficult ? clips.filter(hasDifficultUid) : clips;
    return (
      <div>
        <button onClick={() => { activeLoad.current = null; setClips(null); setLoading(false); }}>
          ← Back to file input
        </button>
        <h2>
          Clips with feedback: {visibleClips.length}{filterDifficult ? ` (difficult only)` : ` / ${clips.length} total`}
          {loading && (
            <span style={{ fontSize: '0.85em', color: '#888', marginLeft: '12px' }}>
              loading… {pct}% ({Math.min(loadedCount, totalCount)}/{totalCount})
            </span>
          )}
        </h2>
        {loading && (
          <div style={{ width: '400px', height: '6px', background: '#ddd', borderRadius: '3px', marginBottom: '8px' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: '#4a90d9', borderRadius: '3px', transition: 'width 0.3s' }} />
          </div>
        )}
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '12px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={filterDifficult}
            onChange={e => setFilterDifficult(e.target.checked)}
          />
          Only show clips with "difficult" annotation UIDs
        </label>
        <ul>
          {visibleClips.map((clip, i) => {
            const counts = FEEDBACK_TYPES
              .map(ft => {
                const n = clip[ft.key]?.feedbacks?.length || 0;
                return n > 0 ? `${ft.label}: ${n}` : null;
              })
              .filter(Boolean)
              .join(' | ');
            return (
              <li key={i} style={{ marginBottom: '4px' }}>
                <button onClick={() => setSelectedClip(clip)}>
                  {clip.annotation_uid}
                </button>
                <span style={{ marginLeft: '12px', color: '#555', fontSize: '0.9em' }}>{counts}</span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  // View: path input
  return (
    <div>
      <form onSubmit={handlePathSubmit}>
        <label>
          Path:
          <input
            type="text"
            value={path}
            onChange={e => setPath(e.target.value)}
            style={{ width: '600px', marginLeft: '8px' }}
          />
        </label>
        <button type="submit" disabled={loading} style={{ marginLeft: '8px' }}>
          {loading ? 'Loading…' : 'Load'}
        </button>
      </form>
    </div>
  );
};

export default FeedbackMenu;