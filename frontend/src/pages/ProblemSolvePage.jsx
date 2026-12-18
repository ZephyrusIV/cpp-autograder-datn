import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  fetchProblemById,
  fetchSubmissionById,
  fetchSubmissionsByProblem,
  runCustomCode,
  submitSolution,
} from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { DifficultyBadge, VerdictBadge } from '../components/StatusBadge.jsx';
import { SampleTestTable } from '../components/SampleTestTable.jsx';
import { SubmissionHistory } from '../components/SubmissionHistory.jsx';
import { SubmissionResultPanel } from '../components/SubmissionResultPanel.jsx';
import { MarkdownRenderer } from '../components/MarkdownRenderer.jsx';
import { MdDialog } from '../components/MdDialog.jsx';
import { MdIcon } from '../components/MdIcon.jsx';
import { formatExecutionTime, formatMemoryLimit, formatMemoryUsage } from '../utils/format.js';
import { getVerdictMeta } from '../utils/verdict.js';

const DEFAULT_CPP_TEMPLATE = `#include <iostream>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // Viết lời giải C++ của bạn tại đây

    return 0;
}
`;

const SPLIT_STORAGE_KEY = 'cpp_autograder_split_ratio';
const DEFAULT_SPLIT_RATIO = 42;
const MIN_SPLIT_RATIO = 28;
const MAX_SPLIT_RATIO = 62;

const CONSOLE_HEIGHT_STORAGE_KEY = 'cpp_autograder_console_height';
const DEFAULT_CONSOLE_HEIGHT = 250;
const MIN_CONSOLE_HEIGHT = 180;
const MAX_CONSOLE_RATIO = 0.62;

function getDraftStorageKey(userId, problemId) {
  return `cpp_autograder_draft_${userId ?? 'guest'}_${problemId}`;
}

function getInitialSplitRatio() {
  try {
    const saved = Number(localStorage.getItem(SPLIT_STORAGE_KEY));
    if (Number.isFinite(saved) && saved >= MIN_SPLIT_RATIO && saved <= MAX_SPLIT_RATIO) {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_SPLIT_RATIO;
}

function getInitialConsoleHeight() {
  try {
    const saved = Number(localStorage.getItem(CONSOLE_HEIGHT_STORAGE_KEY));
    if (Number.isFinite(saved) && saved >= MIN_CONSOLE_HEIGHT && saved <= 700) {
      return Math.round(saved);
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_CONSOLE_HEIGHT;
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
  const [loadingCodeId, setLoadingCodeId] = useState(null);
  const [editorNotice, setEditorNotice] = useState(null);

  const [code, setCode] = useState(() => {
    try {
      return localStorage.getItem(getDraftStorageKey(userId, id)) || DEFAULT_CPP_TEMPLATE;
    } catch {
      return DEFAULT_CPP_TEMPLATE;
    }
  });

  const [splitRatio, setSplitRatio] = useState(getInitialSplitRatio);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const splitRatioRef = useRef(splitRatio);
  const solveGridRef = useRef(null);

  const [consoleHeight, setConsoleHeight] = useState(getInitialConsoleHeight);
  const [isDraggingConsole, setIsDraggingConsole] = useState(false);
  const consoleHeightRef = useRef(consoleHeight);
  const solveRightColRef = useRef(null);

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(true);
  const [consoleTab, setConsoleTab] = useState('run');

  const [customInput, setCustomInput] = useState('');
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState(null);
  const [runResult, setRunResult] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [activeSubmission, setActiveSubmission] = useState(null);

  const busyRef = useRef({ running: false, submitting: false });
  const hasProblemRef = useRef(false);
  const confirmResetOpenRef = useRef(false);
  const runActionRef = useRef(null);
  const submitActionRef = useRef(null);
  const noticeTimerRef = useRef(null);

  useEffect(() => {
    busyRef.current = { running, submitting };
  }, [running, submitting]);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
      document.body.classList.remove('is-resizing', 'is-resizing-row');
    };
  }, []);

  const showEditorNotice = useCallback((type, text) => {
    setEditorNotice({ type, text });
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = setTimeout(() => {
      setEditorNotice(null);
    }, 3500);
  }, []);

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

    setActiveTab('statement');
    setConsoleTab('run');
    setCustomInput('');
    setRunResult(null);
    setRunError(null);
    setEditorNotice(null);

    async function loadProblem() {
      try {
        setLoadingProblem(true);
        setProblemError(null);
        const detail = await fetchProblemById(id);
        if (active) {
          setProblem(detail);
          setCustomInput(detail.sample_test_cases?.[0]?.input ?? '');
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
    setRunResult(null);
    setRunError(null);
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

  function handleRequestResetCode() {
    if (code === DEFAULT_CPP_TEMPLATE) {
      return;
    }
    setConfirmResetOpen(true);
  }

  function handleConfirmResetCode() {
    handleCodeChange(DEFAULT_CPP_TEMPLATE);
    setConfirmResetOpen(false);
  }

  function handleUseFirstSampleInput() {
    setCustomInput(problem?.sample_test_cases?.[0]?.input ?? '');
  }

  function handleSelectConsoleTab(tab) {
    setConsoleTab(tab);
    if (!consoleOpen) {
      setConsoleOpen(true);
    }
  }

  function persistSplitRatio(nextRatio) {
    splitRatioRef.current = nextRatio;
    setSplitRatio(nextRatio);
    try {
      localStorage.setItem(SPLIT_STORAGE_KEY, String(nextRatio));
    } catch {
      // Ignore storage errors
    }
  }

  function handleResizerPointerDown(event) {
    if (!solveGridRef.current) {
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDraggingSplit(true);
    document.body.classList.add('is-resizing');
  }

  function handleResizerPointerMove(event) {
    if (!isDraggingSplit || !solveGridRef.current) {
      return;
    }
    const rect = solveGridRef.current.getBoundingClientRect();
    if (rect.width <= 0) {
      return;
    }
    const rawPercent = ((event.clientX - rect.left) / rect.width) * 100;
    const clamped = Math.min(Math.max(Number(rawPercent.toFixed(1)), MIN_SPLIT_RATIO), MAX_SPLIT_RATIO);
    splitRatioRef.current = clamped;
    setSplitRatio(clamped);
  }

  function handleResizerPointerUp(event) {
    if (!isDraggingSplit) {
      return;
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsDraggingSplit(false);
    document.body.classList.remove('is-resizing');
    persistSplitRatio(splitRatioRef.current);
  }

  function handleResizerDoubleClick() {
    persistSplitRatio(DEFAULT_SPLIT_RATIO);
  }

  function persistConsoleHeight(nextHeight) {
    consoleHeightRef.current = nextHeight;
    setConsoleHeight(nextHeight);
    try {
      localStorage.setItem(CONSOLE_HEIGHT_STORAGE_KEY, String(nextHeight));
    } catch {
      // Ignore storage errors
    }
  }

  function handleConsoleResizerPointerDown(event) {
    if (!solveRightColRef.current) {
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDraggingConsole(true);
    document.body.classList.add('is-resizing-row');
  }

  function handleConsoleResizerPointerMove(event) {
    if (!isDraggingConsole || !solveRightColRef.current) {
      return;
    }
    const rect = solveRightColRef.current.getBoundingClientRect();
    if (rect.height <= 0) {
      return;
    }
    const maxHeight = Math.max(MIN_CONSOLE_HEIGHT, Math.round(rect.height * MAX_CONSOLE_RATIO));
    const rawHeight = Math.round(rect.bottom - event.clientY);
    const clamped = Math.min(Math.max(rawHeight, MIN_CONSOLE_HEIGHT), maxHeight);
    consoleHeightRef.current = clamped;
    setConsoleHeight(clamped);
  }

  function handleConsoleResizerPointerUp(event) {
    if (!isDraggingConsole) {
      return;
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsDraggingConsole(false);
    document.body.classList.remove('is-resizing-row');
    persistConsoleHeight(consoleHeightRef.current);
  }

  function handleConsoleResizerDoubleClick() {
    persistConsoleHeight(DEFAULT_CONSOLE_HEIGHT);
  }

  async function handleRunCustom() {
    if (!code.trim() || busyRef.current.running || busyRef.current.submitting) {
      return;
    }
    busyRef.current.running = true;
    setConsoleOpen(true);
    setConsoleTab('run');
    try {
      setRunning(true);
      setRunError(null);
      const result = await runCustomCode({
        sourceCode: code,
        stdin: customInput,
      });
      setRunResult(result);
    } catch (err) {
      setRunError(err.message || 'Không thể chạy thử mã nguồn');
      setRunResult(null);
    } finally {
      busyRef.current.running = false;
      setRunning(false);
    }
  }

  async function handleSubmit() {
    if (!code.trim() || busyRef.current.submitting || busyRef.current.running) {
      return;
    }
    busyRef.current.submitting = true;
    setConsoleOpen(true);
    setConsoleTab('result');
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
      busyRef.current.submitting = false;
      setSubmitting(false);
    }
  }

  hasProblemRef.current = Boolean(problem);
  confirmResetOpenRef.current = confirmResetOpen;
  runActionRef.current = handleRunCustom;
  submitActionRef.current = handleSubmit;

  useEffect(() => {
    function handleWindowKeyDown(event) {
      if (event.repeat || event.altKey || confirmResetOpenRef.current) {
        return;
      }
      if (!(event.ctrlKey || event.metaKey) || event.key !== 'Enter') {
        return;
      }
      if (event.target instanceof Element && event.target.closest('.monaco-editor')) {
        return;
      }
      if (!hasProblemRef.current) {
        return;
      }

      event.preventDefault();

      if (busyRef.current.running || busyRef.current.submitting) {
        return;
      }

      if (event.shiftKey) {
        submitActionRef.current?.();
      } else {
        runActionRef.current?.();
      }
    }

    window.addEventListener('keydown', handleWindowKeyDown);
    return () => {
      window.removeEventListener('keydown', handleWindowKeyDown);
    };
  }, []);

  function handleEditorMount(editor, monaco) {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      if (confirmResetOpenRef.current || busyRef.current.running || busyRef.current.submitting) {
        return;
      }
      runActionRef.current?.();
    });

    editor.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter,
      () => {
        if (confirmResetOpenRef.current || busyRef.current.running || busyRef.current.submitting) {
          return;
        }
        submitActionRef.current?.();
      }
    );
  }

  async function handleLoadSubmissionCode(submissionId) {
    if (loadingCodeId) {
      return;
    }
    try {
      setLoadingCodeId(submissionId);
      const detail = await fetchSubmissionById(submissionId);
      if (typeof detail?.source_code === 'string') {
        handleCodeChange(detail.source_code);
        showEditorNotice('success', `Đã nạp mã nguồn lần nộp #${submissionId} vào trình soạn thảo.`);
      }
    } catch (err) {
      showEditorNotice('error', err.message || `Không thể tải mã nguồn lần nộp #${submissionId}`);
    } finally {
      setLoadingCodeId(null);
    }
  }

  if (loadingProblem) {
    return (
      <main className="solve-workspace">
        <div className="md-skeleton" style={{ height: 34, width: 280, marginBottom: 12 }} />
        <div className="solve-grid" style={{ '--split-left': `${splitRatio}%` }}>
          <div className="md-skeleton" style={{ height: '100%', borderRadius: 16 }} />
          <div className="solve-resizer" aria-hidden="true" />
          <div className="md-skeleton" style={{ height: '100%', borderRadius: 16 }} />
        </div>
      </main>
    );
  }

  if (problemError || !problem) {
    return (
      <main className="auth-page">
        <div className="md-card-xl auth-card" style={{ textAlign: 'center' }}>
          <div className="auth-icon-circle auth-icon-circle-danger">
            <MdIcon name="error" size={28} filled />
          </div>
          <h1 className="auth-title">Không tìm thấy bài tập</h1>
          <p className="auth-subtitle" style={{ marginTop: 8 }}>
            {problemError || 'Bài tập không tồn tại.'}
          </p>
          <div style={{ marginTop: 22 }}>
            <Link to="/" className="md-btn md-btn-filled">
              <MdIcon name="arrow_back" size={18} />
              <span>Quay lại danh sách bài tập</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const hiddenCount = Math.max(
    0,
    (problem.total_test_cases || 0) - (problem.sample_test_cases?.length || 0)
  );
  const runMeta = runResult ? getVerdictMeta(runResult.status) : null;

  return (
    <main className="solve-workspace">
      <div className="solve-topbar">
        <div className="solve-title-group">
          <Link to="/" className="md-btn md-btn-outlined-neutral md-btn-sm">
            <MdIcon name="arrow_back" size={16} />
            <span>Danh sách bài</span>
          </Link>
          <span className="solve-problem-id">#{problem.id}</span>
          <h1 className="solve-problem-title">{problem.title}</h1>
          <DifficultyBadge difficulty={problem.difficulty} />
        </div>

        <div className="solve-limits">
          <span className="md-info-chip">
            <MdIcon name="schedule" size={16} style={{ color: 'var(--md-sys-color-primary)' }} />
            <span>Time: {Number(problem.time_limit).toFixed(2)} s</span>
          </span>
          <span className="md-info-chip">
            <MdIcon name="memory" size={16} style={{ color: 'var(--md-sys-color-primary)' }} />
            <span>Memory: {formatMemoryLimit(problem.memory_limit)}</span>
          </span>
        </div>
      </div>

      <div
        ref={solveGridRef}
        className="solve-grid"
        style={{ '--split-left': `${splitRatio}%` }}
      >
        <section className="md-card solve-left-panel">
          <div className="md-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'statement'}
              onClick={() => setActiveTab('statement')}
              className={`md-tab ${activeTab === 'statement' ? 'is-active' : ''}`}
            >
              <MdIcon name="menu_book" size={18} filled={activeTab === 'statement'} />
              <span>Đề bài</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'history'}
              onClick={() => setActiveTab('history')}
              className={`md-tab ${activeTab === 'history' ? 'is-active' : ''}`}
            >
              <MdIcon name="history" size={18} />
              <span>Lịch sử nộp bài</span>
              <span className="md-tab-count">{history.length}</span>
            </button>
          </div>

          <div className="solve-left-body">
            {activeTab === 'statement' ? (
              <div>
                <div className="solve-section">
                  <div className="solve-section-header">
                    <h2 className="solve-section-title">Mô tả bài toán</h2>
                  </div>
                  <MarkdownRenderer content={problem.description} />
                </div>

                <div className="solve-section">
                  <div className="solve-section-header">
                    <h2 className="solve-section-title">Input / Output mẫu</h2>
                    <span className="md-meta-inline" style={{ fontSize: 12 }}>
                      <MdIcon
                        name="verified_user"
                        size={16}
                        filled
                        style={{ color: 'var(--md-sys-color-ac)' }}
                      />
                      <span>
                        {problem.sample_test_cases?.length || 0} mẫu · {hiddenCount} test ẩn
                      </span>
                    </span>
                  </div>
                  <SampleTestTable samples={problem.sample_test_cases} />
                </div>
              </div>
            ) : !isAuthenticated ? (
              <div className="md-empty-state">
                <MdIcon name="history" size={32} />
                <p
                  style={{
                    marginTop: 10,
                    fontWeight: 500,
                    color: 'var(--md-sys-color-on-surface)',
                  }}
                >
                  Đăng nhập để lưu và xem lại lịch sử nộp bài của bạn.
                </p>
                <div style={{ marginTop: 16 }}>
                  <Link
                    to="/login"
                    state={{ from: `/problems/${id}` }}
                    className="md-btn md-btn-filled md-btn-sm"
                  >
                    <MdIcon name="login" size={16} />
                    <span>Đăng nhập ngay</span>
                  </Link>
                </div>
              </div>
            ) : (
              <SubmissionHistory
                submissions={history}
                loading={loadingHistory}
                selectedId={activeSubmission?.id ?? null}
                loadingCodeId={loadingCodeId}
                onSelect={(submission) => {
                  setActiveSubmission(submission);
                  setConsoleOpen(true);
                  setConsoleTab('result');
                }}
                onLoadCode={handleLoadSubmissionCode}
              />
            )}
          </div>
        </section>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Kéo để thay đổi kích thước cột đề bài và trình soạn thảo"
          title="Kéo để chỉnh độ rộng · Nhấp đúp để đặt lại mặc định"
          className={`solve-resizer ${isDraggingSplit ? 'is-dragging' : ''}`}
          onPointerDown={handleResizerPointerDown}
          onPointerMove={handleResizerPointerMove}
          onPointerUp={handleResizerPointerUp}
          onPointerCancel={handleResizerPointerUp}
          onDoubleClick={handleResizerDoubleClick}
        >
          <span className="solve-resizer-grip" />
        </div>

        <section
          ref={solveRightColRef}
          className="solve-right-col"
          style={{ '--console-height': `${consoleHeight}px` }}
        >
          {editorNotice && (
            <div
              className={`md-alert ${
                editorNotice.type === 'success' ? 'md-alert-success' : 'md-alert-error'
              }`}
              style={{ padding: '6px 12px', fontSize: 12.5, flexShrink: 0 }}
            >
              <MdIcon
                name={editorNotice.type === 'success' ? 'check_circle' : 'error'}
                size={16}
                filled
              />
              <span>{editorNotice.text}</span>
            </div>
          )}

          <div className="editor-shell">
            <div className="editor-toolbar">
              <div className="editor-lang-group">
                <span className="editor-lang-badge">C++ (GCC 9.2.0)</span>
                <span className="editor-filename">main.cpp</span>
              </div>

              <div className="editor-actions">
                <button
                  type="button"
                  onClick={handleRequestResetCode}
                  disabled={submitting || running || code === DEFAULT_CPP_TEMPLATE}
                  className="md-btn md-btn-dark-outlined md-btn-sm"
                >
                  <MdIcon name="restart_alt" size={16} />
                  <span>Đặt lại code mẫu</span>
                </button>
                <button
                  type="button"
                  onClick={handleRunCustom}
                  disabled={running || submitting || !code.trim()}
                  title="Chạy thử với Input tùy chỉnh (Ctrl + Enter)"
                  className="md-btn md-btn-tonal md-btn-sm"
                >
                  {running ? (
                    <>
                      <MdIcon name="progress_activity" size={16} className="md-spin" />
                      <span>Đang chạy...</span>
                    </>
                  ) : (
                    <>
                      <MdIcon name="play_arrow" size={16} filled />
                      <span>Chạy thử</span>
                      <kbd className="md-kbd">Ctrl+↵</kbd>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting || running || !code.trim()}
                  title="Nộp bài chấm toàn bộ test (Ctrl + Shift + Enter)"
                  className="md-btn md-btn-filled md-btn-sm"
                >
                  {submitting ? (
                    <>
                      <MdIcon name="progress_activity" size={16} className="md-spin" />
                      <span>Đang chấm...</span>
                    </>
                  ) : (
                    <>
                      <MdIcon name="send" size={16} />
                      <span>Nộp bài</span>
                      <kbd className="md-kbd md-kbd-on-primary">Ctrl+Shift+↵</kbd>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="editor-canvas">
              <Editor
                height="100%"
                defaultLanguage="cpp"
                language="cpp"
                theme="vs-dark"
                value={code}
                onChange={handleCodeChange}
                onMount={handleEditorMount}
                options={{
                  fontSize: 14,
                  fontFamily: "'JetBrains Mono', Consolas, monospace",
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 4,
                  padding: { top: 12, bottom: 12 },
                }}
              />
            </div>
          </div>

          {consoleOpen && (
            <div
              role="separator"
              aria-orientation="horizontal"
              aria-label="Kéo để thay đổi chiều cao khung Console"
              title="Kéo để chỉnh chiều cao Console · Nhấp đúp để đặt lại mặc định"
              className={`solve-console-resizer ${isDraggingConsole ? 'is-dragging' : ''}`}
              onPointerDown={handleConsoleResizerPointerDown}
              onPointerMove={handleConsoleResizerPointerMove}
              onPointerUp={handleConsoleResizerPointerUp}
              onPointerCancel={handleConsoleResizerPointerUp}
              onDoubleClick={handleConsoleResizerDoubleClick}
            >
              <span className="solve-console-resizer-grip" />
            </div>
          )}

          <div className={`md-card solve-console-card ${consoleOpen ? '' : 'is-collapsed'}`}>
            <div className="solve-console-header">
              <div className="md-tabs solve-console-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={consoleOpen && consoleTab === 'run'}
                  onClick={() => handleSelectConsoleTab('run')}
                  className={`md-tab ${consoleOpen && consoleTab === 'run' ? 'is-active' : ''}`}
                >
                  <MdIcon name="terminal" size={17} />
                  <span>Chạy thử</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={consoleOpen && consoleTab === 'result'}
                  onClick={() => handleSelectConsoleTab('result')}
                  className={`md-tab ${consoleOpen && consoleTab === 'result' ? 'is-active' : ''}`}
                >
                  <MdIcon
                    name="fact_check"
                    size={17}
                    filled={consoleOpen && consoleTab === 'result'}
                  />
                  <span>Kết quả chấm</span>
                  {activeSubmission && <VerdictBadge status={activeSubmission.status} />}
                </button>
              </div>

              <div className="solve-console-controls">
                {consoleOpen && consoleTab === 'run' && problem.sample_test_cases?.length > 0 && (
                  <button
                    type="button"
                    onClick={handleUseFirstSampleInput}
                    disabled={running}
                    className="md-btn md-btn-text md-btn-sm"
                  >
                    <MdIcon name="content_paste" size={15} />
                    <span>Dùng ví dụ #1</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setConsoleOpen((open) => !open)}
                  className="md-icon-btn"
                  aria-expanded={consoleOpen}
                  aria-label={consoleOpen ? 'Thu gọn Console' : 'Mở rộng Console'}
                  title={consoleOpen ? 'Thu gọn Console' : 'Mở rộng Console'}
                >
                  <MdIcon name={consoleOpen ? 'expand_more' : 'expand_less'} size={20} />
                </button>
              </div>
            </div>

            {consoleOpen && (
              <div className="solve-console-body">
                {consoleTab === 'run' ? (
                  <div className="custom-run-grid">
                    <div className="custom-run-field">
                      <label htmlFor="custom-stdin" className="md-field-label">
                        Input tùy chỉnh (stdin)
                      </label>
                      <textarea
                        id="custom-stdin"
                        name="custom_stdin"
                        value={customInput}
                        onChange={(event) => setCustomInput(event.target.value)}
                        placeholder="Nhập dữ liệu đầu vào để chạy thử..."
                        className="md-textarea md-mono custom-run-textarea"
                      />
                    </div>

                    <div className="custom-run-field">
                      <span className="md-field-label">Kết quả chạy thử (stdout / stderr)</span>
                      <div className="custom-run-output">
                        {running ? (
                          <div className="md-meta-inline">
                            <MdIcon name="progress_activity" size={16} className="md-spin" />
                            <span>Đang biên dịch và thực thi với Input tùy chỉnh...</span>
                          </div>
                        ) : runError ? (
                          <div style={{ color: 'var(--md-sys-color-wa)' }}>{runError}</div>
                        ) : runResult ? (
                          <>
                            <div className="custom-run-meta">
                              <span className={`md-badge ${runMeta.className}`}>
                                {runResult.status === 'AC' ? 'Chạy thành công' : runMeta.viLabel}
                              </span>
                              <span className="md-meta-inline" style={{ fontSize: 11.5 }}>
                                <span>{formatExecutionTime(runResult.time)}</span>
                                <span>·</span>
                                <span>{formatMemoryUsage(runResult.memory)}</span>
                              </span>
                            </div>

                            {runResult.compile_output ? (
                              <pre style={{ color: 'var(--md-sys-color-ce)' }}>
                                {runResult.compile_output}
                              </pre>
                            ) : (
                              <>
                                <pre>
                                  {runResult.stdout !== null && runResult.stdout !== ''
                                    ? runResult.stdout
                                    : '(Không có dữ liệu stdout)'}
                                </pre>
                                {runResult.stderr && (
                                  <pre className="custom-run-stderr">stderr: {runResult.stderr}</pre>
                                )}
                                {runResult.message && (
                                  <pre className="custom-run-stderr">{runResult.message}</pre>
                                )}
                              </>
                            )}
                          </>
                        ) : (
                          <span style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                            Nhấn <strong>Chạy thử</strong> (hoặc <code>Ctrl + Enter</code>) để kiểm tra
                            đầu ra nhanh mà không lưu vào lịch sử nộp bài.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <SubmissionResultPanel
                    submission={activeSubmission}
                    submitting={submitting}
                    error={submitError}
                  />
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      <MdDialog
        open={confirmResetOpen}
        size="sm"
        title="Đặt lại code mẫu?"
        subtitle="Mã nguồn hiện tại trong trình soạn thảo sẽ bị ghi đè bằng khung code C++ mặc định."
        icon={<MdIcon name="restart_alt" size={22} />}
        onClose={() => setConfirmResetOpen(false)}
        actions={
          <>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="md-btn md-btn-text md-btn-sm"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirmResetCode}
              className="md-btn md-btn-danger md-btn-sm"
            >
              <MdIcon name="restart_alt" size={16} />
              <span>Đặt lại</span>
            </button>
          </>
        }
      >
        <p style={{ fontSize: 13.5, color: 'var(--md-sys-color-on-surface-variant)' }}>
          Thao tác này sẽ thay thế bản nháp hiện tại của bài <strong>#{problem.id} {problem.title}</strong>.
          Các lần đã nộp trước đó trong tab Lịch sử nộp bài vẫn được giữ nguyên.
        </p>
      </MdDialog>
    </main>
  );
}

export default ProblemSolvePage;
