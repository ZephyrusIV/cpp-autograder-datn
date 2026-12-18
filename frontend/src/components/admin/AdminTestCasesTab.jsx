import { useCallback, useEffect, useRef, useState } from 'react';
import {
  adminCreateTestCaseManual,
  adminDeleteTestCase,
  adminFetchTestCases,
  adminUploadTestCaseFiles,
} from '../../api/client.js';
import { MdIcon } from '../MdIcon.jsx';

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
    <div className="admin-section">
      <div className="md-card admin-filter-card">
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>Quản lý bộ Test Case</h2>
          <p style={{ marginTop: 2, fontSize: 13, color: 'var(--md-sys-color-on-surface-variant)' }}>
            Xem cả test mẫu và test ẩn; thêm bằng form nhập tay hoặc upload cặp file .txt.
          </p>
        </div>

        <div className="md-field" style={{ minWidth: 280 }}>
          <label htmlFor="admin-tc-problem-select" className="md-field-label">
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
            className="md-select"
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
          className={`md-alert ${
            feedback.type === 'success' ? 'md-alert-success' : 'md-alert-error'
          }`}
        >
          <MdIcon name={feedback.type === 'success' ? 'check_circle' : 'error'} size={18} filled />
          <span>{feedback.text}</span>
        </div>
      )}

      <form onSubmit={handleAddTestCase} className="md-card" style={{ padding: '20px 24px' }}>
        <div className="admin-section-bar" style={{ marginBottom: 18 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600 }}>Thêm Test Case mới</h3>

          <div className="md-segmented" role="group" aria-label="Chế độ thêm test case">
            <button
              type="button"
              onClick={() => setMode('upload')}
              className={`md-segmented-btn ${mode === 'upload' ? 'is-active' : ''}`}
            >
              <MdIcon name="upload_file" size={16} />
              <span>Upload file .txt</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('manual')}
              className={`md-segmented-btn ${mode === 'manual' ? 'is-active' : ''}`}
            >
              <MdIcon name="keyboard" size={16} />
              <span>Nhập tay</span>
            </button>
          </div>
        </div>

        {mode === 'upload' ? (
          <div className="admin-two-col">
            <div className="md-field">
              <label htmlFor="admin-tc-input-file" className="md-field-label">
                File Input (.txt)
              </label>
              <input
                ref={inputFileRef}
                id="admin-tc-input-file"
                name="input_file"
                type="file"
                accept=".txt,text/plain"
                onChange={(event) => setInputFile(event.target.files?.[0] || null)}
                className="md-file-input"
              />
            </div>

            <div className="md-field">
              <label htmlFor="admin-tc-output-file" className="md-field-label">
                File Expected Output (.txt)
              </label>
              <input
                ref={outputFileRef}
                id="admin-tc-output-file"
                name="output_file"
                type="file"
                accept=".txt,text/plain"
                onChange={(event) => setOutputFile(event.target.files?.[0] || null)}
                className="md-file-input"
              />
            </div>
          </div>
        ) : (
          <div className="admin-two-col">
            <div className="md-field">
              <label htmlFor="admin-tc-manual-input" className="md-field-label">
                Input
              </label>
              <textarea
                id="admin-tc-manual-input"
                name="input"
                rows={4}
                value={manualInput}
                onChange={(event) => setManualInput(event.target.value)}
                placeholder="Nhập dữ liệu đầu vào..."
                className="md-textarea md-mono"
              />
            </div>

            <div className="md-field">
              <label htmlFor="admin-tc-manual-output" className="md-field-label">
                Expected Output
              </label>
              <textarea
                id="admin-tc-manual-output"
                name="expected_output"
                rows={4}
                value={manualOutput}
                onChange={(event) => setManualOutput(event.target.value)}
                placeholder="Nhập kết quả mong đợi..."
                className="md-textarea md-mono"
              />
            </div>
          </div>
        )}

        <div className="admin-form-footer">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20 }}>
            <label htmlFor="admin-tc-is-sample" className="md-checkbox-row">
              <input
                id="admin-tc-is-sample"
                name="is_sample"
                type="checkbox"
                checked={isSample}
                onChange={(event) => setIsSample(event.target.checked)}
                className="md-checkbox"
              />
              <span>
                Hiển thị công khai cho sinh viên (Test mẫu — <code>is_sample</code>)
              </span>
            </label>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <label htmlFor="admin-tc-order" className="md-field-label">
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
                className="md-input"
                style={{ width: 108, minHeight: 36, padding: '6px 10px' }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || !activeProblemId}
            className="md-btn md-btn-filled"
          >
            {saving && <MdIcon name="progress_activity" size={16} className="md-spin" />}
            <span>{mode === 'upload' ? 'Upload Test Case (.txt)' : 'Thêm Test Case'}</span>
          </button>
        </div>
      </form>

      <div className="md-card" style={{ overflow: 'hidden' }}>
        <div className="result-table-header">Danh sách Test Cases ({testCases.length})</div>

        <div className="md-table-wrap">
          <table className="md-table md-table-compact md-align-top">
            <thead>
              <tr>
                <th style={{ width: 64 }}>STT</th>
                <th style={{ width: 112 }}>Phân loại</th>
                <th>Input</th>
                <th>Expected Output</th>
                <th className="md-align-right" style={{ width: 100 }}>
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [1, 2].map((row) => (
                  <tr key={row}>
                    <td colSpan={5}>
                      <div className="md-skeleton" style={{ height: 34 }} />
                    </td>
                  </tr>
                ))
              ) : testCases.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    style={{
                      textAlign: 'center',
                      padding: '40px 20px',
                      color: 'var(--md-sys-color-on-surface-variant)',
                    }}
                  >
                    Bài tập này chưa có test case nào.
                  </td>
                </tr>
              ) : (
                testCases.map((tc) => (
                  <tr key={tc.id}>
                    <td className="md-mono" style={{ fontWeight: 600 }}>
                      #{tc.order_index}
                    </td>
                    <td>
                      <span
                        className={`md-badge md-badge-pill ${
                          tc.is_sample ? 'md-sample-tag' : 'md-hidden-tag'
                        }`}
                      >
                        <MdIcon name={tc.is_sample ? 'visibility' : 'visibility_off'} size={14} />
                        <span>{tc.is_sample ? 'Mẫu' : 'Ẩn'}</span>
                      </span>
                    </td>
                    <td>
                      <pre className="admin-tc-preview">{formatTestPreview(tc.input)}</pre>
                    </td>
                    <td>
                      <pre className="admin-tc-preview">{formatTestPreview(tc.expected_output)}</pre>
                    </td>
                    <td className="md-align-right">
                      <button
                        type="button"
                        disabled={deletingId === tc.id}
                        onClick={() => handleDelete(tc.id)}
                        className="md-btn md-btn-danger-tonal md-btn-sm"
                      >
                        <MdIcon name="delete" size={16} />
                        <span>Xóa</span>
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
