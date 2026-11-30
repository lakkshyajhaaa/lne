import React from 'react';
import ReactDOM from 'react-dom/client';
import 'katex/dist/katex.min.css';
import { WorkspaceProvider } from './context/WorkspaceContext.js';
import { AppContent } from './App.js';
import './index.css';

if ((import.meta as unknown as { env?: { PROD?: boolean } }).env?.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // ignore registration failure in unsupported contexts
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <WorkspaceProvider>
      <AppContent />
    </WorkspaceProvider>
  </React.StrictMode>
);
