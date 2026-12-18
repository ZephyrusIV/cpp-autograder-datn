import { Clock, Cpu, FileCode2, History } from 'lucide-react';
import { VerdictBadge } from './StatusBadge.jsx';
import { formatDateTime, formatExecutionTime, formatMemoryUsage } from '../utils/format.js';

export function SubmissionHistory({
  submissions = [],
  loading = false,
  selectedId = null,
  onSelect,
  onLoadCode,
}) {
  if (loading) {
    return (
      <div className="space-y-2.5">
        {[1, 2, 3].map((item) => (
          <div key={item} className="h-16 animate-pulse rounded-lg bg-slate-100" />
        ))}
      </div>
    );
  }

  if (submissions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center">
        <History className="mb-2 h-8 w-8 text-slate-400" />
        <p className="text-sm font-medium text-slate-700">Chưa có lần nộp bài nào</p>
        <p className="mt-1 text-xs text-slate-500">
          Các lần nộp gần nhất cho bài tập này sẽ hiển thị tại đây.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {submissions.map((sub) => {
        const isSelected = selectedId === sub.id;
        return (
          <div
            key={sub.id}
            onClick={() => onSelect?.(sub)}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelect?.(sub);
              }
            }}
            className={`cursor-pointer rounded-lg border p-3 transition ${
              isSelected
                ? 'border-indigo-400 bg-indigo-50/50 ring-1 ring-indigo-300'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-slate-500">#{sub.id}</span>
                <VerdictBadge status={sub.status} />
                <span className="text-xs font-medium text-slate-600">
                  {sub.passed_test_cases}/{sub.total_test_cases} test
                </span>
              </div>
              <span className="text-[11px] text-slate-500">{formatDateTime(sub.created_at)}</span>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {formatExecutionTime(sub.execution_time)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Cpu className="h-3.5 w-3.5 text-slate-400" />
                  {formatMemoryUsage(sub.memory_used)}
                </span>
              </div>

              {sub.source_code && onLoadCode && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onLoadCode(sub.source_code);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-100/70 hover:text-indigo-800"
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  Nạp code
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
