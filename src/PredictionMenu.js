import React, { useState, useEffect } from 'react';
import PredictionVisualization from './PredictionVisualization';
import PredictionSaliencyVisualization from './PredictionSaliencyVisualization'
import PredictionSaliencyViz from './PredictionSaliencyViz';
import PredictionRefVisualization from './PredictionRefVisualization';
import PredictionVideoClip from './PredictionVideoClip';


const PredictionMenu = () => {
  const [path, setPath] = useState("/scratch/general/vast/u1472648/7552381/results/pred_mnaq_finetune/89748");
  const [availableFiles, setAvailableFiles] = useState([]);
  const [annotations, setAnnotations] = useState(null);
  const [selectedAnnotation, setSelectedAnnotation] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [currLabel, setCurrLabel] = useState(null);
  const [taskType, setTaskType] = useState(null);
  const handleTimeUpdate = (time) => {
    setCurrentTime(time);
  };

  const handlePathSubmit = async (event) => {
    event.preventDefault();
    try {
      const response = await fetch('/api/check-files', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ path }),
      });
      const data = await response.json();
      console.log(data);
      setAvailableFiles(data.availableFiles);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleFileClick = async (event, fileName) => {
    // /api/get-file-data
    // GET
    event.preventDefault();
    try {
      const full_path = path + '/' + fileName;
      const response = await fetch('/api/get-pred-data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ filePath: full_path }),
      });
      const data = await response.json();
      console.log(data);
      setAnnotations(data.prediction_data);
      setTaskType(data.task_type);
    } catch (error) {
      console.error('Error:', error);
    }
  }

  const getUniqueLabels = (annotation) => {
    const unique_labels = new Set();
    annotation.labels.forEach((label) => {
      unique_labels.add(label);
    });
    return Array.from(unique_labels);
  }


  const unSelectAnnotation = () => {
    setSelectedAnnotation(null);
    setCurrLabel(null);
  }

  if (selectedAnnotation) {
    return (
      <div className="App">
        <div>
          {currLabel ? <h2>Label: {currLabel}</h2> : null}
          {getUniqueLabels(selectedAnnotation).length > 1 ? (
            <div>
              <h2>Select Label:</h2>
                  <div>
                    {getUniqueLabels(selectedAnnotation).map((label, index) => (
                        <button key={index} onClick={() => setCurrLabel(label)}>{label}</button>
                    ))}
                  </div>
              <button onClick={() => setCurrLabel(null)}>All Labels</button>
            </div>
          ) : null}
        </div>
        <PredictionVisualization currentTime={currentTime} duration={selectedAnnotation.duration} annotation={selectedAnnotation} labelSelected={currLabel} />
        {selectedAnnotation.saliency_labels ? <PredictionSaliencyViz annotation={selectedAnnotation} currentTime={currentTime} /> : null}
        {selectedAnnotation.search_domain_correlation ? <p>Search Domain Correlation: {selectedAnnotation.search_domain_correlation.toFixed(2)}</p> : null}
        {selectedAnnotation.ref_preds ? <PredictionRefVisualization currentTime={currentTime} duration={selectedAnnotation.duration} annotation={selectedAnnotation} /> : null}
        <PredictionVideoClip annotation={selectedAnnotation} onTimeUpdate={handleTimeUpdate} labelSelected={currLabel} taskType={taskType} />
        <div>
          <button onClick={() => unSelectAnnotation()}>Back to list</button>
          <p>Max Overlap: {selectedAnnotation.max_overlap.toFixed(2)}</p>
          <p>Annotation_uid: {selectedAnnotation.annotation_uid}</p>
        </div>
      </div>
    );
  }

  if (annotations && annotations.length > 0) {
    return (
      <div>
        <div>
          <button onClick={() => setAnnotations([])}>Back to file list</button>
        </div>
        <h2>Available Annotations:</h2>
        <ul>
          {annotations.map((annotation, index) => (
            <li key={index}>
              <button onClick={() => setSelectedAnnotation(annotation)}>
                {annotation.query} - {annotation.annotation_uid} - {annotation.max_overlap.toFixed(2)}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div>
      <form onSubmit={handlePathSubmit}>
        <label>
          Path:
          <input
            type="text"
            value={path}
            onChange={(e) => setPath(e.target.value)}
          />
        </label>
        <button type="submit">Submit</button>
      </form>
  
      {availableFiles.length > 0 ? (
        <div>
          <h2>Available Files:</h2>
          <ul>
            {availableFiles.map((fileName) => (
              <li key={fileName}>
                <a href="#" onClick={(e) => handleFileClick(e, fileName)}>{fileName}</a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
  
};

export default PredictionMenu;