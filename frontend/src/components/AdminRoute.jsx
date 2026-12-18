import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { MdIcon } from './MdIcon.jsx';

export function AdminRoute({ children }) {
  const { loading, isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="auth-page">
        <div className="md-card-xl auth-card" style={{ textAlign: 'center' }}>
          <div className="md-meta-inline" style={{ justifyContent: 'center' }}>
            <MdIcon name="progress_activity" size={22} className="md-spin" />
            <span>Đang kiểm tra phiên đăng nhập...</span>
          </div>
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!isAdmin) {
    return (
      <main className="auth-page">
        <div className="md-card-xl auth-card" style={{ textAlign: 'center' }}>
          <div className="auth-icon-circle auth-icon-circle-danger">
            <MdIcon name="gpp_maybe" size={28} filled />
          </div>
          <h1 className="auth-title">403 — Không có quyền truy cập</h1>
          <p className="auth-subtitle" style={{ marginTop: 10 }}>
            Khu vực Quản trị chỉ dành cho tài khoản giảng viên (<strong>admin</strong>).
          </p>
          <div style={{ marginTop: 24 }}>
            <Link to="/" className="md-btn md-btn-filled">
              <MdIcon name="arrow_back" size={18} />
              <span>Quay lại Danh sách bài tập</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return children;
}
