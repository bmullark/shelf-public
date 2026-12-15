import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './app/App';
import { applyThemeCssVars, initialTheme } from './theme';

// Paint the chosen theme before React mounts, so there's no flash of the default.
applyThemeCssVars(initialTheme());

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
