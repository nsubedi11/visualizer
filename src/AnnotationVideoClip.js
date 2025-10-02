import React, { useRef, useEffect, useState } from 'react';
import {get_video_url} from './VideoUtils';

const AnnotationVideoClip = ({ annotation, onTimeUpdate }) => {
  const videoRef = useRef(null);
  const [pauseTime, setPauseTime] = useState(null);
  const videoSrc = get_video_url(annotation.task_type, annotation.vid);
  const time_offset = annotation.is_negative ? 0 : annotation.clip_span[0];

  const seekToTime = (time, endTime) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      videoRef.current.play();
      setPauseTime(endTime);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const currentTime = videoRef.current.currentTime;
      onTimeUpdate(currentTime);
      if (pauseTime !== null && currentTime >= pauseTime) {
        videoRef.current.pause();
        setPauseTime(null);  // Reset pauseTime after pausing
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

  const context_action_order = Math.floor((annotation.context_action_spans.length-1)/2);
  return (
    <div>
      <h3>{annotation.query}</h3>
      <video ref={videoRef} width="600" controls>
        <source src={videoSrc} type="video/mp4" />
        Your browser does not support the video tag.
      </video>
      <div>
      {annotation.context_action_spans.slice(context_action_order+1, 2*context_action_order+1).filter((time, index) => time !== undefined).reverse().map((time, index) => (
          <button key={index} style={{ display: 'block', margin: '5px 0' }} onClick={() => seekToTime((time[0] +time_offset), (time[1] +time_offset))}>
            Preceding Action {context_action_order-index} ({(time[0] +time_offset).toFixed(2)}s - {(time[1] +time_offset).toFixed(2)}s)
          </button>
        ))}
        {annotation.timestamps.map((time, index) => (
          <button key={index} style={{ display: 'block', margin: '5px 0' }} onClick={() => seekToTime((time[0] +time_offset), (time[1] +time_offset))}>
            Ground Truth {index + 1} ({(time[0] +time_offset).toFixed(2)}s - {(time[1] +time_offset).toFixed(2)}s)
          </button>
        ))}
        {annotation.context_action_spans.slice(1, context_action_order+1).filter((time, index) => time !== undefined).map((time, index) => (
          <button key={index} style={{ display: 'block', margin: '5px 0' }} onClick={() => seekToTime((time[0] +time_offset), (time[1] +time_offset))}>
            Succeeding Action {index + 1} ({(time[0] +time_offset).toFixed(2)}s - {(time[1] +time_offset).toFixed(2)}s)
          </button>
        ))}
        {annotation.after_timestamp && (
        <button style={{ display: 'block', margin: '5px 0' }} onClick={() => seekToTime((annotation.after_timestamp[0] +time_offset), (annotation.after_timestamp[1] +time_offset))}>
          After ({(annotation.after_timestamp[0] +time_offset).toFixed(2)}s - {(annotation.after_timestamp[1] +time_offset).toFixed(2)}s)
        </button>  
        )}
        {annotation.before_timestamp && (
          <button style={{ display: 'block', margin: '5px 0' }} onClick={() => seekToTime((annotation.before_timestamp[0] +time_offset), (annotation.before_timestamp[1] +time_offset))}>
          Before ({(annotation.before_timestamp[0] +time_offset).toFixed(2)}s - {(annotation.before_timestamp[1] +time_offset).toFixed(2)}s)
        </button>
        )}
      </div>
    </div>
  );
};

export default AnnotationVideoClip;
