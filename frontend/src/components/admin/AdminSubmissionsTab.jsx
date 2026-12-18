import { useCallback, useEffect, useState } from 'react';
import { adminDownloadSubmissionsCsv, adminFetchSubmissions } from '../../api/client.js';
import { VerdictBadge } from '../StatusBadge.jsx';
import { MdIcon } from '../MdIcon.jsx';
import { MdDialog } from '../MdDialog.jsx';
import { formatDateTime, formatExecutionTime, formatMemoryUsage } from '../../utils/format.js';

const STATUS_OPTIONS = ['', 'AC', 'WA', 'TLE', 'CE', 'RE', 'IE'];
const PAGE_SIZE = 20;

export function AdminSubmissionsTab({ problems }) {
  const [submissions, setSubmissions] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    total_pages: 1,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState(null);
  const [problemFilter, setProblemFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [inspectSubmission, setInspectSubmission] = useState(null);

  const loadSubmissions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await adminFetchSubmissions({
        problemId: problemFilter,
        status: statusFilter,
        page,
        limit: PAGE_SIZE,
      });
      setSubmissions(result.submissions);
      setPagination(result.pagination);
      if (result.pagination.page !== page) {
        setPage(result.pagination.page);
      }
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách bài nộp');
    } finally {
      setLoading(false);
    }
  }, [problemFilter, statusFilter, page]);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  function handleProblemFilterChange(value) {
    setProblemFilter(value);
    setPage(1);
  }

  function handleStatusFilterChange(value) {
    setStatusFilter(value);
    setPage(1);
  }

  async function handleExportCsv() {
    if (loading || exporting || totalItems === 0) {
      return;
    }
    try {
      setExporting(true);
      setError(null);
      await adminDownloadSubmissionsCsv({
        problemId: problemFilter,
        status: statusFilter,
      });
    } catch (err) {
      setError(err.message || 'Không thể xuất file CSV');
    } finally {
      setExporting(false);
    }
  }

  const totalItems = pagination.total ?? 0;
  const totalPages = Math.max(1, pagination.total_pages ?? 1);
  const currentPage = Math.min(Math.max(1, pagination.page ?? page), totalPages);
  const rangeStart = totalItems === 0 || submissions.length === 0 ? 0 : (currentPage - 1) * pagination.limit + 1;
  const rangeEnd = rangeStart === 0 ? 0 : rangeStart + submissions.length - 1;

  return (
    <div className="admin-section">
      <div className="md-card admin-filter-card">
        <div className="admin-filter-fields">
          <div className="md-field">
            <label htmlFor="admin-sub-problem-filter" className="md-field-label">
              Lọc theo bài tập
            </label>
            <select
              id="admin-sub-problem-filter"
              name="problem_filter"
              value={problemFilter}
              onChange={(event) => handleProblemFilterChange(event.target.value)}
              className="md-select"
            >
              <option value="">Tất cả bài tập</option>
              {problems.map((problem) => (
                <option key={problem.id} value={String(problem.id)}>
                  #{problem.id} — {problem.title}
                </option>
              ))}
            </select>
          </div>

          <div className="md-field">
            <label htmlFor="admin-sub-status-filter" className="md-field-label">
              Lọc theo trạng thái
            </label>
            <select
              id="admin-sub-status-filter"
              name="status_filter"
              value={statusFilter}
              onChange={(event) => handleStatusFilterChange(event.target.value)}
              className="md-select"
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status || 'ALL'} value={status}>
                  {status || 'Tất cả trạng thái'}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="admin-row-actions">
          <button
            type="button"
            disabled={loading || exporting || totalItems === 0}
            onClick={handleExportCsv}
            title="Xuất toàn bộ bản ghi khớp bộ lọc hiện tại ra file CSV"
            className="md-btn md-btn-tonal"
          >
            {exporting ? (
              <>
                <MdIcon name="progress_activity" size={18} className="md-spin" />
                <span>Đang xuất CSV...</span>
              </>
            ) : (
              <>
                <MdIcon name="download" size={18} />
                <span>Xuất CSV ({totalItems})</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={loadSubmissions}
            className="md-btn md-btn-outlined-neutral"
          >
            <MdIcon name="refresh" size={18} className={loading ? 'md-spin' : ''} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="md-alert md-alert-error">
          <MdIcon name="error" size={18} filled />
          <span>{error}</span>
        </div>
      )}

      <div className="md-card" style={{ overflow: 'hidden' }}>
        <div className="md-table-wrap">
          <table className="md-table md-table-compact">
            <thead>
              <tr>
                <th>#ID</th>
                <th>Sinh viên</th>
                <th>Bài tập</th>
                <th>Trạng thái</th>
                <th>Test đạt</th>
                <th>Thời gian</th>
                <th>Bộ nhớ</th>
                <th>Thời điểm nộp</th>
                <th className="md-align-right">Mã nguồn</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [1, 2, 3].map((row) => (
                  <tr key={row}>
                    <td colSpan={9}>
                      <div className="md-skeleton" style={{ height: 22 }} />
                    </td>
                  </tr>
                ))
              ) : submissions.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    style={{
                      textAlign: 'center',
                      padding: '40px 20px',
                      color: 'var(--md-sys-color-on-surface-variant)',
                    }}
                  >
                    Không có lượt nộp bài nào phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                submissions.map((sub) => (
                  <tr key={sub.id}>
                    <td
                      className="md-mono"
                      style={{ fontWeight: 600, color: 'var(--md-sys-color-on-surface-variant)' }}
                    >
                      #{sub.id}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{sub.student_name}</div>
                      {sub.username && (
                        <div
                          className="md-mono"
                          style={{ fontSize: 11, color: 'var(--md-sys-color-on-surface-variant)' }}
                        >
                          @{sub.username}
                        </div>
                      )}
                    </td>
                    <td style={{ fontWeight: 500 }}>
                      #{sub.problem_id} {sub.problem_title}
                    </td>
                    <td>
                      <VerdictBadge status={sub.status} />
                    </td>
                    <td className="md-mono">
                      {sub.passed_test_cases}/{sub.total_test_cases}
                    </td>
                    <td className="md-mono">{formatExecutionTime(sub.execution_time)}</td>
                    <td className="md-mono">{formatMemoryUsage(sub.memory_used)}</td>
                    <td style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                      {formatDateTime(sub.created_at)}
                    </td>
                    <td className="md-align-right">
                      <button
                        type="button"
                        onClick={() => setInspectSubmission(sub)}
                        className="md-btn md-btn-tonal md-btn-sm"
                      >
                        <MdIcon name="code" size={16} />
                        <span>Xem code</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="md-pagination" aria-label="Phân trang danh sách bài nộp">
          <span className="md-pagination-summary">
            {totalItems === 0 ? (
              <>Hiển thị 0 / tổng 0 lượt nộp</>
            ) : (
              <>
                Hiển thị <strong>{rangeStart}–{rangeEnd}</strong> / tổng{' '}
                <strong>{totalItems}</strong> lượt nộp
              </>
            )}
          </span>

          <div className="md-pagination-controls">
            <button
              type="button"
              disabled={loading || currentPage <= 1}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              className="md-btn md-btn-outlined-neutral md-btn-sm"
            >
              <MdIcon name="chevron_left" size={18} />
              <span>Trang trước</span>
            </button>

            <span className="md-pagination-page md-mono">
              Trang {currentPage} / {totalPages}
            </span>

            <button
              type="button"
              disabled={loading || totalItems === 0 || currentPage >= totalPages}
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
              className="md-btn md-btn-outlined-neutral md-btn-sm"
            >
              <span>Trang sau</span>
              <MdIcon name="chevron_right" size={18} />
            </button>
          </div>
        </div>
      </div>

      <MdDialog
        open={Boolean(inspectSubmission)}
        size="lg"
        title={
          inspectSubmission
            ? `${inspectSubmission.student_name} — ${inspectSubmission.problem_title}`
            : ''
        }
        subtitle={
          inspectSubmission
            ? `Bài nộp #${inspectSubmission.id} · ${inspectSubmission.passed_test_cases}/${inspectSubmission.total_test_cases} test · ${formatExecutionTime(inspectSubmission.execution_time)} · ${formatMemoryUsage(inspectSubmission.memory_used)}`
            : undefined
        }
        icon={<MdIcon name="code" size={22} />}
        headerExtra={
          inspectSubmission ? <VerdictBadge status={inspectSubmission.status} /> : null
        }
        onClose={() => setInspectSubmission(null)}
        actions={
          <button
            type="button"
            onClick={() => setInspectSubmission(null)}
            className="md-btn md-btn-filled"
          >
            Đóng
          </button>
        }
      >
        {inspectSubmission && (
          <div className="result-stack">
            <div>
              <div className="solve-section-title" style={{ marginBottom: 8 }}>
                Mã nguồn C++
              </div>
              <pre className="code-block-dark">{inspectSubmission.source_code}</pre>
            </div>

            {inspectSubmission.compile_output && (
              <div className="compile-card">
                <div className="compile-card-header">
                  <MdIcon name="warning" size={18} filled />
                  <span>Lỗi biên dịch (GCC)</span>
                </div>
                <pre className="compile-card-pre">{inspectSubmission.compile_output}</pre>
              </div>
            )}
          </div>
        )}
      </MdDialog>
    </div>
  );
}
