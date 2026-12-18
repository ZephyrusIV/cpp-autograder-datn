import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { MdIcon } from './MdIcon.jsx';

const THEME_STORAGE_KEY = 'cpp_autograder_theme';

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  function handleToggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  function handleLogout() {
    logout();
    if (location.pathname.startsWith('/admin')) {
      navigate('/login');
    }
  }

  const isProblemsActive =
    location.pathname === '/' || location.pathname.startsWith('/problems');
  const isAdminActive = location.pathname.startsWith('/admin');

  return (
    <header className="md-top-app-bar">
      <div className="md-top-app-bar-inner">
        <div className="md-brand-group">
          <Link to="/" className="md-brand">
            <span className="md-brand-mark">
              <MdIcon name="code" size={22} weight={600} />
            </span>
            <span className="md-brand-text">
              <span className="md-brand-title">C++ AutoGrader</span>
              <span className="md-brand-subtitle">Hệ thống chấm bài lập trình tự động</span>
            </span>
          </Link>

          <nav className="md-nav" aria-label="Điều hướng chính">
            <Link
              to="/"
              className={`md-nav-pill ${isProblemsActive ? 'is-active' : ''}`}
            >
              <MdIcon name="menu_book" size={18} filled={isProblemsActive} />
              <span>Danh sách bài tập</span>
            </Link>

            {isAdmin && (
              <Link
                to="/admin"
                className={`md-nav-pill ${isAdminActive ? 'is-active' : ''}`}
              >
                <MdIcon name="admin_panel_settings" size={18} filled={isAdminActive} />
                <span>Quản trị</span>
              </Link>
            )}
          </nav>
        </div>

        <div className="md-app-bar-actions">
          <button
            type="button"
            onClick={handleToggleTheme}
            className="md-icon-btn"
            aria-label={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            title={theme === 'dark' ? 'Giao diện Sáng' : 'Giao diện Tối'}
          >
            <MdIcon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} size={20} />
          </button>

          {isAuthenticated ? (
            <>
              <div className="md-user-pill">
                <MdIcon name="account_circle" size={18} filled />
                <span className="md-user-name-text">{user.full_name}</span>
                <span
                  className={`md-role-tag ${
                    isAdmin ? 'md-role-tag-admin' : 'md-role-tag-student'
                  }`}
                >
                  {user.role}
                </span>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="md-btn md-btn-outlined-neutral md-btn-sm"
              >
                <MdIcon name="logout" size={16} />
                <span>Đăng xuất</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                state={
                  location.pathname !== '/login' && location.pathname !== '/register'
                    ? { from: `${location.pathname}${location.search}` }
                    : undefined
                }
                className="md-btn md-btn-outlined md-btn-sm"
              >
                <MdIcon name="login" size={16} />
                <span>Đăng nhập</span>
              </Link>
              <Link to="/register" className="md-btn md-btn-filled md-btn-sm">
                <MdIcon name="person_add" size={16} />
                <span>Đăng ký</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
