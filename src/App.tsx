import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ScrollToTop } from './components/ScrollToTop'
import { AuthProvider } from './context/AuthContext'
import { ContentProvider } from './context/ContentContext'
import { FabricDetailPage } from './pages/FabricDetailPage'
import { HomePage } from './pages/HomePage'
import { StitchingPage } from './pages/StitchingPage'
import './index.css'

const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })),
)
const AdminGuard = lazy(() =>
  import('./pages/admin/AdminShell').then((m) => ({ default: m.AdminGuard })),
)
const AdminShell = lazy(() =>
  import('./pages/admin/AdminShell').then((m) => ({ default: m.AdminShell })),
)
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
)
const AdminFabricsPage = lazy(() =>
  import('./pages/admin/AdminFabricsPage').then((m) => ({ default: m.AdminFabricsPage })),
)
const AdminFaqsPage = lazy(() =>
  import('./pages/admin/AdminFaqsPage').then((m) => ({ default: m.AdminFaqsPage })),
)
const AdminReviewsPage = lazy(() =>
  import('./pages/admin/AdminReviewsPage').then((m) => ({ default: m.AdminReviewsPage })),
)
const AdminMetersPage = lazy(() =>
  import('./pages/admin/AdminMetersPage').then((m) => ({ default: m.AdminMetersPage })),
)

function AdminFallback() {
  return (
    <div className="admin-shell">
      <p className="admin-muted">Loading admin…</p>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <ContentProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/collection" element={<Navigate to={{ pathname: '/', hash: '#fabrics' }} replace />} />
            <Route path="/collection/:fabricId" element={<FabricDetailPage />} />
            <Route path="/collections" element={<Navigate to={{ pathname: '/', hash: '#fabrics' }} replace />} />
            <Route path="/stitching" element={<StitchingPage />} />

            <Route
              path="/admin/login"
              element={
                <Suspense fallback={<AdminFallback />}>
                  <AdminLoginPage />
                </Suspense>
              }
            />
            <Route
              path="/admin"
              element={
                <Suspense fallback={<AdminFallback />}>
                  <AdminGuard />
                </Suspense>
              }
            >
              <Route element={<AdminShell />}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="fabrics" element={<AdminFabricsPage />} />
                <Route path="faqs" element={<AdminFaqsPage />} />
                <Route path="reviews" element={<AdminReviewsPage />} />
                <Route path="meters" element={<AdminMetersPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ContentProvider>
    </AuthProvider>
  )
}
