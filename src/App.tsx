import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import { I18nProvider } from './i18n';
import type { Locale } from './i18n/types';
import type { IVaultService } from './services';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { FileAccessPage } from './pages/FileAccessPage';
import { LoginPage } from './pages/LoginPage';
import { MyFilesPage } from './pages/MyFilesPage';
import { SharedWithMePage } from './pages/SharedWithMePage';

function RequireAuth({
  children,
  allowedRole,
}: {
  children: React.ReactNode;
  allowedRole?: 'student' | 'admin';
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--tv-bg-canvas)] text-sm font-semibold text-[var(--tv-text-secondary)]">
        ...
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  if (allowedRole && user.role !== allowedRole) {
    return (
      <Navigate
        to={user.role === 'admin' ? '/admin' : '/my-files'}
        replace
      />
    );
  }

  return <>{children}</>;
}

function PublicLoginRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--tv-bg-canvas)] text-sm font-semibold text-[var(--tv-text-secondary)]">
        ...
      </div>
    );
  }

  if (user) {
    return (
      <Navigate
        to={user.role === 'admin' ? '/admin' : '/my-files'}
        replace
      />
    );
  }

  return <LoginPage />;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <Navigate
      to={user.role === 'admin' ? '/admin' : '/my-files'}
      replace
    />
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<PublicLoginRoute />} />
      <Route
        path="/my-files"
        element={
          <RequireAuth allowedRole="student">
            <MyFilesPage />
          </RequireAuth>
        }
      />
      <Route
        path="/shared-with-me"
        element={
          <RequireAuth allowedRole="student">
            <SharedWithMePage />
          </RequireAuth>
        }
      />
      <Route
        path="/files/:id"
        element={
          <RequireAuth>
            <FileAccessPage />
          </RequireAuth>
        }
      />
      <Route
        path="/admin"
        element={
          <RequireAuth>
            <AdminDashboardPage />
          </RequireAuth>
        }
      />
      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}

export function App({
  serviceOverride,
  initialLocale,
}: {
  serviceOverride?: IVaultService;
  initialLocale?: Locale;
}) {
  return (
    <I18nProvider initialLocale={initialLocale}>
      <AuthProvider serviceOverride={serviceOverride}>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </I18nProvider>
  );
}

export default App;
