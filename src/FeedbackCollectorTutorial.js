import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import FeedbackCollectorVisualization from './FeedbackCollectorVisualization';
import FeedbackCollectorVideoClip from './FeedbackCollectorVideoClip';
import { useSearchParams } from 'react-router-dom';


const FeedbackCollectorTutorial = () => {
    const [annotations, setAnnotations] = useState(null);
    // currentStep: 0 for Welcome, 1 for Component Walkthrough, 2 to N for Examples, N+1 for Final Guide
    const [currentStep, setCurrentStep] = useState(0); 
    const [currentAnnotation, setCurrentAnnotation] = useState(null);
    const [searchParams] = useSearchParams();
    const userid = searchParams.get('userid');
    console.log("UserID:", userid);

    const navigate = useNavigate();

    useEffect(() => {
        // Fetch the annotations that contain the examples for the tutorial
        fetch('/api/get-feedback-tutorial') 
            .then(res => res.json())
            .then(data => {
                setAnnotations(data.feedback_annotations.slice(0,10));
                // Set the first annotation for the Component Walkthrough (Step 1)
                if (data.feedback_annotations && data.feedback_annotations.length > 0) {
                    setCurrentAnnotation(data.feedback_annotations[0]);
                }
            })
            .catch(err => console.error(err));
    }, []);

    const numExamples = annotations ? annotations.length : 0;
    
    // States for rendering the correct content based on the step index
    const isShowingWelcome = currentStep === 0;
    const isShowingWalkthrough = currentStep === 1;
    const isShowingExample = currentStep > 1 && currentStep < numExamples + 1;
    const isShowingFinalGuide = currentStep === numExamples + 1;
    
    // Update the annotation for Component Walkthrough (Step 1) and subsequent examples
    useEffect(() => {
        if (currentStep >= 1 && currentStep <= numExamples && annotations && annotations.length > 0) {
            // Step 1 uses annotations[0], Step 2 uses annotations[1], etc.
            const annotationIndex = currentStep - 1; 
            setCurrentAnnotation(annotations[annotationIndex]);
        }
    }, [currentStep, annotations, numExamples]);

    const handleNext = () => {
        const nextStepIndex = currentStep + 1;
         // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
        if (nextStepIndex <= numExamples) {
            // Move to Component Walkthrough or next example step
            setCurrentStep(nextStepIndex);
        } else if (nextStepIndex === numExamples + 1) {
            // Move to the final guide review step
            setCurrentStep(nextStepIndex);
        } else {
            // Tutorial finished, route to main collector
            navigate(`/feedback_collector?${searchParams.toString()}`);
        }
    };
    
    const handlePrevious = () => {
        const previousStepIndex = currentStep - 1;
        
        if (previousStepIndex >= 0) {
            setCurrentStep(previousStepIndex);
        }
    };

    if (!annotations || annotations.length === 0) {
        return <div>Loading tutorial examples...</div>;
    }

    if (!userid) {
        return <div>Error. No User ID found</div>;
    }
    
    const stepCount = currentStep + 1;
    const totalSteps = numExamples + 3; // +2 for Welcome, +1 for Final Guide

    const first_example_feedback = (<div style={{ fontFamily: 'sans-serif', lineHeight: 1.6 }}>
                            <h2>Sample Feedbacks</h2>

                            <section>
                        <h3 style={{ color: 'green' }}>Good Feedbacks</h3>
                        <ul>
                        <li>
                        <strong>The socket set is an orange rubber sleeve holding many sockets.</strong><br />
                        <em>Reason:</em> Provides additional information about the socket set but not the location since you are asking where it is. You can find this information if you look few seconds after the correct clip.
                        </li>
                        <li>
                        <strong>This clip does not show me retrieving anything. I remember holding the socket set.</strong><br />
                        <em>Reason:</em> The correct clip shows the user taking socket set from the drawer but not the predicted clip, so this guides the model to find moments when you retrieved the socket set without explicitly saying from where.
                        </li>
                        <li>
                        <strong>Can you look after this? I remember using it around then.</strong><br />
                        <em>Reason:</em> Sometimes you can give information like "look before" or "look after" but only if you cannot come up with a better feedback.
                        </li>
                        <li>
                        <strong>The socket set is an orange rubber sleeve holding many sockets. Also, this clip does not show me retrieving anything.</strong><br />
                        You can also mix the type of information you provide.
                        </li>
                        </ul>
                        </section>


                        <section style={{ marginTop: '1.5em' }}>
                        <h3 style={{ color: 'red' }}>Bad Feedbacks</h3>
                        <ul>
                        <li>
                        <strong>I remember looking for the socket set.</strong><br />
                        <em>Reason:</em> Too vague, adds no new information compared to the question.
                        </li>
                        <li>
                        <strong>I remember looking for the socket set in a drawer.</strong><br />
                        <em>Reason:</em> This is directly answering the location of the socket set.
                        </li>
                        <li>
                        <strong>I think it was in a red drawer.</strong><br />
                        <em>Reason:</em> Again, it is directly answering the location of the socket set.
                        </li>
                        <li>
                        <strong>Check 10 seconds after this.</strong><br />
                        <em>Reason:</em> This is using too specific timestamps which user is unlikely to remember.
                        </li>
                        </ul>
                        </section>
                        
                        </div>);
        
        const second_example_feedback = (
<div style={{ fontFamily: 'sans-serif', lineHeight: 1.6 }}>
<h2>Sample Feedbacks</h2>


<section>
<h3 style={{ color: 'green' }}>Good Feedbacks</h3>
<ul>
<li>
<strong>I meant to look for it when I was sweeping. It must be before I cleaned the sink.</strong><br />
<em>Reason:</em> Predicted clip shows throwing away waste from sink strainer which user could remember happened after what they want to recall. You can also get this information if you look a little bit before the predicted clip where the user is cleaning the sink.
</li>
<li>
<strong>I was trying to look for something I threw while cleaning with the broom.</strong><br />
<em>Reason:</em> The correct clip shows the user holding a broom while throwing/putting in the bin.
</li>
<li>
<strong>I am looking for a time when I threw something with a dust pan.</strong><br />
<em>Reason:</em> You know what you did while throwing/putting in the bin, you just don't remember what.
</li>
</ul>
</section>


<section style={{ marginTop: '1.5em' }}>
<h3 style={{ color: 'red' }}>Bad Feedbacks</h3>
<ul>
<li>
<strong>Check 2 minutes before this.</strong><br />
<em>Reason:</em> Too specific timestamps.
</li>
<li>
<strong>I remember throwing some dust from the dustpan into the trash bin while sweeping.</strong><br />
<em>Reason:</em> Directly answers what was thrown.
</li>
</ul>
</section>
</div>
);

    return (
        <div className="tutorial-container" style={{ padding: '20px', maxWidth: '1300px', margin: '0 auto' }}>
            <h1>📚 Feedback Collector Tutorial</h1>
            <p style={{ textAlign: 'center', fontWeight: 'bold' }}>
                Step {stepCount} of {totalSteps-1}
            </p>
            <hr/>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                <button 
                    onClick={handlePrevious} 
                    disabled={currentStep === 0}
                    style={{ padding: '10px 20px', fontSize: '16px', backgroundColor: '#95a5a6', color: 'white', border: 'none', borderRadius: '5px' }}
                >
                    &larr; Previous Step
                </button>
                {!isShowingFinalGuide && (
                <button 
                    onClick={handleNext}
                    // Disable next button if we are on the final step before routing
                    disabled={isShowingFinalGuide}
                    style={{ padding: '10px 20px', fontSize: '16px', backgroundColor: '#2ecc71', color: 'white', border: 'none', borderRadius: '5px' }}
                >
                     {'Next Step \u2192'}
                </button>
                )}
            </div>


            {/* ------------------------------------- STEP 0: WELCOME & TASK OVERVIEW (NEW) ------------------------------------- */}
{isShowingWelcome && (
    <div
        style={{
            marginBottom: '30px',
            border: '2px solid #3498db',
            padding: '25px',
            borderRadius: '12px',
            backgroundColor: '#f4f6f7',
            lineHeight: '1.6',
        }}
    >
        <h2>Step 1: Welcome & Task Tutorial</h2>
        
        <p>
            Welcome! In this task, you will be assuming the role of a user who recorded their day with a first-person perspective camera and is trying to recall some specific moment from their past by asking an AI model a question. First, you will go over the tutorial and see some examples to help you understand the task then you will start the actual task.
        </p>

        <div style={{
        display: 'flex',
        justifyContent: 'center',
        marginTop: '20px'
    }}>
        <img 
            src="nlq_fig.png" 
            alt="Overview of the task process, " 
            style={{
                maxWidth: '50%',
                borderRadius: '10px',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)'
            }} 
        />
        <div>
        <p style={{
            marginTop: '10px',
            fontSize: '17px',
            color: '#555',
            textAlign: 'center',
            maxWidth: '85%'
        }}>
            This picture [<a href="https://openaccess.thecvf.com/content/CVPR2023/html/Ramakrishnan_NaQ_Leveraging_Narrations_As_Queries_To_Supervise_Episodic_Memory_CVPR_2023_paper.html">Ramakrishnan et al.</a>] shows the inital setup for the task. The user records their day with a first person perspective camera, 
            and later asks a question about something that happened to recall a memory. An AI model tries to find the video clip that answers the question for the user. However, sometimes the query can be ambiguous or the model might make a mistake and retrieve a clip that is not what the user is searching for.
            Your job is to assume the role of the user who got the incorrect video clip and give hints to help the model find the clip that the user is looking for.
        </p>
        </div>
    </div>


        <section
            style={{
                backgroundColor: '#ffffff',
                border: '1px solid #3498db',
                borderRadius: '8px',
                padding: '15px',
                marginTop: '15px',
            }}
        >
            <h3>What You Will See</h3>
            <ol
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '20px', // vertical spacing between items
                }}
                >
                <li>
                    <strong>Overall Video/User's Past:</strong> User wears a camera that records their daily activities from a first-person perspective. You do not need to watch the entire video.
                </li>
                <li>
                    <strong>Question:</strong> Later, the user asks a question such as "Where did I put my phone?" to recall their past experience.
                </li>
                <li>
                    <strong>Predicted Clip:</strong> A model attempts to find and highlight a clip in the video that answers the user's question. Sometimes, it might find a clip that answer the question but not exactly what the user is looking for, or it might just make a mistake.
                </li>
                <li>
                    <strong>Correct Clip:</strong> The true clip the user intends to recall. The user does not remember this exactly which is why they are asking the question in the first place. But, they remember some other information. For example, for the question, "what did I put in the trash bin?", the user should know which trash bin they are referring to and where it is and what it looks like. You should use the correct clip to get information such as this.
                </li>
                </ol>
        </section>
        <section
            style={{
                backgroundColor: '#fcf8e3',
                border: '1px solid #f1c40f',
                borderRadius: '8px',
                padding: '15px',
                marginTop: '15px',
            }}
        >
            <h3 style={{ color: '#e67e22' }}>What You Need to Do</h3>
            <ol style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '20px', // vertical spacing between items
                }}>
                <li>Assume the role of the user who asked the question. Think of the video as your past, and the question as something you are trying to recall. </li>
                <li>Since, the predicted clip from the model is not what you are looking for, your job is to help the model find the correct clip by giving feedback.</li>
                <li>Assume you remember details that do not answer the question directly. For the question, "Where is my guitar?", you can add details like "It is an electric guitar."</li>
                <li>Your feedback should be in first-person perspective, as if you are the user asking the question.</li>
                <li>Your feedback should not reveal exact timestamps or answer the question directly. For "Where is my guitar?", you should not say "It is beside my bed." </li>
            </ol>
        </section>


        <button
            onClick={handleNext}
            style={{
                marginTop: '25px',
                padding: '12px 25px',
                fontSize: '16px',
                backgroundColor: '#3498db',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                display: 'block',
                width: '100%',
                cursor: 'pointer',
            }}
        >
            Continue to Interface Walkthrough ({2}/{totalSteps-1})
        </button>
    </div>
)}



            {/* ------------------------------------- STEP 1: COMPONENT WALK-THROUGH (WITH DATA) ------------------------------------- */}
            {isShowingWalkthrough && currentAnnotation && (
                <div style={{ marginBottom: '30px', border: '2px solid #3498db', padding: '20px', borderRadius: '10px', backgroundColor: '#ecf0f1' }}>
                    <h2>Step 2: Interface Walkthrough and Example</h2>


                     <p>Here we walk through the different parts of the interface that you will be using.</p>

                    {/* 1. Visualization Component */}
                    <div style={{ border: '3px solid #E9C46A', padding: '5px', marginBottom: '15px' }}>
                        <p style={{ fontWeight: 'bold', backgroundColor: '#E9C46A', padding: '5px', margin: 0 }}>
                            Video Timeline
                        </p>
                        <FeedbackCollectorVisualization
                        currentTime={[0,0]}
                            duration={currentAnnotation.duration}
                            annotation={currentAnnotation}
                        />
                        <p style={{ margin: '5px 0 0 0' }}>
                            This visualization shows a visual timeline of the overall video. Green rectangles indicate the correct clip, while blue rectangles show the model’s predicted clip in the overall video. Dotted lines mark the current video playback times. Use this to quickly spot where in the overall video the correct clip and predicted clip lie.
                        </p>
                    </div>


                    {/* 2. Video Clip Component */}
                    <div style={{ border: '3px solid #2A9D8F', padding: '5px', marginBottom: '15px' }}>
                        <p style={{ fontWeight: 'bold', backgroundColor: '#2A9D8F', color: 'white', padding: '5px', margin: 0 }}>
                            Video Players
                        </p>
                        <FeedbackCollectorVideoClip
                            key={currentAnnotation.clip_uid}
                            annotation={currentAnnotation}
                            showViz={false}
                        />
                        
                        <p style={{ margin: '5px 0 0 0' }}>
                            This part first shows the full video and the question asked by the user at the top. You can use the full video to see any context around the clips.
                        </p>
                        <p style={{ margin: '5px 0 0 0' }}>
                            Below that, there are two video players side by side. The left player shows the model's predicted clip (in blue), which is what the model thinks answers the user's question. The right player shows the correct clip (in green), which is what the user actually intended to recall. You can use the buttons below each video to play the respective clips or view them in fullscreen. Try it out!
                        </p>
                    </div>

                    
                    {/* 3. Feedback Area (Manual Highlight) */}
                    <div style={{ border: '3px solid #E76F51', padding: '15px', borderRadius: '8px', backgroundColor: '#f0e0df' }}>
                        <p style={{ fontWeight: 'bold', backgroundColor: '#E76F51', color: 'white', padding: '5px', margin: '-15px -15px 10px -15px' }}>Feedback Text Area</p>
                        <p> Following the video players, there is a text area where you would normally type your feedback about the predicted clip that looks like the following. The back and next buttons are disabled here in the tutorial but would normally allow you to navigate between different annotations.</p>
                        <div>
                            <textarea
                            value={"currentFeedback"}
                            rows={4}
                            cols={100}
                            style={{ resize: 'none' }}
                        />

                        <div style={{ display: 'flex', gap: '10px', marginTop: '5px' }}>
                            <button
                                disabled={true}
                            >
                                ⬅️ Back
                            </button>
                            <button
                                disabled={true}
                            >
                                ➡️ Next (Auto Submit)
                            </button>
                        </div>
                        </div>
                    </div>

                    <button onClick={handleNext} style={{ marginTop: '20px', padding: '10px 20px', fontSize: '16px', backgroundColor: '#3498db', color: 'white', border: 'none', borderRadius: '5px', display: 'block', width: '100%' }}>
                        Continue to Next Example ({3}/{totalSteps})
                    </button>
                </div>
            )}

            {/* ------------------------------------- STEP 2 to N: SUBSEQUENT EXAMPLE WALKTHROUGHS ------------------------------------- */}
            {isShowingExample && currentAnnotation && (
                <div style={{ marginBottom: '30px', border: '2px solid #2ecc71', padding: '20px', borderRadius: '10px', backgroundColor: '#e8f8f5' }}>
                    <h2>Step {currentStep + 1}: Observing Feedback Example (Example {currentStep-1} of {numExamples-1})</h2>
                    <p>Look at the example below and think about why the sample feedback is good/bad given the query and the predicted clip. We provide a reason for why the sample feedback is good/bad as well. Use the video players above to compare the clips.</p>

                    <FeedbackCollectorVideoClip
                        key={currentAnnotation.clip_uid}
                        annotation={currentAnnotation}
                        showViz={true}
                    />

                    <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>

                        {console.log("Current Step:", currentStep)}

                        {currentStep === 2 ? first_example_feedback : second_example_feedback}
                        
                    </div>
                    <button onClick={handleNext} style={{ marginTop: '20px', padding: '10px 20px', fontSize: '16px', backgroundColor: '#3498db', color: 'white', border: 'none', borderRadius: '5px', display: 'block', width: '100%' }}>
                        Continue to Next Step
                    </button>
                </div>
            )}

            {/* ------------------------------------- FINAL STEP: FINAL GUIDE AND TRANSITION ------------------------------------- */}
            {isShowingFinalGuide && (
                <div style={{ marginBottom: '30px', border: '2px solid #9b59b6', padding: '20px', borderRadius: '10px', backgroundColor: '#f4ecf9' }}>
                    <h2>Step {totalSteps-1}: Start the Task</h2>
                    <p>You've reviewed the interface and examples. You can always revisit the tutorial during the actual task with the show tutorial button.</p>
                </div>
            )}
            
            {/* Special button for the final step to route to the collector */}
            {isShowingFinalGuide && (
                <button 
                    onClick={() => navigate(`/feedback_collector?${searchParams.toString()}`)}
                    style={{ marginTop: '20px', padding: '15px 30px', fontSize: '18px', backgroundColor: '#9b59b6', color: 'white', border: 'none', borderRadius: '8px', display: 'block', width: '100%' }}
                >
                    Start Feedback Collection Task!
                </button>
            )}
        </div>
    );
};

export default FeedbackCollectorTutorial;