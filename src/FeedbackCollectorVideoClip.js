import React, { useRef, useEffect, useState } from 'react';
import FeedbackCollectorVisualization from './FeedbackCollectorVisualization';
import { get_video_url } from './VideoUtils';

const FeedbackCollectorVideoClip = ({ annotation, showViz }) => {
  const [currentTime, setCurrentTime] = useState([
    annotation.gt_spans[0][0],
    annotation.pred_exact_time[0]
  ]);

  const gtVideoRef = useRef(null);
  const predVideoRef = useRef(null);
  const showVisualization = showViz !== false;

  const videoSrc = get_video_url('nlq', annotation.clip_uid);
  const gt_spans = annotation.gt_spans;

  const sec_to_min_sec = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const onTimeUpdate = (times) => {
    if (!times || !Array.isArray(times) || times.length < 2) {
      setCurrentTime([0, 0]);
      return;
    }
    setCurrentTime([...times]);
  };

  // Seek videos to the start of their spans when loaded
  useEffect(() => {
    if (gtVideoRef.current && gt_spans.length > 0) {
      gtVideoRef.current.currentTime = gt_spans[0][0];
    }
    if (predVideoRef.current && annotation.pred_exact_time) {
      predVideoRef.current.currentTime = annotation.pred_exact_time[0];
    }
  }, [gt_spans, annotation.pred_exact_time]);

  // helper for intentional seeks (used in playSpan)
  const programmaticSeek = (video, time) => {
    if (!video) return;
    video.currentTime = time;
  };

  const playSpan = (videoRef, start, end) => {
    const video = videoRef.current;
    if (!video) return;

    programmaticSeek(video, start);
    const playPromise = video.play();

    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          const stopInterval = setInterval(() => {
            const gt = gtVideoRef.current;
            const pred = predVideoRef.current;
            const active = videoRef.current;

            if (!active) {
              clearInterval(stopInterval);
              return;
            }

            const gtTime = gt?.currentTime ?? 0;
            const predTime = pred?.currentTime ?? 0;
            onTimeUpdate([gtTime, predTime]);

            if (active.currentTime >= end) {
              active.pause();
              clearInterval(stopInterval);
            }
          }, 100);
        })
        .catch((err) => console.error("Playback error:", err));
    }
  };

  const playTogether = () => {
    if (!annotation.pred_exact_time || gt_spans.length === 0) return;

    const [gt_start, gt_end] = gt_spans[0];
    const [pred_start, pred_end] = annotation.pred_exact_time;

    playSpan(gtVideoRef, gt_start, gt_end);
    playSpan(predVideoRef, pred_start, pred_end);
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', width: '80%', maxWidth: '1200px' }}>
        {/* Top section */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'flex-start',
            gap: '40px',
            marginBottom: '30px',
          }}
        >
          <div style={{ flex: 1, textAlign: 'left' }}>
            <div style={{ borderRadius: '10px', padding: '10px', marginBottom: '10px' }}>
              <h4>Full Video</h4>
              <video width="50%" controls>
                <source src={videoSrc} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            </div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', marginTop: '10px' }}>
              Your Question: {annotation.query}
            </div>
          </div>
        </div>

        <hr style={{ border: '1px solid #ccc', margin: '30px 0' }} />

        {showVisualization && (
          <FeedbackCollectorVisualization
            currentTime={currentTime}
            duration={annotation.duration}
            annotation={annotation}
          />
        )}

        {/* Bottom section: Correct vs Predicted Clips */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '40px',
            alignItems: 'flex-start',
            marginBottom: '30px',
          }}
        >
          {/* Predicted Clip */}
          {annotation.pred_exact_time && (
            <div
              style={{
                border: '3px solid #2196F3',
                borderRadius: '10px',
                padding: '10px',
                flex: 1,
              }}
            >
              <h4>Predicted Clip</h4>
              <h5> (This is what the model thinks you are looking for)</h5>
              <video
                ref={predVideoRef}
                width="100%"
                muted
                style={{ background: 'black', borderRadius: '6px' }}
              >
                <source src={videoSrc} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
              <div style={{ marginTop: '8px', textAlign: 'center' }}>
                <button
                  style={{ margin: '4px', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}
                  onClick={() =>
                    playSpan(predVideoRef, annotation.pred_exact_time[0], annotation.pred_exact_time[1])
                  }
                >
                  Play Predicted Clip ({sec_to_min_sec(annotation.pred_exact_time[0])} -{' '}
                  {sec_to_min_sec(annotation.pred_exact_time[1])})
                </button>
                <button
                  style={{ margin: '4px', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}
                  onClick={() => {
                    const video = predVideoRef.current;
                    if (video.requestFullscreen) video.requestFullscreen();
                    else if (video.webkitRequestFullscreen) video.webkitRequestFullscreen();
                    else if (video.msRequestFullscreen) video.msRequestFullscreen();
                  }}
                >
                  Fullscreen
                </button>
              </div>
            </div>
          )}

          {/* Correct Clip */}
          <div
            style={{
              border: '3px solid #4CAF50',
              borderRadius: '10px',
              padding: '10px',
              flex: 1,
            }}
          >
            <h4>Correct Clip</h4>
            <h5>(For reference only. You don't remember this exactly)</h5>
            <video
              ref={gtVideoRef}
              width="100%"
              muted
              style={{ background: 'black', borderRadius: '6px' }}
            >
              <source src={videoSrc} type="video/mp4" />
              Your browser does not support the video tag.
            </video>
            <div style={{ marginTop: '8px', textAlign: 'center' }}>
              {gt_spans.map((span, index) => (
                <button
                  key={index}
                  style={{ margin: '4px', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}
                  onClick={() => playSpan(gtVideoRef, span[0], span[1])}
                >
                  Play Correct Clip ({sec_to_min_sec(span[0])} - {sec_to_min_sec(span[1])})
                </button>
              ))}
              <button
                style={{ margin: '4px', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}
                onClick={() => {
                  const video = gtVideoRef.current;
                  if (video.requestFullscreen) video.requestFullscreen();
                  else if (video.webkitRequestFullscreen) video.webkitRequestFullscreen();
                  else if (video.msRequestFullscreen) video.msRequestFullscreen();
                }}
              >
                Fullscreen
              </button>
            </div>
          </div>
        </div>

        <hr style={{ border: '1px solid #ccc', margin: '20px 0' }} />

        <button
          style={{
            display: 'block',
            margin: '20px auto',
            padding: '10px 18px',
            borderRadius: '8px',
            backgroundColor: '#4CAF50',
            color: 'white',
            fontWeight: 'bold',
            cursor: 'pointer',
            fontSize: '16px',
          }}
          onClick={playTogether}
        >
          ▶️ Play Both Together
        </button>
      </div>
    </div>
  );
};

export default FeedbackCollectorVideoClip;
