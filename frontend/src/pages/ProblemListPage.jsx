import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchProblems } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { DifficultyBadge } from '../components/StatusBadge.jsx';
import { MdIcon } from '../components/MdIcon.jsx';
import { formatMemoryLimit } from '../utils/format.js';

const DIFFICULTY_FILTERS = ['Tất cả', 'Easy', 'Medium', 'Hard'];

export function ProblemListPage() {
  const { user, isAuthenticated } = useAuth();
  const userId = user?.id ?? null;

  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('Tất cả');

  const loadProblems = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchProblems();
      setProblems(data);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách bài tập');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProblems();
  }, [userId, loadProblems]);

  const solvedCount = useMemo(
    () => problems.filter((problem) => problem.user_status === 'AC').length,
    [problems]
  );

  const filteredProblems = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return problems.filter((problem) => {
      const matchesDifficulty =
        difficultyFilter === 'Tất cả' || problem.difficulty === difficultyFilter;
      const matchesSearch =
        !keyword ||
        problem.title.toLowerCase().includes(keyword) ||
        String(problem.id).includes(keyword);
      return matchesDifficulty && matchesSearch;
    });
  }, [problems, search, difficultyFilter]);

  return (
    <main className="md-container">
      <div className="md-page-header">
        <div>
          <div className="md-eyebrow">
            <MdIcon name="menu_book" size={16} filled />
            <span>Luyện tập C++</span>
          </div>
          <h1 className="md-page-title">Danh sách bài tập</h1>
          <p className="md-page-subtitle">
            Chọn một bài tập bên dưới, viết mã nguồn C++ và nộp để hệ thống chấm tự động qua Judge0.
          </p>
        </div>

        <div className="md-header-stats">
          {isAuthenticated && (
            <span className="md-progress-chip">
              <MdIcon
                name="check_circle"
                size={18}
                filled
                style={{ color: 'var(--md-sys-color-ac)' }}
              />
              <span>
                Đã giải <strong>{solvedCount} / {problems.length}</strong> bài
              </span>
            </span>
          )}

          <div className="md-stat-pill">
            <MdIcon name="layers" size={20} style={{ color: 'var(--md-sys-color-primary)' }} />
            <span>Tổng bài tập</span>
            <strong>{problems.length}</strong>
          </div>
        </div>
      </div>

      <div className="md-toolbar">
        <div className="md-search-bar">
          <MdIcon
            name="search"
            size={20}
            style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
          />
          <input
            id="problem-search"
            name="problem-search"
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm bài tập theo tiêu đề hoặc mã số..."
            className="md-search-input"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="md-icon-btn"
              aria-label="Xóa từ khóa tìm kiếm"
            >
              <MdIcon name="close" size={18} />
            </button>
          )}
        </div>

        <div className="md-chip-group" role="group" aria-label="Lọc theo độ khó">
          {DIFFICULTY_FILTERS.map((level) => {
            const selected = difficultyFilter === level;
            return (
              <button
                key={level}
                type="button"
                aria-pressed={selected}
                onClick={() => setDifficultyFilter(level)}
                className={`md-filter-chip ${selected ? 'is-selected' : ''}`}
              >
                {selected && <MdIcon name="check" size={16} weight={600} />}
                <span>{level}</span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="md-alert md-alert-error md-alert-with-action" style={{ marginBottom: 20 }}>
          <div className="md-alert-main">
            <MdIcon name="error" size={20} filled />
            <div>
              <p style={{ fontWeight: 600 }}>Lỗi kết nối máy chủ</p>
              <p style={{ marginTop: 2, fontWeight: 400 }}>{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadProblems}
            disabled={loading}
            className="md-btn md-btn-outlined-neutral md-btn-sm"
          >
            <MdIcon name="refresh" size={16} />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      <div className="md-card" style={{ overflow: 'hidden' }}>
        <div className="md-table-wrap">
          <table className="md-table">
            <thead>
              <tr>
                <th className="col-status">Trạng thái</th>
                <th style={{ width: 64 }}>#</th>
                <th>Tiêu đề</th>
                <th>Độ khó</th>
                <th>Giới hạn thời gian</th>
                <th>Giới hạn bộ nhớ</th>
                <th>Bộ test</th>
                <th className="md-align-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [1, 2, 3, 4].map((row) => (
                  <tr key={row}>
                    <td colSpan={8}>
                      <div className="md-skeleton" style={{ height: 24 }} />
                    </td>
                  </tr>
                ))
              ) : filteredProblems.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    style={{
                      textAlign: 'center',
                      padding: '44px 20px',
                      color: 'var(--md-sys-color-on-surface-variant)',
                    }}
                  >
                    Không tìm thấy bài tập phù hợp.
                  </td>
                </tr>
              ) : (
                filteredProblems.map((problem) => (
                  <tr key={problem.id}>
                    <td className="col-status">
                      {problem.user_status === 'AC' ? (
                        <MdIcon
                          name="check_circle"
                          size={20}
                          filled
                          title="Đã giải (AC)"
                          style={{ color: 'var(--md-sys-color-ac)' }}
                        />
                      ) : problem.user_status === 'ATTEMPTED' ? (
                        <MdIcon
                          name="pending"
                          size={20}
                          title="Đã thử (chưa đạt AC)"
                          style={{ color: 'var(--md-sys-color-tle)' }}
                        />
                      ) : (
                        <span
                          style={{
                            color: 'var(--md-sys-color-outline-variant)',
                            fontSize: 13,
                          }}
                        >
                          —
                        </span>
                      )}
                    </td>
                    <td
                      className="md-mono"
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color: 'var(--md-sys-color-on-surface-variant)',
                      }}
                    >
                      #{problem.id}
                    </td>
                    <td>
                      <Link to={`/problems/${problem.id}`} className="md-problem-link">
                        {problem.title}
                      </Link>
                    </td>
                    <td>
                      <DifficultyBadge difficulty={problem.difficulty} />
                    </td>
                    <td>
                      <span className="md-meta-inline">
                        <MdIcon name="schedule" size={16} />
                        {Number(problem.time_limit).toFixed(2)} s
                      </span>
                    </td>
                    <td>
                      <span className="md-meta-inline">
                        <MdIcon name="memory" size={16} />
                        {formatMemoryLimit(problem.memory_limit)}
                      </span>
                    </td>
                    <td style={{ fontSize: 13, color: 'var(--md-sys-color-on-surface-variant)' }}>
                      {problem.sample_test_cases_count} mẫu / {problem.total_test_cases} tổng
                    </td>
                    <td className="md-align-right">
                      <Link
                        to={`/problems/${problem.id}`}
                        className="md-btn md-btn-tonal md-btn-sm"
                      >
                        <span>Làm bài</span>
                        <MdIcon name="arrow_forward" size={16} />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
