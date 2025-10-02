import React, { useRef, useEffect, useState } from 'react';

const DescriptionVideoClip = ({ annotation, onTimeUpdate, dataset}) => {
  const videoRef = useRef(null);
  const [pauseTime, setPauseTime] = useState(null);
  const videoSrc = `/${dataset}_clip/${annotation.clip_uid}.mp4`
  const preds = [annotation.pred_time];
  const gt_spans = [annotation.gt_time];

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

  console.log(annotation.description)

  const span = annotation.span

  return (
    <div>
      <h3>{annotation.query}</h3>
      <video ref={videoRef} width="600" controls>
        <source src={videoSrc} type="video/mp4" />
        Your browser does not support the video tag.
      </video>
      <div>
      <button style={{ display: 'block', margin: '5px 0' }} onClick={() => seekToTime(span[0], span[1])}>
            Span ({span[0].toFixed(2)}s - {span[1].toFixed(2)}s)
      </button>
      </div>
    </div>
  );
};

export default DescriptionVideoClip;
