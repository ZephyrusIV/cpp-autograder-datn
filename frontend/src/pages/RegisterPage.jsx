import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { MdIcon } from '../components/MdIcon.jsx';

export function RegisterPage() {
  const { user, loading: authLoading, isAuthenticated, register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (!authLoading && isAuthenticated) {
    return <Navigate to={user?.role === 'admin' ? '/admin' : '/'} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmedFullName = fullName.trim();
    const trimmedUsername = username.trim();

    if (!trimmedFullName || !trimmedUsername || !password) {
      setError('Vui lòng nhập đầy đủ thông tin.');
      return;
    }
    if (/\s/.test(trimmedUsername)) {
      setError('Tên đăng nhập không được chứa khoảng trắng.');
      return;
    }
    if (password.length < 6) {
      setError('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      await register({
        fullName: trimmedFullName,
        username: trimmedUsername,
        password,
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Đăng ký thất bại');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="md-card-xl auth-card">
        <div className="auth-header">
          <div className="auth-icon-circle">
            <MdIcon name="person_add" size={26} />
          </div>
          <h1 className="auth-title">Đăng ký tài khoản</h1>
          <p className="auth-subtitle">
            Tạo tài khoản sinh viên để lưu lịch sử làm bài C++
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
            <label htmlFor="register-fullname" className="md-field-label">
              Họ và tên
            </label>
            <input
              id="register-fullname"
              name="full_name"
              type="text"
              autoFocus
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Nguyễn Văn B"
              className="md-input"
            />
          </div>

          <div className="md-field">
            <label htmlFor="register-username" className="md-field-label">
              Tên đăng nhập
            </label>
            <input
              id="register-username"
              name="username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="sv_nguyenvanb"
              className="md-input"
            />
          </div>

          <div className="md-field">
            <label htmlFor="register-password" className="md-field-label">
              Mật khẩu
            </label>
            <div className="md-password-wrap">
              <input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Ít nhất 6 ký tự"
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

          <div className="md-field">
            <label htmlFor="register-confirm" className="md-field-label">
              Xác nhận mật khẩu
            </label>
            <div className="md-password-wrap">
              <input
                id="register-confirm"
                name="confirm_password"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Nhập lại mật khẩu"
                className="md-input md-input-password"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="md-icon-btn md-password-toggle"
                aria-label={showConfirmPassword ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'}
                title={showConfirmPassword ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'}
              >
                <MdIcon name={showConfirmPassword ? 'visibility_off' : 'visibility'} size={18} />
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
                <span>Đang tạo tài khoản...</span>
              </>
            ) : (
              <span>Đăng ký</span>
            )}
          </button>
        </form>

        <p className="auth-footer">
          Đã có tài khoản?{' '}
          <Link to="/login" className="auth-link">
            Đăng nhập
          </Link>
        </p>
      </div>
    </main>
  );
}
