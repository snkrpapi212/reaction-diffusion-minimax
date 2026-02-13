/**
 * @fileoverview Main Entry Point for Gray-Scott Reaction-Diffusion Simulator
 * 
 * This file bootstraps the React application and mounts it to the DOM.
 * It's the entry point that Vite uses for bundling.
 */

import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App.jsx';

/**
 * Mount the React application to the DOM
 * 
 * We use React 18's createRoot API for:
 * - Concurrent rendering capabilities
 * - Automatic batching of state updates
 * - Better error boundaries
 */
const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
} else {
  console.error('Root element not found');
}
