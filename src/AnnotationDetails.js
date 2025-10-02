import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import AnnotationVideoClip from './AnnotationVideoClip';
import AnnotationVisualization from './AnnotationVisualization';

const AnnotationDetails = ({ annotations }) => {
  const { id } = useParams();
  console.log(id);
  const [selectedAnnotation, setSelectedAnnotation] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    const annotation = annotations.find((anno) => anno.annotation_uid === id);
    setSelectedAnnotation(annotation);
  }, [id, annotations]);

  const handleTimeUpdate = (time) => {
    setCurrentTime(time);
  };

  if (!selectedAnnotation) return <p>Loading...</p>;

  return (
    <div className="App">
      <AnnotationVisualization annotation={selectedAnnotation} currentTime={currentTime} />
      <AnnotationVideoClip annotation={selectedAnnotation} onTimeUpdate={handleTimeUpdate} />
      <div>
        <Link to="/ego4d_train">
          <button>Back to list</button>
        </Link>
      </div>
      <p>Annotation UID: {selectedAnnotation.annotation_uid}</p>
      {console.log(selectedAnnotation)}
      <p>Merged Narrations: {JSON.stringify(selectedAnnotation.merged_narr_idxs)}</p>
      <p>Vid Id: {selectedAnnotation.vid}</p>
    </div>
  );
};

export default AnnotationDetails;
