import React, { useRef, useEffect, useState } from 'react';
import TextPredVisualization from './TextPredVisualization';

const DESC_METRICS = [
  { key: 'meteor',  label: 'METEOR' },
  { key: 'rouge1',  label: 'ROUGE-1' },
  { key: 'rouge2',  label: 'ROUGE-2' },
  { key: 'rougeL',  label: 'ROUGE-L' },
];

const CAT_METRICS = [
  { key: 'precision', label: 'Precision' },
  { key: 'recall',    label: 'Recall' },
  { key: 'f1',        label: 'F1' },
];

const TextPredDetail = ({ prediction, metricType, onBack }) => {
  const videoRef = useRef(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [pauseTime, setPauseTime] = useState(null);

  const metrics = metricType === 'cat' ? CAT_METRICS : DESC_METRICS;
  const { clip_uid, query, reference, generated,
          span_start: spanStart, span_end: spanEnd, clip_dur: clipDur,
          pred_start: predStart, pred_end: predEnd,
          gt_start: gtStart, gt_end: gtEnd, task_type: taskType } = prediction;

  const isNlq = taskType === 'nlq';
  // For NLQ use parsed pred_start/pred_end and gt_start/gt_end; ignore bugged span_start/gt_start
  const displaySpanStart = isNlq ? predStart : spanStart;
  const displaySpanEnd   = isNlq ? predEnd   : spanEnd;
  const hasGt = isNlq && gtStart != null && gtEnd != null;

  useEffect(() => {
    const video = videoRef.current;
    if (video) video.volume = 0;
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

  const seekToSpan = () => {
    if (videoRef.current && displaySpanStart != null) {
      videoRef.current.currentTime = displaySpanStart;
      setPauseTime(null);
      videoRef.current.play()
        .then(() => setPauseTime(displaySpanEnd))
        .catch(err => console.error('Play failed:', err));
    }
  };

  const seekToGt = () => {
    if (videoRef.current && gtStart != null) {
      videoRef.current.currentTime = gtStart;
      setPauseTime(null);
      videoRef.current.play()
        .then(() => setPauseTime(gtEnd))
        .catch(err => console.error('Play failed:', err));
    }
  };

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: 16, fontFamily: 'sans-serif' }}>
      <button onClick={onBack} style={{ marginBottom: 12 }}>← Back to list</button>

      <h2 style={{ marginBottom: 2 }}>
        Sample #{prediction.sample_idx}
        {taskType && (
          <span style={{
            marginLeft: 10, fontSize: '0.6em', padding: '2px 8px',
            borderRadius: 4, background: isNlq ? '#d4edda' : '#cce5ff',
            color: isNlq ? '#155724' : '#004085', verticalAlign: 'middle',
          }}>
            {taskType.toUpperCase()}
          </span>
        )}
      </h2>
      <p style={{ color: '#666', fontSize: '0.85em', fontFamily: 'monospace', marginTop: 0 }}>
        Clip: {clip_uid}
      </p>

      {/* Query */}
      <div className="tpd-prompt">
        <strong>Query:</strong> {query || prediction.prompt}
      </div>

      {/* Video */}
      <div style={{ margin: '16px 0' }}>
        <video ref={videoRef} width={640} controls>
          <source src={`/ego4d_clip/${clip_uid}.mp4`} type="video/mp4" />
          Your browser does not support the video tag.
        </video>
        <div style={{ marginTop: 6, display: 'flex', gap: 8 }}>
          {displaySpanStart != null && (
            <button onClick={seekToSpan}>
              ▶ {isNlq ? 'Pred' : 'Span'} ({displaySpanStart.toFixed(2)}s – {displaySpanEnd.toFixed(2)}s)
            </button>
          )}
          {hasGt && (
            <button onClick={seekToGt} style={{ background: '#28a745', color: '#fff', border: 'none', borderRadius: 4, padding: '4px 10px', cursor: 'pointer' }}>
              ▶ GT ({gtStart.toFixed(2)}s – {gtEnd.toFixed(2)}s)
            </button>
          )}
        </div>
      </div>

      {/* D3 timeline */}
      <TextPredVisualization
        currentTime={currentTime}
        spanStart={displaySpanStart}
        spanEnd={displaySpanEnd}
        clipDur={clipDur || 0}
        gtStart={hasGt ? gtStart : null}
        gtEnd={hasGt ? gtEnd : null}
        isNlq={isNlq}
      />

      {/* Metric badges */}
      <div className="tpd-metric-badges">
        {metrics.map(({ key, label }) => {
          const val = prediction[key];
          if (val == null) return null;
          return (
            <span
              key={key}
              className="metric-badge"
              style={{ '--score': val }}
            >
              {label}: {val.toFixed(3)}
            </span>
          );
        })}
      </div>

      {/* Side-by-side text */}
      <div className="tpd-comparison">
        <div className="tpd-col tpd-reference">
          <h3>Reference</h3>
          <p>{reference}</p>
        </div>
        <div className="tpd-col tpd-generated">
          <h3>Generated</h3>
          <p>{generated}</p>
        </div>
      </div>
    </div>
  );
};

export default TextPredDetail;
