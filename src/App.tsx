import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ErrorBoundary from './components/common/ErrorBoundary';
import HomePage from './pages/HomePage';
import LogPanel from './components/log/LogPanel';

const ConceptPage = lazy(() => import('./components/concept/ConceptPage'));
const SettingsPage = lazy(() => import('./components/settings/SettingsPage'));

function PageLoader() {
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="animate-pulse text-[var(--text-secondary)]">加载中...</div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/concept/:id" element={<ConceptPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </Suspense>
        <LogPanel />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
