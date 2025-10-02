import React from 'react';
import { Link } from 'react-router-dom';

const ClusterVisualizer = ({ annotations, dataset }) => {
  return (
    <div className="App">
      <h1>Video Annotation Visualizer - {dataset}</h1>
      <ul>
        {Object.keys(annotations).map((key, index) => (
            <li key={index}>
                <Link to={`/ego4d_info/${key}`}>
                {key}
                </Link>
            </li>
        ))}
      </ul>
    </div>
  );
};

export default ClusterVisualizer;
