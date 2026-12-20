import React from 'react';
import { createRoot } from 'react-dom/client';
import { view } from '@forge/bridge';
import './styles/tokens.css';
import './styles/base.css';
import App from './App.jsx';

// Follow Jira's light/dark theme: loads Atlassian design tokens (--ds-*) and keeps them in sync.
view.theme.enable();

// The project page's own URL history (where the user is: Home, a story and its slide), read
// before the first render so a refresh opens the same place without showing Home first. The boot
// skeleton in index.html stays up meanwhile. Outside Jira there is no history; the app still runs.
const HISTORY_WAIT_MS = 3000;
const noHistory = new Promise((resolve) => setTimeout(() => resolve(null), HISTORY_WAIT_MS));
Promise.race([view.createHistory().catch(() => null), noHistory]).then((history) => {
  createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App history={history} />
    </React.StrictMode>
  );
});
