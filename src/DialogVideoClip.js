import React, { useRef, useEffect, useState } from 'react';
import { get_video_url } from './VideoUtils';

const DialogVideoClip = ({ annotation, onTimeUpdate, dataset }) => {
  const videoRef = useRef(null);
  const [pauseTime, setPauseTime] = useState(null);
  const videoSrc = get_video_url("nlq", annotation.clip_uid);
  const gt_spans = [annotation.gt_span];

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.volume = 0;
    }
  }, []);

  const seekToTime = (time, endTime) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setPauseTime(null);
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => setPauseTime(endTime))
          .catch(error => console.error("Video playback failed:", error));
      }
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const currentTime = videoRef.current.currentTime;
      onTimeUpdate(currentTime);

      if (pauseTime !== null && currentTime >= pauseTime) {
        const pausePromise = videoRef.current.pause();
        if (pausePromise !== undefined) {
          pausePromise
            .then(() => setPauseTime(null))
            .catch(error => console.error("Video pause failed:", error));
        } else {
          setPauseTime(null);
        }
      }
    }
  };

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.addEventListener('timeupdate', handleTimeUpdate);
      return () => video.removeEventListener('timeupdate', handleTimeUpdate);
    }
  }, [pauseTime]);

  return (
    <div>
      <h3>{annotation.query}</h3>

      {/* Dialogue Rounds */}
      <div style={{ marginBottom: '16px' }}>
        {annotation.dialogue && annotation.dialogue.map((round) => (
          <div key={round.round} style={{ marginBottom: '12px', border: '1px solid #ccc', padding: '10px', borderRadius: '6px' }}>
            <p style={{ margin: '0 0 6px 0' }}>
              <strong>Round {round.round} — Q:</strong> {round.question}
            </p>
            <p style={{ margin: 0 }}>
              <strong>A:</strong> {round.answer}
            </p>
          </div>
        ))}
      </div>

      <video ref={videoRef} width="600" controls>
        <source src={videoSrc} type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      <div>
        {gt_spans.map((time, index) => (
          <button key={index} style={{ display: 'block', margin: '5px 0' }} onClick={() => seekToTime(time[0], time[1])}>
            Ground Truth {index + 1} ({time[0].toFixed(2)}s - {time[1].toFixed(2)}s)
          </button>
        ))}
      </div>
    </div>
  );
};

export default DialogVideoClip;