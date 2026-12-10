import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { TopBar } from './components/TopBar';
import { ResumeProvider } from './context/ResumeContext';
import { BuilderPage } from './pages/BuilderPage';
import { CoordinatorPage } from './pages/CoordinatorPage';
import { HomePage } from './pages/HomePage';
import { ResultsPage } from './pages/ResultsPage';
import { ReviewPage } from './pages/ReviewPage';

export default function App() {
  return (
    <BrowserRouter>
      <ResumeProvider>
        <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#0B132B]">
          <TopBar />
          <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-8 sm:px-6 sm:py-10">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/review" element={<ReviewPage />} />
              <Route path="/results" element={<ResultsPage />} />
              <Route path="/builder" element={<BuilderPage />} />
              <Route path="/coordinator" element={<CoordinatorPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <footer className="border-t border-slate-200 bg-white py-4">
            <div className="mx-auto flex max-w-[1180px] flex-col gap-1 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <span>ResumeBoost · Deterministic scoring, GitHub & LinkedIn builder, privacy-first AI</span>
              <span>No resume text or contact details stored on server</span>
            </div>
          </footer>
        </div>
      </ResumeProvider>
    </BrowserRouter>
  );
}
