import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ComfortCornerPage } from './pages/ComfortCornerPage';
import { DashboardPage } from './pages/DashboardPage';
import { JournalPage } from './pages/JournalPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { MySpacePage } from './pages/MySpacePage';
import { RegisterPage } from './pages/RegisterPage';
import { RemindersPage } from './pages/RemindersPage';
import { SettingsPage } from './pages/SettingsPage';
import { TalkPage } from './pages/TalkPage';

const ProtectedPage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ProtectedRoute>
    <Layout>{children}</Layout>
  </ProtectedRoute>
);

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedPage>
                <DashboardPage />
              </ProtectedPage>
            }
          />
          <Route
            path="/journal"
            element={
              <ProtectedPage>
                <JournalPage />
              </ProtectedPage>
            }
          />
          <Route
            path="/talk"
            element={
              <ProtectedPage>
                <TalkPage />
              </ProtectedPage>
            }
          />
          <Route
            path="/reminders"
            element={
              <ProtectedPage>
                <RemindersPage />
              </ProtectedPage>
            }
          />
          <Route
            path="/comfort"
            element={
              <ProtectedPage>
                <ComfortCornerPage />
              </ProtectedPage>
            }
          />
          <Route
            path="/my-space"
            element={
              <ProtectedPage>
                <MySpacePage />
              </ProtectedPage>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedPage>
                <SettingsPage />
              </ProtectedPage>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
