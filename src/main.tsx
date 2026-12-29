import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AppProviders } from './contexts/AppProviders.tsx';
import { initGoogleTagManager } from './utils/gtm.ts';
import './index.css';

initGoogleTagManager();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <AppProviders>
      <App />
    </AppProviders>
  </ErrorBoundary>,
);
