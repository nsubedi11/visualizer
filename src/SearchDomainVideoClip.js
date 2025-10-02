import React, { useRef, useEffect, useState } from 'react';
import {get_video_url} from './VideoUtils';

const SearchDomainVideoClip = ({ annotation, onTimeUpdate, taskType}) => {
  const videoRef = useRef(null);
  const [pauseTime, setPauseTime] = useState(null);
  const videoSrc = get_video_url("nlq", annotation.vid);
  const gt_spans = annotation.gt_spans;
  console.log(annotation)


  const seekToTime = (time, endTime) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      
      // Play video and handle promise
      setPauseTime(null);
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            // Playback started successfully, now we can set pause time
            setPauseTime(endTime);
          })
          .catch(error => {
            // Playback failed or was prevented (e.g., autoplay policy)
            console.error("Video playback failed:", error);
            // Optionally, you can provide fallback behavior here
          });
      }
    }
  };
  

  const handleTimeUpdate = () => {
  if (videoRef.current) {
    const currentTime = videoRef.current.currentTime;
    onTimeUpdate(currentTime);

    if (pauseTime !== null && currentTime >= pauseTime) {
      // Attempt to pause the video and handle as a promise
      const pausePromise = videoRef.current.pause();
      if (pausePromise !== undefined) {
        pausePromise
          .then(() => {
            // Pause was successful, reset pauseTime
            setPauseTime(null);
          })
          .catch(error => {
            console.error("Video pause failed:", error);
            // Optionally, provide fallback behavior here
          });
      } else {
        // In case pause() doesn't return a promise (older browsers)
        setPauseTime(null);
      }
    }
  }
};


  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.addEventListener('timeupdate', handleTimeUpdate);
      return () => {
        video.removeEventListener('timeupdate', handleTimeUpdate);
      };
    }
  }, [pauseTime]);

  return (
    <div>
      <h3>Query: {annotation.query}</h3>
      <h4>Feedback: {annotation.feedback}</h4>
      <h4>Contains: {annotation.contains_clause}</h4>
      <h4>Does Not Contain: {annotation.not_contains_clause}</h4>
      <h4>Temporal: {annotation.temporal_clause}</h4>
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
        {annotation.pred_time && (
          <button style={{ display: 'block', margin: '5px 0' }} onClick={() => seekToTime(annotation.pred_time[0], annotation.pred_time[1])}>
            Feedback Random Pred ({annotation.pred_time[0].toFixed(2)}s - {annotation.pred_time[1].toFixed(2)}s)
          </button>
        )}
        {annotation.ref_preds && annotation.ref_preds.map((time, index) => (
          <button key={index} style={{ display: 'block', margin: '5px 0' }} onClick={() => seekToTime(time[0], time[1])}>
            Reference Pred {index + 1} ({time[0].toFixed(2)}s - {time[1].toFixed(2)}s)
          </button>
        ))}
      </div>
    </div>
  );
};

export default SearchDomainVideoClip;
