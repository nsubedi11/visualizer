import React, { useRef, useEffect, useState } from 'react';

const ClusterVideoClip = ({ annotation, onTimeUpdate, dataset, clusterIdx}) => {
  const videoRef = useRef(null);
  const [pauseTime, setPauseTime] = useState(null);

  let cluster = Array.from({ length: annotation.timestamps.length }, (_, i) => i);
  if (clusterIdx !== null) {
    cluster = annotation.clusters[clusterIdx]
  }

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

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
      <video ref={videoRef} width="600" controls style={{ marginRight: '20px' }}>
        <source src={`/${dataset}_video/${annotation.vid}.mp4`} type="video/mp4" />
        Your browser does not support the video tag.
      </video>
      <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Narrations</th>
            </tr>
          </thead>
          <tbody>
            {annotation.timestamps.map((time, index) => (
              <tr key={index} style={{ backgroundColor: cluster.indexOf(index) === -1 ? 'white' : '#f0f8ff' }}>
                <td>{((time[0] + time[1]) / 2).toFixed(2)}s</td>
                <td>
                  <button
                    style={{ display: 'block', margin: '5px 0' }}
                    onClick={() => seekToTime(time[0], time[1])}
                    disabled={cluster.indexOf(index) === -1}
                  >
                    {annotation.sentences[index]} ({time[0].toFixed(2)}s - {time[1].toFixed(2)}s)
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ClusterVideoClip;
