import React, { useRef, useEffect, useState } from 'react';
import {get_video_url} from './VideoUtils';

const PredictionVideoClip = ({ annotation, onTimeUpdate, labelSelected, taskType}) => {
  const videoRef = useRef(null);
  const [pauseTime, setPauseTime] = useState(null);
  const videoSrc = get_video_url(taskType, annotation.clip_uid);
  console.log(labelSelected)
  console.log(annotation)
  const preds = labelSelected ? annotation.pred_by_label[labelSelected].preds : annotation.preds;
  const overlaps = labelSelected ? annotation.pred_by_label[labelSelected].overlaps : annotation.overlaps;
  const scores = labelSelected ? annotation.pred_by_label[labelSelected].scores : annotation.scores;
  const gt_spans = labelSelected ? annotation.pred_by_label[labelSelected].gt_spans : annotation.gt_spans;
  const gt_labels = labelSelected ? labelSelected : annotation.labels;
  const pred_labels = labelSelected ? labelSelected : annotation.pred_labels;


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
      <h3>{annotation.query}</h3>
      {annotation.feedback && (
        <h4>{annotation.feedback}</h4>
      )}
      <video ref={videoRef} width="600" controls>
        <source src={videoSrc} type="video/mp4" />
        Your browser does not support the video tag.
      </video>
      <div>
        {gt_spans.map((time, index) => (
          <button key={index} style={{ display: 'block', margin: '5px 0' }} onClick={() => seekToTime(time[0], time[1])}>
            Ground Truth {index + 1} ({time[0].toFixed(2)}s - {time[1].toFixed(2)}s) - Label: {labelSelected ? labelSelected : gt_labels[index]}
          </button>
        ))}
        {preds.map((time, index) => (
          <button key={index} style={{ display: 'block', margin: '5px 0' }} onClick={() => seekToTime(time[0], time[1])}>
            Prediction {index + 1} ({time[0].toFixed(2)}s - {time[1].toFixed(2)}s) - Overlap: {overlaps[index].toFixed(2)} - Score: {scores[index].toFixed(2)} - Label: {labelSelected ? labelSelected : pred_labels[index]}
          </button>
        ))}
        {annotation.pred_exact_time && (
          <button style={{ display: 'block', margin: '5px 0' }} onClick={() => seekToTime(annotation.pred_exact_time[0], annotation.pred_exact_time[1])}>
            Feedback Random Pred ({annotation.pred_exact_time[0].toFixed(2)}s - {annotation.pred_exact_time[1].toFixed(2)}s)
          </button>
        )}
      </div>
    </div>
  );
};

export default PredictionVideoClip;
