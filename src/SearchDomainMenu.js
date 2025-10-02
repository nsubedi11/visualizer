import React, { useState, useEffect } from 'react';
import SearchDomainVisualization from './SearchDomainVisualization';
import SearchDomainVideoClip from './SearchDomainVideoClip';
import SearchDomainRefVisualization from './SearchDomainRefVisualization';


const SearchDomainMenu = () => {
  const [path, setPath] = useState("/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/nlq_feedback_train_part0_scored.pkl");
  const [annotations, setAnnotations] = useState(null);
  const [selectedAnnotation, setSelectedAnnotation] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [taskType, setTaskType] = useState(null);
  const handleTimeUpdate = (time) => {
    setCurrentTime(time);
  };

  const handlePathSubmit = async (event) => {
    event.preventDefault();
    try {
      const response = await fetch('/api/get-search-domain-data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ filePath: path }),
      });
      const data = await response.json();
      console.log(data);
      setAnnotations(data.search_domain_data);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const unSelectAnnotation = () => {
    setSelectedAnnotation(null);
  }

  if (selectedAnnotation) {
    return (
      <div className="App">
        <SearchDomainVisualization annotation={selectedAnnotation} currentTime={currentTime}/>
        {selectedAnnotation.ref_preds && (
          <SearchDomainRefVisualization annotation={selectedAnnotation} currentTime={currentTime} duration={selectedAnnotation.clip_span}/>
        )}
        <SearchDomainVideoClip annotation={selectedAnnotation} onTimeUpdate={handleTimeUpdate} />
        <div>
          <button onClick={() => unSelectAnnotation()}>Back to list</button>
          <p>Annotation_uid: {selectedAnnotation.annotation_uid}</p>
        </div>
      </div>
    );
  }

  if (annotations && annotations.length > 0) {
    return (
      <div>
        <div>
          <button onClick={() => setAnnotations([])}>Back to file choice</button>
        </div>
        <h2>Available Annotations:</h2>
        <ul>
          {annotations.map((annotation, index) => (
            <li key={index}>
              <button onClick={() => setSelectedAnnotation(annotation)}>
                {annotation.query} - {annotation.annotation_uid}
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
    </div>
  );
  
};

export default SearchDomainMenu;