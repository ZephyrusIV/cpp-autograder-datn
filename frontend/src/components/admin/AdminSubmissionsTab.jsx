import { useCallback, useEffect, useState } from 'react';
import { Code2, RefreshCw, X } from 'lucide-react';
import { adminFetchSubmissions } from '../../api/client.js';
import { VerdictBadge } from '../StatusBadge.jsx';
import { formatDateTime, formatExecutionTime, formatMemoryUsage } from '../../utils/format.js';

const STATUS_OPTIONS = ['', 'AC', 'WA', 'TLE', 'CE', 'RE', 'IE'];

export function AdminSubmissionsTab({ problems }) {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [problemFilter, setProblemFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [inspectSubmission, setInspectSubmission] = useState(null);

  const loadSubmissions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const list = await adminFetchSubmissions({
        problemId: problemFilter,
        status: statusFilter,
        limit: 100,
      });
      setSubmissions(list);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách bài nộp');
    } finally {
      setLoading(false);
    }
  }, [problemFilter, statusFilter]);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-end sm:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="admin-sub-problem-filter" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Lọc theo bài tập
            </label>
            <select
              id="admin-sub-problem-filter"
              name="problem_filter"
              value={problemFilter}
              onChange={(event) => setProblemFilter(event.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
            >
              <option value="">Tất cả bài tập</option>
              {problems.map((problem) => (
                <option key={problem.id} value={String(problem.id)}>
                  #{problem.id} — {problem.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="admin-sub-status-filter" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Lọc theo trạng thái
            </label>
            <select
              id="admin-sub-status-filter"
              name="status_filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status || 'ALL'} value={status}>
                  {status || 'Tất cả trạng thái'}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={loadSubmissions}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">#ID</th>
                <th className="px-4 py-3 font-semibold">Sinh viên</th>
                <th className="px-4 py-3 font-semibold">Bài tập</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 font-semibold">Test đạt</th>
                <th className="px-4 py-3 font-semibold">Thời gian</th>
                <th className="px-4 py-3 font-semibold">Bộ nhớ</th>
                <th className="px-4 py-3 font-semibold">Thời điểm nộp</th>
                <th className="px-4 py-3 text-right font-semibold">Mã nguồn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                [1, 2, 3].map((row) => (
                  <tr key={row}>
                    <td colSpan={9} className="px-4 py-4">
                      <div className="h-5 animate-pulse rounded bg-slate-100" />
                    </td>
                  </tr>
                ))
              ) : submissions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-sm text-slate-500">
                    Không có lượt nộp bài nào phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                submissions.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono font-semibold text-slate-500">#{sub.id}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{sub.student_name}</div>
                      {sub.username && (
                        <div className="font-mono text-[11px] text-slate-500">@{sub.username}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      #{sub.problem_id} {sub.problem_title}
                    </td>
                    <td className="px-4 py-3">
                      <VerdictBadge status={sub.status} />
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">
                      {sub.passed_test_cases}/{sub.total_test_cases}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">
                      {formatExecutionTime(sub.execution_time)}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">
                      {formatMemoryUsage(sub.memory_used)}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatDateTime(sub.created_at)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setInspectSubmission(sub)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                      >
                        <Code2 className="h-3.5 w-3.5" />
                        Xem code
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {inspectSubmission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-slate-500">
                  #{inspectSubmission.id}
                </span>
                <VerdictBadge status={inspectSubmission.status} />
                <span className="text-sm font-bold text-slate-900">
                  {inspectSubmission.student_name} — {inspectSubmission.problem_title}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setInspectSubmission(null)}
                className="cursor-pointer rounded p-1 text-slate-500 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[70vh] space-y-4 overflow-y-auto p-5">
              <div>
                <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Mã nguồn C++
                </h4>
                <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs leading-relaxed text-slate-100">
                  {inspectSubmission.source_code}
                </pre>
              </div>

              {inspectSubmission.compile_output && (
                <div>
                  <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-purple-700">
                    Lỗi biên dịch (GCC)
                  </h4>
                  <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs text-rose-200">
                    {inspectSubmission.compile_output}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
