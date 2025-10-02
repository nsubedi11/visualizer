import React, { useState, useEffect } from 'react';
import PredictionVideoClip from './PredictionVideoClip';
import PredictionVisualization from './PredictionVisualization';
import './App.css';

const PredictionVisualizer = ({ annotations, dataset }) => {
  const [selectedAnnotation, setSelectedAnnotation] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);

  const handleTimeUpdate = (time) => {
    setCurrentTime(time);
  };

  const sortedAnnotations = annotations.slice().sort((a, b) => {
    return averageOverlap(a.overlaps) - averageOverlap(b.overlaps);
  });

  if (selectedAnnotation) {

    return (
      <div className="App">
        <PredictionVisualization annotation={selectedAnnotation} currentTime={currentTime} />
        <PredictionVideoClip annotation={selectedAnnotation} onTimeUpdate={handleTimeUpdate} dataset={dataset} />
        <div>
          <button onClick={() => setSelectedAnnotation(null)}>Back to list</button>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <h1>Video Annotation Visualizer - {dataset}</h1>
      <ul>
        {sortedAnnotations.map((annotation, index) => (
          <li key={index}>
            <button onClick={() => setSelectedAnnotation(annotation)}>
              {annotation.query} - {annotation.clip_uid}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default PredictionVisualizer;
