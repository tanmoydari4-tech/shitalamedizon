import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// When deployed on GitHub Pages (*.github.io), route /api/* calls to the Cloud Run backend
const CLOUD_RUN_BACKEND = 'https://ais-pre-oifwsfm6la6gov674y2ykc-204409774660.asia-southeast1.run.app';
if (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')) {
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    if (typeof input === 'string' && input.startsWith('/api/')) {
      return originalFetch(`${CLOUD_RUN_BACKEND}${input}`, init);
    }
    return originalFetch(input, init);
  };
}

createRoot(document.getElementById('root')!).render(<App />);
