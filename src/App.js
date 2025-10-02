import React , { useState, useEffect } from 'react';
import { BrowserRouter as Router, Route, Routes, Link } from 'react-router-dom';
import PredictionMenu from './PredictionMenu';
import FeedbackMenu from './FeedbackMenu';
import DescriptionMenu from './DescriptionMenu';
import AnnotationVisualizer from './AnnotationVisualizer';
import AnnotationDetails from './AnnotationDetails';
import ClusterVisualizer from './ClusterVisualizer';
import ClusterDetails from './ClusterDetails';
import SearchDomainMenu from './SearchDomainMenu';
import './App.css';
import ego4d_info_data from './cluster_moments_train_set.json';


const Home = () => (
  <div className="App">
    <h1>Choose a Dataset</h1>
    <div>
      <Link to="/ego4d_pred">
        <button>Ego4D Prediction</button>
      </Link>
      <Link to="/ego4d_train">
        <button>Ego4D Train</button>
      </Link>
      <Link to="/ego4d_naq_train">
        <button>Ego4D NAQ Train</button>
      </Link>
      <Link to="/ego4d_info">
        <button>Ego4D Info</button>
      </Link>
      <Link to="/ego4d_feedback">
        <button>NLQ Feedback</button>
      </Link>
      <Link to="/ego4d_description">
        <button>Description</button>
      </Link>
      <Link to="/search_domain">
        <button>Search Domain</button>
      </Link>

    </div>
  </div>
);

const App = () => {
  
// get ego4d_train_data from /api/get_train_data

const [ego4d_train_data, setTrainData] = useState(null);

useEffect(() => {
  const fetchTrainData = async () => {
    try {
      const response = await fetch('/api/get_train_data');
      const data = await response.json();
      setTrainData(data.train_data);
    } catch (error) {
      console.error('Error:', error);
    }
  };
  fetchTrainData();
}, []);

if (!ego4d_train_data) return <p>Loading...</p>;

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/ego4d_pred" element={<PredictionMenu/>} />
        <Route path="/ego4d_train" element={<AnnotationVisualizer annotations={ego4d_train_data} />} />
        <Route path="/ego4d_train/:id" element={<AnnotationDetails annotations={ego4d_train_data}/>} />
        <Route path="/ego4d_info" element={<ClusterVisualizer annotations={ego4d_info_data}/>} />
        <Route path="/ego4d_info/:id" element={<ClusterDetails annotations={ego4d_info_data}/>} />
        <Route path="/ego4d_feedback" element={<FeedbackMenu/>} />
        <Route path="/ego4d_description" element={<DescriptionMenu/>} />
        <Route path="/search_domain" element={<SearchDomainMenu/>} />

      </Routes>
    </Router>
  );
};

export default App;
