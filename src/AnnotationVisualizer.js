import React from 'react';
import { Link } from 'react-router-dom';

const AnnotationVisualizer = ({ annotations }) => {
  return (
    <div className="App">
      <h1>Video Annotation Visualizer</h1>
      <ul>
        {annotations.map((annotation, index) => (
          <li key={index}>
            <Link to={`/ego4d_train/${annotation.annotation_uid}`}>
              {annotation.query} - {annotation.vid}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default AnnotationVisualizer;
