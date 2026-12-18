import { useCallback, useEffect, useRef, useState } from 'react';
import { adminFetchGradebook } from '../../api/client.js';
import { MdIcon } from '../MdIcon.jsx';
import { formatDateTime } from '../../utils/format.js';
import { exportGradebookToCsv } from '../../utils/csv.js';

function getScoreBadgeClass(score10) {
  if (score10 >= 8) return 'gradebook-score-high';
  if (score10 >= 5) return 'gradebook-score-mid';
  return 'gradebook-score-low';
}

export function AdminGradebookTab() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [students, setStudents] = useState([]);
  const [totalProblems, setTotalProblems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const requestSeqRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadGradebook = useCallback(async (queryText) => {
    const reqId = ++requestSeqRef.current;
    try {
      setLoading(true);
      setError(null);
      const data = await adminFetchGradebook({ q: queryText });
      if (reqId !== requestSeqRef.current) {
        return;
      }
      setStudents(Array.isArray(data?.students) ? data.students : []);
      setTotalProblems(Number(data?.total_problems) || 0);
    } catch (err) {
      if (reqId !== requestSeqRef.current) {
        return;
      }
      setError(err.message || 'Không thể tải bảng điểm sinh viên');
    } finally {
      if (reqId === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadGradebook(debouncedQuery);
  }, [debouncedQuery, loadGradebook]);

  return (
    <div className="admin-section">
      <div className="md-card admin-filter-card">
        <div className="md-search-bar gradebook-search-bar">
          <MdIcon
            name="search"
            size={20}
            style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
          />
          <input
            id="admin-gradebook-search"
            name="gradebook_search"
            type="text"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Tìm sinh viên theo họ tên hoặc @username..."
            className="md-search-input"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              className="md-icon-btn"
              aria-label="Xóa từ khóa tìm kiếm sinh viên"
            >
              <MdIcon name="close" size={18} />
            </button>
          )}
        </div>

        <div className="admin-row-actions">
          <button
            type="button"
            disabled={loading || students.length === 0}
            onClick={() => exportGradebookToCsv(students, totalProblems)}
            className="md-btn md-btn-tonal"
          >
            <MdIcon name="download" size={18} />
            <span>Xuất bảng điểm CSV ({students.length})</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => loadGradebook(debouncedQuery)}
            className="md-btn md-btn-outlined-neutral"
          >
            <MdIcon name="refresh" size={18} className={loading ? 'md-spin' : ''} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="md-alert md-alert-error md-alert-with-action">
          <div className="md-alert-main">
            <MdIcon name="error" size={18} filled />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => loadGradebook(debouncedQuery)}
            className="md-btn md-btn-outlined-neutral md-btn-sm"
          >
            <MdIcon name="refresh" size={16} />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      <div className="md-card" style={{ overflow: 'hidden' }}>
        <div className="result-table-header">
          Bảng điểm &amp; tiến độ sinh viên ({students.length} sinh viên · {totalProblems} bài tập)
        </div>

        <div className="md-table-wrap">
          <table className="md-table md-table-compact">
            <thead>
              <tr>
                <th style={{ width: 52 }}>#</th>
                <th>Sinh viên</th>
                <th style={{ minWidth: 210 }}>Tiến độ giải bài</th>
                <th style={{ textAlign: 'center' }}>Điểm (thang 10)</th>
                <th>Tỷ lệ AC</th>
                <th>Lần nộp gần nhất</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [1, 2, 3].map((row) => (
                  <tr key={row}>
                    <td colSpan={6}>
                      <div className="md-skeleton" style={{ height: 24 }} />
                    </td>
                  </tr>
                ))
              ) : students.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    style={{
                      textAlign: 'center',
                      padding: '40px 20px',
                      color: 'var(--md-sys-color-on-surface-variant)',
                    }}
                  >
                    {debouncedQuery
                      ? `Không tìm thấy sinh viên khớp từ khóa "${debouncedQuery}".`
                      : 'Chưa có tài khoản sinh viên nào trong hệ thống.'}
                  </td>
                </tr>
              ) : (
                students.map((student, index) => {
                  const solved = student.solved_count ?? 0;
                  const attempted = student.attempted_count ?? 0;
                  const percent =
                    totalProblems > 0
                      ? Math.min(100, Math.max(0, Math.round((solved / totalProblems) * 100)))
                      : 0;
                  const score10 = Number(student.score_10) || 0;

                  return (
                    <tr key={student.id}>
                      <td
                        className="md-mono"
                        style={{ fontWeight: 600, color: 'var(--md-sys-color-on-surface-variant)' }}
                      >
                        {index + 1}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{student.full_name}</div>
                        <div
                          className="md-mono"
                          style={{ fontSize: 11.5, color: 'var(--md-sys-color-on-surface-variant)' }}
                        >
                          @{student.username}
                        </div>
                      </td>
                      <td>
                        <div className="gradebook-progress-cell">
                          <div className="gradebook-progress-meta">
                            <span style={{ fontWeight: 600 }}>
                              {solved} / {totalProblems} bài
                            </span>
                            <span className="md-mono" style={{ fontSize: 11.5, opacity: 0.8 }}>
                              {percent}%
                              {attempted > 0 ? ` · ${attempted} đang thử` : ''}
                            </span>
                          </div>
                          <div className="problem-bar-track" aria-hidden="true">
                            {percent > 0 && (
                              <div className="problem-bar-fill" style={{ width: `${percent}%` }} />
                            )}
                          </div>
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={`gradebook-score-pill md-mono ${getScoreBadgeClass(score10)}`}>
                          {score10.toFixed(2)}
                        </span>
                      </td>
                      <td>
                        <div className="md-mono" style={{ fontWeight: 600 }}>
                          {student.ac_rate ?? 0}%
                        </div>
                        <div
                          style={{ fontSize: 11.5, color: 'var(--md-sys-color-on-surface-variant)' }}
                        >
                          {student.ac_submissions ?? 0}/{student.total_submissions ?? 0} lượt nộp
                        </div>
                      </td>
                      <td style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                        {student.last_submitted_at
                          ? formatDateTime(student.last_submitted_at)
                          : 'Chưa nộp bài'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
