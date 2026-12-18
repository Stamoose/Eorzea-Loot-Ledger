import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

const InstallerWizard = lazy(() =>
  import('./components/InstallerWizard.tsx').then((m) => ({ default: m.InstallerWizard }))
);
const UninstallerWizard = lazy(() =>
  import('./components/UninstallerWizard.tsx').then((m) => ({ default: m.UninstallerWizard }))
);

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
        <Suspense fallback={null}>
          <InstallerWizard />
        </Suspense>
      ) : launchMode === 'uninstall' ? (
        <Suspense fallback={null}>
          <UninstallerWizard />
        </Suspense>
      ) : (
        <App />
      )}
    </ErrorBoundary>
  </StrictMode>,
);
