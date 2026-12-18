import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar.jsx';
import { AdminRoute } from './components/AdminRoute.jsx';
import { MdIcon } from './components/MdIcon.jsx';
import { ProblemListPage } from './pages/ProblemListPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';

const ProblemSolvePage = lazy(() => import('./pages/ProblemSolvePage.jsx'));
const AdminPage = lazy(() => import('./pages/AdminPage.jsx'));

function PageFallback() {
  return (
    <main className="auth-page">
      <div className="md-card-xl auth-card" style={{ textAlign: 'center', maxWidth: 360 }}>
        <div className="md-meta-inline" style={{ justifyContent: 'center' }}>
          <MdIcon name="progress_activity" size={22} className="md-spin" />
          <span>Đang tải giao diện...</span>
        </div>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <div className="md-app-shell">
      <Navbar />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<ProblemListPage />} />
          <Route path="/problems/:id" element={<ProblemSolvePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminPage />
              </AdminRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </div>
  );
}
