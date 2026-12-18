import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Clock,
  Cpu,
  History,
  Loader2,
  RotateCcw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  fetchProblemById,
  fetchSubmissionsByProblem,
  submitSolution,
} from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { DifficultyBadge } from '../components/StatusBadge.jsx';
import { SampleTestTable } from '../components/SampleTestTable.jsx';
import { SubmissionHistory } from '../components/SubmissionHistory.jsx';
import { SubmissionResultPanel } from '../components/SubmissionResultPanel.jsx';
import { formatMemoryLimit } from '../utils/format.js';

const DEFAULT_CPP_TEMPLATE = `#include <iostream>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // Viết lời giải C++ của bạn tại đây

    return 0;
}
`;

function getDraftStorageKey(userId, problemId) {
  return `cpp_autograder_draft_${userId ?? 'guest'}_${problemId}`;
}

export function ProblemSolvePage() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const userId = user?.id ?? null;

  const [problem, setProblem] = useState(null);
  const [loadingProblem, setLoadingProblem] = useState(true);
  const [problemError, setProblemError] = useState(null);

  const [activeTab, setActiveTab] = useState('statement');
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const [code, setCode] = useState(() => {
    try {
      return localStorage.getItem(getDraftStorageKey(userId, id)) || DEFAULT_CPP_TEMPLATE;
    } catch {
      return DEFAULT_CPP_TEMPLATE;
    }
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [activeSubmission, setActiveSubmission] = useState(null);

  const loadHistory = useCallback(async (problemId, authenticated) => {
    if (!authenticated) {
      setHistory([]);
      setLoadingHistory(false);
      return;
    }

    try {
      setLoadingHistory(true);
      const list = await fetchSubmissionsByProblem(problemId, 20);
      setHistory(list);
    } catch {
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadProblem() {
      try {
        setLoadingProblem(true);
        setProblemError(null);
        const detail = await fetchProblemById(id);
        if (active) {
          setProblem(detail);
        }
      } catch (err) {
        if (active) {
          setProblemError(err.message || 'Không thể tải chi tiết bài tập');
        }
      } finally {
        if (active) {
          setLoadingProblem(false);
        }
      }
    }

    setActiveTab('statement');
    loadProblem();

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(getDraftStorageKey(userId, id));
      setCode(saved || DEFAULT_CPP_TEMPLATE);
    } catch {
      setCode(DEFAULT_CPP_TEMPLATE);
    }

    setActiveSubmission(null);
    setSubmitError(null);
    loadHistory(id, isAuthenticated);
  }, [id, userId, isAuthenticated, loadHistory]);

  function handleCodeChange(value) {
    const nextCode = value ?? '';
    setCode(nextCode);
    try {
      localStorage.setItem(getDraftStorageKey(userId, id), nextCode);
    } catch {
      // Ignore storage quota errors
    }
  }

  function handleResetCode() {
    handleCodeChange(DEFAULT_CPP_TEMPLATE);
  }

  async function handleSubmit() {
    if (!code.trim() || submitting) {
      return;
    }
    try {
      setSubmitting(true);
      setSubmitError(null);
      const result = await submitSolution({
        problemId: id,
        sourceCode: code,
      });
      setActiveSubmission(result);
      await loadHistory(id, isAuthenticated);
    } catch (err) {
      setSubmitError(err.message || 'Có lỗi xảy ra khi gửi bài');
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingProblem) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="space-y-4">
          <div className="h-8 w-64 animate-pulse rounded bg-slate-200" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="h-[520px] animate-pulse rounded-xl bg-slate-200 lg:col-span-5" />
            <div className="h-[520px] animate-pulse rounded-xl bg-slate-200 lg:col-span-7" />
          </div>
        </div>
      </main>
    );
  }

  if (problemError || !problem) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-6 text-rose-900">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <h2 className="text-base font-bold">Không tìm thấy bài tập</h2>
              <p className="mt-1 text-sm text-rose-700">{problemError || 'Bài tập không tồn tại.'}</p>
              <Link
                to="/"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Quay lại danh sách bài tập
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const hiddenCount = Math.max(
    0,
    (problem.total_test_cases || 0) - (problem.sample_test_cases?.length || 0)
  );

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Danh sách bài
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-semibold text-slate-400">#{problem.id}</span>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              {problem.title}
            </h1>
            <DifficultyBadge difficulty={problem.difficulty} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 shadow-xs">
            <Clock className="h-3.5 w-3.5 text-indigo-500" />
            Time: {Number(problem.time_limit).toFixed(2)} s
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 shadow-xs">
            <Cpu className="h-3.5 w-3.5 text-indigo-500" />
            Memory: {formatMemoryLimit(problem.memory_limit)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-5">
          <div className="flex border-b border-slate-200 bg-slate-50 px-2 pt-2">
            <button
              type="button"
              onClick={() => setActiveTab('statement')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-t-lg px-4 py-2.5 text-xs font-semibold transition ${
                activeTab === 'statement'
                  ? 'border-x border-t border-slate-200 bg-white text-indigo-600'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Đề bài
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-t-lg px-4 py-2.5 text-xs font-semibold transition ${
                activeTab === 'history'
                  ? 'border-x border-t border-slate-200 bg-white text-indigo-600'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              Lịch sử nộp bài
              <span className="rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                {history.length}
              </span>
            </button>
          </div>

          <div className="max-h-[calc(100vh-13rem)] overflow-y-auto p-5">
            {activeTab === 'statement' ? (
              <div className="space-y-6">
                <div>
                  <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Mô tả bài toán
                  </h2>
                  <div className="whitespace-pre-line text-sm leading-relaxed text-slate-800">
                    {problem.description}
                  </div>
                </div>

                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Input / Output mẫu
                    </h2>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      {problem.sample_test_cases?.length || 0} mẫu · {hiddenCount} test ẩn
                    </span>
                  </div>
                  <SampleTestTable samples={problem.sample_test_cases} />
                </div>
              </div>
            ) : !isAuthenticated ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
                <History className="mb-2 h-8 w-8 text-slate-400" />
                <p className="text-sm font-medium text-slate-700">
                  Đăng nhập để lưu và xem lại lịch sử nộp bài của bạn.
                </p>
                <Link
                  to="/login"
                  className="mt-4 inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                >
                  Đăng nhập ngay
                </Link>
              </div>
            ) : (
              <SubmissionHistory
                submissions={history}
                loading={loadingHistory}
                selectedId={activeSubmission?.id ?? null}
                onSelect={(submission) => setActiveSubmission(submission)}
                onLoadCode={(sourceCode) => handleCodeChange(sourceCode)}
              />
            )}
          </div>
        </section>

        <section className="space-y-4 lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-900 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-slate-800 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-400">
                  C++ (GCC 9.2.0)
                </span>
                <span className="hidden text-xs text-slate-400 sm:inline">main.cpp</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetCode}
                  disabled={submitting}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Đặt lại code mẫu
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting || !code.trim()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Đang chấm...
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      Nộp bài
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="h-[380px] w-full">
              <Editor
                height="100%"
                defaultLanguage="cpp"
                language="cpp"
                theme="vs-dark"
                value={code}
                onChange={handleCodeChange}
                options={{
                  fontSize: 14,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 4,
                  padding: { top: 12, bottom: 12 },
                }}
              />
            </div>
          </div>

          <SubmissionResultPanel
            submission={activeSubmission}
            submitting={submitting}
            error={submitError}
          />
        </section>
      </div>
    </main>
  );
}
