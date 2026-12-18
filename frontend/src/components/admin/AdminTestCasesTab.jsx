import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  FileUp,
  Keyboard,
  Loader2,
  Trash2,
} from 'lucide-react';
import {
  adminCreateTestCaseManual,
  adminDeleteTestCase,
  adminFetchTestCases,
  adminUploadTestCaseFiles,
} from '../../api/client.js';

const PREVIEW_MAX_LENGTH = 200;

function formatTestPreview(text) {
  const value = String(text ?? '');
  if (value.length <= PREVIEW_MAX_LENGTH) {
    return value;
  }
  return `${value.slice(0, PREVIEW_MAX_LENGTH)}... (tổng ${value.length.toLocaleString('vi-VN')} ký tự)`;
}

export function AdminTestCasesTab({
  problems,
  selectedProblemId,
  onSelectProblemId,
  onProblemsChanged,
}) {
  const [testCases, setTestCases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState('upload');
  const [isSample, setIsSample] = useState(false);
  const [orderIndex, setOrderIndex] = useState('');

  const [manualInput, setManualInput] = useState('');
  const [manualOutput, setManualOutput] = useState('');

  const [inputFile, setInputFile] = useState(null);
  const [outputFile, setOutputFile] = useState(null);
  const inputFileRef = useRef(null);
  const outputFileRef = useRef(null);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const activeProblemId = selectedProblemId || (problems[0]?.id ? String(problems[0].id) : '');

  const loadTestCases = useCallback(async (problemId) => {
    if (!problemId) {
      setTestCases([]);
      return;
    }
    try {
      setLoading(true);
      const list = await adminFetchTestCases(problemId);
      setTestCases(list);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Không thể tải danh sách test case' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedProblemId && problems[0]?.id) {
      onSelectProblemId(String(problems[0].id));
    }
  }, [problems, selectedProblemId, onSelectProblemId]);

  useEffect(() => {
    loadTestCases(activeProblemId);
  }, [activeProblemId, loadTestCases]);

  async function handleAddTestCase(event) {
    event.preventDefault();
    if (!activeProblemId) {
      setFeedback({ type: 'error', text: 'Vui lòng chọn bài tập trước.' });
      return;
    }

    try {
      setSaving(true);
      setFeedback(null);

      if (mode === 'upload') {
        if (!inputFile || !outputFile) {
          setFeedback({ type: 'error', text: 'Vui lòng chọn đủ cả 2 file .txt (Input và Output).' });
          return;
        }
        await adminUploadTestCaseFiles(activeProblemId, {
          inputFile,
          outputFile,
          isSample,
          orderIndex,
        });
        setInputFile(null);
        setOutputFile(null);
        if (inputFileRef.current) inputFileRef.current.value = '';
        if (outputFileRef.current) outputFileRef.current.value = '';
      } else {
        if (!manualOutput.trim()) {
          setFeedback({ type: 'error', text: 'Vui lòng nhập Expected Output.' });
          return;
        }
        await adminCreateTestCaseManual(activeProblemId, {
          input: manualInput,
          expectedOutput: manualOutput,
          isSample,
          orderIndex,
        });
        setManualInput('');
        setManualOutput('');
      }

      setOrderIndex('');
      setFeedback({ type: 'success', text: 'Đã thêm test case thành công.' });
      await loadTestCases(activeProblemId);
      await onProblemsChanged();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Không thể thêm test case' });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(testCaseId) {
    try {
      setDeletingId(testCaseId);
      setFeedback(null);
      await adminDeleteTestCase(testCaseId);
      setFeedback({ type: 'success', text: `Đã xóa test case #${testCaseId}.` });
      await loadTestCases(activeProblemId);
      await onProblemsChanged();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Không thể xóa test case' });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">Quản lý bộ Test Case</h2>
          <p className="text-xs text-slate-500">
            Xem cả test mẫu và test ẩn; thêm bằng form nhập tay hoặc upload cặp file `.txt`.
          </p>
        </div>

        <div className="min-w-[260px]">
          <label htmlFor="admin-tc-problem-select" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Bài tập đang chọn
          </label>
          <select
            id="admin-tc-problem-select"
            name="problem_id"
            value={activeProblemId}
            onChange={(event) => {
              setFeedback(null);
              onSelectProblemId(event.target.value);
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
          >
            {problems.map((problem) => (
              <option key={problem.id} value={String(problem.id)}>
                #{problem.id} — {problem.title} ({problem.total_test_cases} test)
              </option>
            ))}
          </select>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <form
        onSubmit={handleAddTestCase}
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900">Thêm Test Case mới</h3>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode('upload')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'upload'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileUp className="h-3.5 w-3.5" />
              Upload file .txt
            </button>
            <button
              type="button"
              onClick={() => setMode('manual')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'manual'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Keyboard className="h-3.5 w-3.5" />
              Nhập tay
            </button>
          </div>
        </div>

        {mode === 'upload' ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="admin-tc-input-file" className="mb-1.5 block text-xs font-semibold text-slate-700">
                File Input (.txt)
              </label>
              <input
                ref={inputFileRef}
                id="admin-tc-input-file"
                name="input_file"
                type="file"
                accept=".txt,text/plain"
                onChange={(event) => setInputFile(event.target.files?.[0] || null)}
                className="block w-full cursor-pointer rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-indigo-700"
              />
            </div>

            <div>
              <label htmlFor="admin-tc-output-file" className="mb-1.5 block text-xs font-semibold text-slate-700">
                File Expected Output (.txt)
              </label>
              <input
                ref={outputFileRef}
                id="admin-tc-output-file"
                name="output_file"
                type="file"
                accept=".txt,text/plain"
                onChange={(event) => setOutputFile(event.target.files?.[0] || null)}
                className="block w-full cursor-pointer rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-indigo-700"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="admin-tc-manual-input" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Input
              </label>
              <textarea
                id="admin-tc-manual-input"
                name="input"
                rows={4}
                value={manualInput}
                onChange={(event) => setManualInput(event.target.value)}
                placeholder="Nhập dữ liệu đầu vào..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-tc-manual-output" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Expected Output
              </label>
              <textarea
                id="admin-tc-manual-output"
                name="expected_output"
                rows={4}
                value={manualOutput}
                onChange={(event) => setManualOutput(event.target.value)}
                placeholder="Nhập kết quả mong đợi..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
              />
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-5">
            <label htmlFor="admin-tc-is-sample" className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                id="admin-tc-is-sample"
                name="is_sample"
                type="checkbox"
                checked={isSample}
                onChange={(event) => setIsSample(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Hiển thị công khai cho sinh viên (Test mẫu — <code>is_sample</code>)
            </label>

            <div className="flex items-center gap-2">
              <label htmlFor="admin-tc-order" className="text-xs font-medium text-slate-600">
                Thứ tự (tùy chọn):
              </label>
              <input
                id="admin-tc-order"
                name="order_index"
                type="number"
                min="1"
                value={orderIndex}
                onChange={(event) => setOrderIndex(event.target.value)}
                placeholder="Tự động"
                className="w-24 rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || !activeProblemId}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {mode === 'upload' ? 'Upload Test Case (.txt)' : 'Thêm Test Case'}
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            Danh sách Test Cases ({testCases.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="w-16 px-4 py-2.5 font-semibold">STT</th>
                <th className="w-28 px-4 py-2.5 font-semibold">Phân loại</th>
                <th className="px-4 py-2.5 font-semibold">Input</th>
                <th className="px-4 py-2.5 font-semibold">Expected Output</th>
                <th className="w-24 px-4 py-2.5 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                [1, 2].map((row) => (
                  <tr key={row}>
                    <td colSpan={5} className="px-4 py-4">
                      <div className="h-8 animate-pulse rounded bg-slate-100" />
                    </td>
                  </tr>
                ))
              ) : testCases.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">
                    Bài tập này chưa có test case nào.
                  </td>
                </tr>
              ) : (
                testCases.map((tc) => (
                  <tr key={tc.id} className="align-top hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono font-semibold text-slate-600">
                      #{tc.order_index}
                    </td>
                    <td className="px-4 py-3">
                      {tc.is_sample ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
                          <Eye className="h-3 w-3" />
                          Mẫu
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                          <EyeOff className="h-3 w-3" />
                          Ẩn
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <pre className="max-h-24 max-w-md overflow-auto whitespace-pre-wrap break-all rounded bg-slate-900/5 p-2 text-[11px] text-slate-800">
                        {formatTestPreview(tc.input)}
                      </pre>
                    </td>
                    <td className="px-4 py-3">
                      <pre className="max-h-24 max-w-md overflow-auto whitespace-pre-wrap break-all rounded bg-slate-900/5 p-2 text-[11px] text-slate-800">
                        {formatTestPreview(tc.expected_output)}
                      </pre>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={deletingId === tc.id}
                        onClick={() => handleDelete(tc.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
