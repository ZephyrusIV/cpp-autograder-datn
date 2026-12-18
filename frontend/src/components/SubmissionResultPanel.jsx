import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  Loader2,
  TerminalSquare,
  XCircle,
} from 'lucide-react';
import { VerdictBadge } from './StatusBadge.jsx';
import { formatExecutionTime, formatMemoryUsage } from '../utils/format.js';
import { getVerdictMeta } from '../utils/verdict.js';

function VerdictIcon({ status, className }) {
  if (status === 'AC') {
    return <CheckCircle2 className={className} />;
  }
  if (status === 'TLE') {
    return <Clock className={className} />;
  }
  if (status === 'CE') {
    return <AlertTriangle className={className} />;
  }
  return <XCircle className={className} />;
}

export function SubmissionResultPanel({ submission, submitting, error }) {
  if (submitting) {
    return (
      <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-6">
        <div className="flex items-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
          <div>
            <h3 className="text-sm font-semibold text-indigo-950">
              Đang chấm bài trên Judge0...
            </h3>
            <p className="mt-0.5 text-xs text-indigo-700">
              Hệ thống đang biên dịch mã nguồn C++ và thực thi song song trên tất cả test cases.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800">
        <div className="flex items-start gap-2.5">
          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <p className="font-semibold">Không thể chấm bài</p>
            <p className="mt-1 text-xs text-rose-700">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
        <TerminalSquare className="mx-auto mb-2 h-7 w-7 text-slate-400" />
        <p className="text-sm font-medium text-slate-700">Chưa có kết quả chấm bài</p>
        <p className="mt-1 text-xs text-slate-500">
          Viết lời giải C++ trong khung soạn thảo và nhấn <strong>Nộp bài</strong> để xem kết quả chi tiết.
        </p>
      </div>
    );
  }

  const meta = getVerdictMeta(submission.status);
  const testResults = Array.isArray(submission.test_case_results)
    ? submission.test_case_results
    : [];

  return (
    <div className="space-y-4">
      <div className={`rounded-xl border p-4 ${meta.bannerClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <VerdictIcon status={submission.status} className={`h-6 w-6 shrink-0 ${meta.accentClass}`} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold">{meta.viLabel}</span>
                <span className="font-mono text-xs opacity-75">#{submission.id}</span>
              </div>
              <p className="text-xs opacity-80">
                Đạt {submission.passed_test_cases}/{submission.total_test_cases} test cases
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/80 px-2.5 py-1.5 text-slate-800 shadow-xs">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              {formatExecutionTime(submission.execution_time)}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/80 px-2.5 py-1.5 text-slate-800 shadow-xs">
              <Cpu className="h-3.5 w-3.5 text-slate-500" />
              {formatMemoryUsage(submission.memory_used)}
            </span>
          </div>
        </div>
      </div>

      {submission.compile_output && (
        <div className="overflow-hidden rounded-xl border border-purple-200 bg-slate-950 shadow-xs">
          <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-purple-300">
            <AlertTriangle className="h-4 w-4" />
            Chi tiết lỗi biên dịch (GCC)
          </div>
          <pre className="max-h-56 overflow-auto p-3.5 text-xs leading-relaxed text-rose-200">
            {submission.compile_output}
          </pre>
        </div>
      )}

      {testResults.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Chi tiết từng Test Case
            </h4>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Test</th>
                  <th className="px-4 py-2.5 font-semibold">Loại</th>
                  <th className="px-4 py-2.5 font-semibold">Kết quả</th>
                  <th className="px-4 py-2.5 font-semibold">Thời gian</th>
                  <th className="px-4 py-2.5 font-semibold">Bộ nhớ</th>
                  <th className="px-4 py-2.5 font-semibold">Mô tả</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {testResults.map((tc, index) => {
                  const isPass = tc.status === 'AC';
                  return (
                    <tr key={tc.test_case_id ?? index} className="hover:bg-slate-50/80">
                      <td className="px-4 py-2.5 font-mono font-semibold text-slate-700">
                        #{tc.order_index ?? index + 1}
                      </td>
                      <td className="px-4 py-2.5">
                        {tc.is_sample === true ? (
                          <span className="rounded bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700">
                            Mẫu
                          </span>
                        ) : (
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            Ẩn
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1.5">
                          {isPass ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <XCircle className="h-4 w-4 text-rose-500" />
                          )}
                          <VerdictBadge status={tc.status} />
                        </div>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-700">
                        {formatExecutionTime(tc.time)}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-700">
                        {formatMemoryUsage(tc.memory)}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {tc.judge0_status_description || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
