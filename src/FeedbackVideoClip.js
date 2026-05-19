import React, { useRef, useEffect, useState } from 'react';
import { get_video_url } from './VideoUtils';


const FeedbackVideoClip = ({ annotation, onTimeUpdate, dataset}) => {
  const videoRef = useRef(null);
  const [pauseTime, setPauseTime] = useState(null);
  const videoSrc = get_video_url(annotation.task_type || "nlq", annotation.clip_uid);
  const preds = [annotation.wrong_span];
  const gt_spans = [annotation.gt_span];

  console.log(preds)
  console.log(gt_spans)

  console.log(annotation)

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.volume = 0; // Start silent, but not muted
    }
  }, []);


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

  console.log(annotation.feedback)

  return (
    <div>
      <h3>{annotation.query}</h3>
      <textarea readOnly rows={10} cols={150} value={annotation.response} />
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
        {preds.map((time, index) => (
          <button key={index} style={{ display: 'block', margin: '5px 0' }} onClick={() => seekToTime(time[0], time[1])}>
            Prediction {index + 1} ({time[0].toFixed(2)}s - {time[1].toFixed(2)}s)
          </button>
        ))}
      </div>
    </div>
  );
};

export default FeedbackVideoClip;
