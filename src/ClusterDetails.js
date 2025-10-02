import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import ClusterVideoClip from './ClusterVideoClip';
import ClusterVisualization from './ClusterVisualization';

const ClusterDetails = ({ annotations }) => {
  const { id } = useParams();
  const [selectedAnnotation, setSelectedAnnotation] = useState(null);
  const [passIdx, setPassIdx] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [num_passes, setNumPasses] = useState(1);
  const [clusterIdx, setClusterIdx] = useState(null);

  useEffect(() => {
    const ann = annotations[id];
    setNumPasses(ann.narrations.length);
    const annotation = {
      vid: id,
      timestamps: ann.narrations[passIdx].exact_times,
      duration: ann.clip_duration,
      sentences: ann.narrations[passIdx].sentences,
      clusters: ann.narration_clusters[passIdx].map((cluster) => cluster.map((narration_uid) => parseInt(narration_uid.split('_')[3]))),
    };
    console.log(annotation);
    setSelectedAnnotation(annotation);
  }, [id, annotations, passIdx, clusterIdx]);

  const handleTimeUpdate = (time) => {
    setCurrentTime(time);
  };

  if (!selectedAnnotation) return <p>Loading...</p>;

  const updatePassIdx = (newPassIdx) => {
    setPassIdx(newPassIdx);
    setClusterIdx(null);
  };

  return (
    <div className="App">
      <h3>Narration Pass Index</h3>
      <div>
        {Array.from({ length: num_passes }, (_, i) => (
          <button key={i} onClick={() => updatePassIdx(i)}>Narration Pass {i}</button>
        ))}
      </div>
      <h4>Cluster Index</h4>
      <div>
        {selectedAnnotation.clusters.map((_, index) => (
          <button key={index} onClick={() => setClusterIdx(index)}>Cluster {index} ({selectedAnnotation.clusters[index].length})</button>
        ))}
        <button onClick={() => setClusterIdx(null)}>Unselect Cluster</button>
      </div>
      <ClusterVisualization annotation={selectedAnnotation} currentTime={currentTime} clusterIdx={clusterIdx} />
      <ClusterVideoClip annotation={selectedAnnotation} onTimeUpdate={handleTimeUpdate} clusterIdx={clusterIdx} />
      <div>
        <Link to="/ego4d_info">
          <button>Back to list</button>
        </Link>
      </div>
    </div>
  );
};

export default ClusterDetails;
