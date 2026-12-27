import React from 'react';
import { createRoot } from 'react-dom/client';
import Puerta from '../components/Puerta';
import App from './App.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Puerta><App /></Puerta>
  </React.StrictMode>
);
