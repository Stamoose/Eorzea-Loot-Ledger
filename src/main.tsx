import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { InstallerWizard } from './components/InstallerWizard.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

// Prevent uncaught promise rejections from crashing the preview
window.addEventListener('unhandledrejection', (event) => {
  console.warn('Captured unhandled promise rejection:', event.reason);
  event.preventDefault();
});

const isInstallerMode =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('mode') === 'installer';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {isInstallerMode ? <InstallerWizard /> : <App />}
    </ErrorBoundary>
  </StrictMode>,
);
