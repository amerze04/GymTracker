import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import { DatabaseGate, StorageBoundary } from './components/DatabaseGate';
import { PwaStatus } from './components/PwaStatus';
import './styles.css';

const root = document.getElementById('root');

if (!root) {
  throw new Error('Gym Tracker could not find its root element.');
}

createRoot(root).render(
  <StrictMode>
    <StorageBoundary>
      <DatabaseGate>
        <HashRouter>
          <App />
          {import.meta.env.PROD && <PwaStatus />}
        </HashRouter>
      </DatabaseGate>
    </StorageBoundary>
  </StrictMode>,
);
