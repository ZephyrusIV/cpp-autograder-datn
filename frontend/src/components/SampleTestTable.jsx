import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export function SampleTestTable({ samples = [] }) {
  const [copiedId, setCopiedId] = useState(null);

  async function handleCopy(sample) {
    try {
      await navigator.clipboard.writeText(sample.input);
      setCopiedId(sample.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard API may be blocked in non-HTTPS environments
    }
  }

  if (samples.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-500">
        Bài tập này chưa có test mẫu.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {samples.map((sample, index) => (
        <div
          key={sample.id}
          className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3.5 py-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Ví dụ #{index + 1}
            </span>
            <button
              type="button"
              onClick={() => handleCopy(sample)}
              className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900"
            >
              {copiedId === sample.id ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Đã chép</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Chép Input</span>
                </>
              )}
            </button>
          </div>
          <div className="grid grid-cols-1 divide-y divide-slate-200 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <div className="p-3">
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Input
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap rounded bg-slate-900/5 p-2.5 text-xs text-slate-800">
                {sample.input.trimEnd()}
              </pre>
            </div>
            <div className="p-3">
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Output
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap rounded bg-slate-900/5 p-2.5 text-xs text-slate-800">
                {sample.expected_output.trimEnd()}
              </pre>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
