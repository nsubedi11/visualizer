import React, { useState, useEffect } from 'react';
import FeedbackCollectorVideoClip from './FeedbackCollectorVideoClip';
import { useNavigate } from 'react-router-dom';
import { useSearchParams } from 'react-router-dom';

const FeedbackCollector = () => {
    const [annotations, setAnnotations] = useState(null);
    const [currentAnnotationIndex, setCurrentAnnotationIndex] = useState(0);
    const [currentAnnotation, setSelectedAnnotation] = useState(null);
    const [currentFeedback, setCurrentFeedback] = useState("");
    const [searchParams] = useSearchParams();
    const userid = searchParams.get('userid');
    const navigate = useNavigate();

    console.log("UserID:", userid);


    useEffect(() => {
        fetch('/api/get-feedback-annotations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: userid }),
        })
            .then(res => res.json())
            .then(data => {
                setAnnotations(data.feedback_annotations);
                const firstUncompletedIndex = data.feedback_annotations.findIndex(ann => !ann.human_feedback);
                const index = firstUncompletedIndex !== -1 ? firstUncompletedIndex : 0;
                setCurrentAnnotationIndex(index);
                setSelectedAnnotation(data.feedback_annotations[index]);
                setCurrentFeedback(data.feedback_annotations[index].human_feedback || "");
            })
            .catch(err => console.error(err));
    }, [userid]);

    const handleSubmitFeedback = (goNext = true) => {
        if (!currentAnnotation || !userid) return;

        currentAnnotation.human_feedback = currentFeedback;

        fetch('/api/submit-feedback', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userId: userid,
                currentAnnotationId: currentAnnotation.feedback_anno_id,
                humanFeedback: currentFeedback
            }),
        })
            .then(res => res.json())
            .then(() => {
                setCurrentFeedback("");
                if (goNext) {
                    const nextIndex = currentAnnotationIndex + 1;
                    if (nextIndex < annotations.length) {
                        setCurrentAnnotationIndex(nextIndex);
                        setSelectedAnnotation(annotations[nextIndex]);
                        setCurrentFeedback(annotations[nextIndex].human_feedback || "");
                        
                    } else {
                        alert("All feedback submitted! Thank you.");
                    }
                }
            })
            .catch(err => console.error(err));
    };

    const handleBack = () => {
        if (currentAnnotationIndex > 0) {
            const prevIndex = currentAnnotationIndex - 1;
            setCurrentAnnotationIndex(prevIndex);
            setSelectedAnnotation(annotations[prevIndex]);
            setCurrentFeedback(annotations[prevIndex].human_feedback || "");
        }
    };

    if (!annotations || annotations.length === 0) return <div>Loading annotations...</div>;
    if (!userid) return <div>Error. No User ID found</div>;

    return (
        <div className="App">
            <FeedbackCollectorVideoClip
                key={currentAnnotation.clip_uid}
                annotation={currentAnnotation}
            />

            <h4 style={{ textAlign: 'center' }}>
                Provide your feedback and click next to submit.
            </h4>

            <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '10px'
            }}>
               
                <textarea
                    value={currentFeedback}
                    onChange={(e) => setCurrentFeedback(e.target.value)}
                    rows={4}
                    cols={100}
                    style={{ resize: 'none' }}
                />

                <div style={{ display: 'flex', gap: '10px', marginTop: '5px' }}>
                    <button
                        onClick={handleBack}
                        disabled={currentAnnotationIndex === 0}
                    >
                        ⬅️ Back
                    </button>
                    <button
                        onClick={() => handleSubmitFeedback(true)}
                        disabled={!currentFeedback.trim()}
                    >
                        ➡️ Next (Auto Submit)
                    </button>
                </div>

                <div style={{ marginTop: '10px', fontWeight: 'bold' }}>
                    {currentAnnotationIndex + 1} of {annotations.length}
                </div>
                 <button onClick={() => navigate(`/feedback_tutorial?${searchParams.toString()}`)}>
                    Show Tutorial
                </button>

            </div>
        </div>
    );
};

export default FeedbackCollector;
