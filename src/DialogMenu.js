import React, { useState, useEffect } from 'react';
import DialogVisualization from './DialogVisualization';
import DialogVideoClip from './DialogVideoClip';


const DialogMenu = () => {
  const [path, setPath] = useState("/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Clarify/multi_agent_outputs");
  const [annotations, setAnnotations] = useState(null);
  const [selectedAnnotation, setSelectedAnnotation] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const handleTimeUpdate = (time) => {
    setCurrentTime(time);
  };

  const handlePathSubmit = async (event) => {
    event.preventDefault();
    try {
      const response = await fetch('/api/get-dialog', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ dialogPath: path }),
      });
      const data = await response.json();
      console.log(data);
      setAnnotations(data.dialogs);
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
        <DialogVisualization currentTime={currentTime} duration={selectedAnnotation.duration} annotation={selectedAnnotation}/>
        <DialogVideoClip annotation={selectedAnnotation} onTimeUpdate={handleTimeUpdate}/>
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

export default DialogMenu;