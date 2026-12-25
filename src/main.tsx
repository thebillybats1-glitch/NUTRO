import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import './index.css';
import { App } from './App';

const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    {!isLocalHost && <Analytics />}
  </StrictMode>
);
