import React, { useRef, useEffect, useState } from 'react';
import TextPredVisualization from './TextPredVisualization';

const Collapsible = ({ label, content }) => {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ marginTop: 6 }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          background: 'none', border: '1px solid #ccc', borderRadius: 4,
          padding: '2px 10px', fontSize: '0.78em', cursor: 'pointer',
          color: '#555',
        }}
      >
        {open ? '▲' : '▶'} {label}
      </button>
      {open && (
        <pre style={{
          marginTop: 6, padding: '10px 14px', background: '#f8f8f8',
          border: '1px solid #ddd', borderRadius: 4,
          fontSize: '0.78em', whiteSpace: 'pre-wrap', wordBreak: 'break-word',
          maxHeight: 400, overflowY: 'auto',
        }}>
          {content}
        </pre>
      )}
    </div>
  );
};

const QAChat = ({ pair, idx }) => {
  const hasThinking = pair.thinking && pair.thinking.trim().length > 0;
  return (
    <div style={{ marginBottom: 20 }}>
      {/* Question bubble */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 6 }}>
        <div style={{
          maxWidth: '72%', background: '#e8f0fe', borderRadius: '16px 16px 4px 16px',
          padding: '10px 14px', fontSize: '0.92em',
        }}>
          <div style={{ fontWeight: 600, fontSize: '0.78em', color: '#3c6bc9', marginBottom: 4 }}>
            Q{idx + 1}
          </div>
          <div>{pair.question}</div>
          {pair.explanation && (
            <div style={{ marginTop: 4, fontSize: '0.8em', color: '#666', fontStyle: 'italic' }}>
              {pair.explanation}
            </div>
          )}
        </div>
      </div>

      {/* Answer bubble */}
      <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 4 }}>
        <div style={{
          maxWidth: '72%', background: '#f0fdf4', borderRadius: '16px 16px 16px 4px',
          padding: '10px 14px', fontSize: '0.92em',
          border: '1px solid #d1fae5',
        }}>
          <div style={{ fontWeight: 600, fontSize: '0.78em', color: '#15803d', marginBottom: 4 }}>
            A{idx + 1}
          </div>
          <div>{pair.answer || <span style={{ color: '#999', fontStyle: 'italic' }}>No answer</span>}</div>
        </div>
      </div>

      {/* Collapsible prompts */}
      <div style={{ paddingLeft: 8 }}>
        {pair.clarifier_prompt && (
          <Collapsible label="Clarifier prompt" content={pair.clarifier_prompt} />
        )}
        {hasThinking && (
          <Collapsible label="Model thinking" content={pair.thinking} />
        )}
      </div>
    </div>
  );
};

const ClarifyDetail = ({ entry, onBack }) => {
  const videoRef = useRef(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [pauseTime, setPauseTime]     = useState(null);
  const [clipDur, setClipDur]         = useState(0);

  const gtStart = entry.gt_span?.[0];
  const gtEnd   = entry.gt_span?.[1];
  const hasGt   = gtStart != null && gtEnd != null;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = 0;
    const onMeta = () => setClipDur(video.duration);
    video.addEventListener('loadedmetadata', onMeta);
    return () => video.removeEventListener('loadedmetadata', onMeta);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onTimeUpdate = () => {
      const t = video.currentTime;
      setCurrentTime(t);
      if (pauseTime !== null && t >= pauseTime) {
        video.pause();
        setPauseTime(null);
      }
    };
    video.addEventListener('timeupdate', onTimeUpdate);
    return () => video.removeEventListener('timeupdate', onTimeUpdate);
  }, [pauseTime]);

  const seekToGt = () => {
    if (videoRef.current && hasGt) {
      videoRef.current.currentTime = gtStart;
      setPauseTime(null);
      videoRef.current.play()
        .then(() => setPauseTime(gtEnd))
        .catch(err => console.error('Play failed:', err));
    }
  };

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', padding: 20, fontFamily: 'sans-serif' }}>
      <button onClick={onBack} style={{ marginBottom: 14 }}>← Back to list</button>

      {/* Header metadata */}
      <div style={{
        background: '#f5f7fa', borderLeft: '4px solid #4a90d9',
        padding: '12px 16px', borderRadius: '0 6px 6px 0', marginBottom: 16,
      }}>
        <div style={{ fontSize: '0.8em', color: '#888', fontFamily: 'monospace', marginBottom: 6 }}>
          {entry.annotation_uid} &nbsp;·&nbsp; clip: {entry.clip_uid}
        </div>
        <div style={{ fontWeight: 700, fontSize: '1.05em', marginBottom: 6 }}>
          {entry.query}
        </div>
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
          {gtStart != null && (
            <span style={{ background: '#d1fae5', color: '#065f46', borderRadius: 4, padding: '2px 8px' }}>
              GT: {gtStart.toFixed(2)}s – {gtEnd.toFixed(2)}s
            </span>
          )}
        </div>
      </div>

      {/* Video clip */}
      <div style={{ margin: '16px 0' }}>
        <video ref={videoRef} width={640} controls>
          <source src={`/ego4d_clip/${entry.clip_uid}.mp4`} type="video/mp4" />
          Your browser does not support the video tag.
        </video>
        {hasGt && (
          <div style={{ marginTop: 6 }}>
            <button
              onClick={seekToGt}
              style={{ background: '#28a745', color: '#fff', border: 'none', borderRadius: 4, padding: '4px 10px', cursor: 'pointer' }}
            >
              ▶ GT ({gtStart.toFixed(2)}s – {gtEnd.toFixed(2)}s)
            </button>
          </div>
        )}
      </div>

      {/* D3 timeline */}
      <TextPredVisualization
        currentTime={currentTime}
        spanStart={null}
        spanEnd={null}
        clipDur={clipDur}
        gtStart={hasGt ? gtStart : null}
        gtEnd={hasGt ? gtEnd : null}
        isNlq={true}
      />

      {/* Questioner prompt + response */}
      <div style={{ marginBottom: 20 }}>
        <Collapsible label="Questioner prompt" content={entry.questioner_prompt || ''} />
        {entry.questioner_response && (
          <Collapsible label="Questioner response (raw)" content={entry.questioner_response} />
        )}
        {(entry.visual_description || entry.gt_explanation) && (
          <>
            {entry.visual_description && (
              <Collapsible label="Visual description" content={entry.visual_description} />
            )}
            {entry.gt_explanation && (
              <Collapsible label="GT explanation" content={entry.gt_explanation} />
            )}
          </>
        )}
      </div>

      {/* Q&A chat */}
      <h3 style={{ marginBottom: 12, borderBottom: '1px solid #eee', paddingBottom: 6 }}>
        Clarifying Q&A ({entry.qa_pairs?.length ?? 0} pairs)
      </h3>
      {(entry.qa_pairs || []).map((pair, i) => (
        <QAChat key={i} pair={pair} idx={i} />
      ))}
    </div>
  );
};

export default ClarifyDetail;
