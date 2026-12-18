import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { MdIcon } from '../components/MdIcon.jsx';

function resolvePostLoginTarget(targetUser, requestedFrom) {
  const isSafeInternal =
    typeof requestedFrom === 'string' &&
    requestedFrom.startsWith('/') &&
    !requestedFrom.startsWith('//') &&
    requestedFrom !== '/login' &&
    requestedFrom !== '/register';
  const canAccessRequested =
    isSafeInternal && !(requestedFrom.startsWith('/admin') && targetUser?.role !== 'admin');

  if (canAccessRequested) {
    return requestedFrom;
  }
  return targetUser?.role === 'admin' ? '/admin' : '/';
}

export function LoginPage() {
  const { user, loading: authLoading, isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const requestedFrom = location.state?.from;

  if (!authLoading && isAuthenticated) {
    return <Navigate to={resolvePostLoginTarget(user, requestedFrom)} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!username.trim() || !password) {
      setError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      const loggedInUser = await login({ username: username.trim(), password });
      navigate(resolvePostLoginTarget(loggedInUser, requestedFrom), { replace: true });
    } catch (err) {
      setError(err.message || 'Đăng nhập thất bại');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="md-card-xl auth-card">
        <div className="auth-header">
          <div className="auth-icon-circle">
            <MdIcon name="login" size={26} />
          </div>
          <h1 className="auth-title">Đăng nhập</h1>
          <p className="auth-subtitle">
            Đăng nhập tài khoản sinh viên hoặc giảng viên quản trị
          </p>
        </div>

        {error && (
          <div className="md-alert md-alert-error" style={{ marginBottom: 16 }}>
            <MdIcon name="error" size={18} filled />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="md-field">
            <label htmlFor="login-username" className="md-field-label">
              Tên đăng nhập
            </label>
            <input
              id="login-username"
              name="username"
              type="text"
              autoFocus
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="admin hoặc student"
              className="md-input"
            />
          </div>

          <div className="md-field">
            <label htmlFor="login-password" className="md-field-label">
              Mật khẩu
            </label>
            <div className="md-password-wrap">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Nhập mật khẩu"
                className="md-input md-input-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="md-icon-btn md-password-toggle"
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                <MdIcon name={showPassword ? 'visibility_off' : 'visibility'} size={18} />
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="md-btn md-btn-filled md-btn-block"
            style={{ marginTop: 4 }}
          >
            {submitting ? (
              <>
                <MdIcon name="progress_activity" size={18} className="md-spin" />
                <span>Đang đăng nhập...</span>
              </>
            ) : (
              <span>Đăng nhập</span>
            )}
          </button>
        </form>

        <p className="auth-footer">
          Chưa có tài khoản sinh viên?{' '}
          <Link to="/register" className="auth-link">
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </main>
  );
}
