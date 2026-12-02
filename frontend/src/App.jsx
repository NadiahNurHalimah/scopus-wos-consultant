import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Suspense } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import WhatsAppButton from './components/WhatsAppButton';
import { PageSpinner } from './components/ui';

import HomePage               from './pages/HomePage';
import LoginPage              from './pages/LoginPage';
import RegisterPage           from './pages/RegisterPage';
import DashboardPage          from './pages/DashboardPage';
import ConsultationDetailPage from './pages/ConsultationDetailPage';
import ProfilePage            from './pages/ProfilePage';
import PlaceholderDashboardPage from './pages/PlaceholderDashboardPage';
import NotFoundPage           from './pages/NotFoundPage';

// ─── Guard: redirect ke /masuk jika belum login ───────────────────────────────
function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <PageSpinner />;
  return user ? children : <Navigate to="/masuk" replace />;
}

// ─── Guard: redirect ke /dashboard jika sudah login ──────────────────────────
function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <PageSpinner />;
  return user ? <Navigate to="/dashboard" replace /> : children;
}

// ─── Layout beranda (dengan Navbar, Footer, WhatsApp) ────────────────────────
function PublicLayout({ children, showFooter = true, showWA = true }) {
  return (
    <>
      <Navbar />
      <main>{children}</main>
      {showFooter && <Footer />}
      {showWA && <WhatsAppButton />}
    </>
  );
}

// ─── Layout dashboard (Navbar saja, tanpa hero footer) ───────────────────────
function DashboardLayout({ children }) {
  return (
    <>
      <Navbar />
      <main>{children}</main>
      <WhatsAppButton />
    </>
  );
}

// ─── Routing utama ────────────────────────────────────────────────────────────
function AppRoutes() {
  return (
    <Routes>
      {/* Halaman publik */}
      <Route path="/" element={
        <PublicLayout>
          <HomePage />
        </PublicLayout>
      } />

      {/* Auth – hanya untuk yang belum login */}
      <Route path="/masuk" element={
        <PublicOnlyRoute>
          <PublicLayout showFooter={false} showWA={false}>
            <LoginPage />
          </PublicLayout>
        </PublicOnlyRoute>
      } />
      <Route path="/daftar" element={
        <PublicOnlyRoute>
          <PublicLayout showFooter={false} showWA={false}>
            <RegisterPage />
          </PublicLayout>
        </PublicOnlyRoute>
      } />

      {/* Dashboard – hanya untuk yang sudah login */}
      <Route path="/dashboard" element={
        <PrivateRoute>
          <DashboardLayout>
            <DashboardPage />
          </DashboardLayout>
        </PrivateRoute>
      } />
      <Route path="/dashboard/konsultasi/:id" element={
        <PrivateRoute>
          <DashboardLayout>
            <ConsultationDetailPage />
          </DashboardLayout>
        </PrivateRoute>
      } />
      <Route path="/profil" element={
        <PrivateRoute>
          <DashboardLayout>
            <ProfilePage />
          </DashboardLayout>
        </PrivateRoute>
      } />
      <Route path="/dashboard/pesan" element={
        <PrivateRoute>
          <DashboardLayout>
            <PlaceholderDashboardPage type="messages" />
          </DashboardLayout>
        </PrivateRoute>
      } />
      <Route path="/dashboard/jadwal" element={
        <PrivateRoute>
          <DashboardLayout>
            <PlaceholderDashboardPage type="schedule" />
          </DashboardLayout>
        </PrivateRoute>
      } />
      <Route path="/dashboard/pendapatan" element={
        <PrivateRoute>
          <DashboardLayout>
            <PlaceholderDashboardPage type="earnings" />
          </DashboardLayout>
        </PrivateRoute>
      } />
      <Route path="/pesan" element={<Navigate to="/dashboard/pesan" replace />} />
      <Route path="/jadwal" element={<Navigate to="/dashboard/jadwal" replace />} />
      <Route path="/pendapatan" element={<Navigate to="/dashboard/pendapatan" replace />} />

      {/* 404 */}
      <Route path="*" element={
        <PublicLayout showFooter={false}>
          <NotFoundPage />
        </PublicLayout>
      } />
    </Routes>
  );
}

// ─── Root App ─────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Suspense fallback={<PageSpinner />}>
            <AppRoutes />
          </Suspense>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
