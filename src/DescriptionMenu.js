import React, { useState, useEffect } from 'react';
import DescriptionVisualization from './DescriptionVisualization';
import DescriptionVideoClip from './DescriptionVideoClip';


const DescriptionMenu = ({dataset}) => {
  const [path, setPath] = useState("/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/sois_descriptions");
  const [annotations, setAnnotations] = useState(null);
  const [selectedAnnotation, setSelectedAnnotation] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const handleTimeUpdate = (time) => {
    setCurrentTime(time);
  };

  const handlePathSubmit = async (event) => {
    event.preventDefault();
    try {
      const response = await fetch('/api/get_description_data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ path }),
      });
      const data = await response.json();
      console.log(data);
      setAnnotations(data.description_data);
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
        <DescriptionVisualization currentTime={currentTime} duration={selectedAnnotation.duration} annotation={selectedAnnotation}/>
        <DescriptionVideoClip annotation={selectedAnnotation} onTimeUpdate={handleTimeUpdate} dataset={dataset}/>
        <div>
          <button onClick={() => unSelectAnnotation()}>Back to list</button>
          <p>Annotation_uid: {selectedAnnotation.annotation_uid}</p>
          <textarea readOnly value={selectedAnnotation.response} cols={150} rows={50} />
          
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

export default DescriptionMenu;