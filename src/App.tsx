import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { TopBar } from './components/TopBar';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { AuthProvider } from './context/AuthContext';
import { ResumeProvider } from './context/ResumeContext';
import { ThemeProvider } from './context/ThemeContext';
import { BuilderPage } from './pages/BuilderPage';
import { CoordinatorPage } from './pages/CoordinatorPage';
import { DashboardPage } from './pages/DashboardPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { ResultsPage } from './pages/ResultsPage';
import { ReviewPage } from './pages/ReviewPage';

function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopBar />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-slate-200 bg-white py-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-1.5 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:text-slate-400">
          <span>ResumeBoost · Deterministic scoring, GitHub & LinkedIn builder, privacy-first AI</span>
          <span>
            Resume data is stored only if a logged-in user chooses to save it, and can be deleted at
            any time. Guests are not affected.
          </span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ResumeProvider>
            <Routes>
              {/* Public landing & auth pages (no sidebar) */}
              <Route
                path="/"
                element={
                  <PublicShell>
                    <HomePage />
                  </PublicShell>
                }
              />
              <Route
                path="/login"
                element={
                  <PublicShell>
                    <div className="mx-auto max-w-[1180px] px-4 py-8 sm:px-6">
                      <LoginPage defaultTab="login" />
                    </div>
                  </PublicShell>
                }
              />
              <Route
                path="/signup"
                element={
                  <PublicShell>
                    <div className="mx-auto max-w-[1180px] px-4 py-8 sm:px-6">
                      <LoginPage defaultTab="signup" />
                    </div>
                  </PublicShell>
                }
              />
              <Route
                path="/reset-password"
                element={
                  <PublicShell>
                    <div className="mx-auto max-w-[1180px] px-4 py-8 sm:px-6">
                      <ResetPasswordPage />
                    </div>
                  </PublicShell>
                }
              />

              {/* App workspace pages (fixed dark left sidebar) */}
              <Route
                path="/review"
                element={
                  <WorkspaceLayout>
                    <ReviewPage />
                  </WorkspaceLayout>
                }
              />
              <Route
                path="/results"
                element={
                  <WorkspaceLayout>
                    <ResultsPage />
                  </WorkspaceLayout>
                }
              />
              <Route
                path="/builder"
                element={
                  <WorkspaceLayout>
                    <BuilderPage />
                  </WorkspaceLayout>
                }
              />
              <Route
                path="/coordinator"
                element={
                  <WorkspaceLayout>
                    <CoordinatorPage />
                  </WorkspaceLayout>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <WorkspaceLayout>
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  </WorkspaceLayout>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </ResumeProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
