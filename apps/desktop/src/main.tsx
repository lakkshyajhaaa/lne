import React from 'react';
import ReactDOM from 'react-dom/client';
import { WorkspaceProvider } from './context/WorkspaceContext.js';
import { AppContent } from './App.js';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <WorkspaceProvider>
      <AppContent />
    </WorkspaceProvider>
  </React.StrictMode>
);
