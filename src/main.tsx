import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { InstallerWizard } from './components/InstallerWizard.tsx';
import { UninstallerWizard } from './components/UninstallerWizard.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

// Prevent uncaught promise rejections from crashing the preview
window.addEventListener('unhandledrejection', (event) => {
  console.warn('Captured unhandled promise rejection:', event.reason);
  event.preventDefault();
});

const launchMode =
  typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('mode')
    : null;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {launchMode === 'installer' ? (
        <InstallerWizard />
      ) : launchMode === 'uninstall' ? (
        <UninstallerWizard />
      ) : (
        <App />
      )}
    </ErrorBoundary>
  </StrictMode>,
);
