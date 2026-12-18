import { Fragment } from 'react';
import { VerdictBadge } from './StatusBadge.jsx';
import { MdIcon } from './MdIcon.jsx';
import { formatExecutionTime, formatMemoryUsage } from '../utils/format.js';
import { getVerdictMeta } from '../utils/verdict.js';

function getVerdictIconName(status) {
  if (status === 'AC') return 'check_circle';
  if (status === 'TLE') return 'schedule';
  if (status === 'CE') return 'warning';
  return 'cancel';
}

function getVerdictColorVar(status) {
  if (status === 'AC') return 'var(--md-sys-color-ac)';
  if (status === 'WA') return 'var(--md-sys-color-wa)';
  if (status === 'TLE') return 'var(--md-sys-color-tle)';
  if (status === 'CE') return 'var(--md-sys-color-ce)';
  if (status === 'RE') return 'var(--md-sys-color-re)';
  return 'var(--md-sys-color-on-surface-variant)';
}

function normalizeForDiff(value) {
  if (value === null || value === undefined) {
    return '';
  }
  return String(value).replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n+$/, '');
}

function SampleDiffBlock({ testCase, orderIndex }) {
  const expectedText = normalizeForDiff(testCase.expected_output);
  const actualText = normalizeForDiff(testCase.actual_output);
  const inputText = normalizeForDiff(testCase.input);
  const inputPreview = inputText.replace(/\n+/g, ' ↵ ');

  const expectedLines = expectedText.length > 0 ? expectedText.split('\n') : [];
  const actualLines = actualText.length > 0 ? actualText.split('\n') : [];
  const maxLines = Math.max(expectedLines.length, actualLines.length, 1);

  return (
    <div className="sample-diff-card">
      <div className="sample-diff-header">
        <span className="md-meta-inline" style={{ fontWeight: 600, fontSize: 12 }}>
          <MdIcon name="difference" size={16} style={{ color: 'var(--md-sys-color-wa)' }} />
          <span>So sánh sai khác — Test mẫu #{orderIndex}</span>
        </span>
        {inputPreview && (
          <span className="sample-diff-input-chip">
            Input:{' '}
            <code>{inputPreview.length > 60 ? `${inputPreview.slice(0, 60)}...` : inputPreview}</code>
          </span>
        )}
      </div>

      <div className="sample-diff-grid">
        <div className="sample-diff-col">
          <div className="sample-diff-col-title">Kết quả mong đợi</div>
          <div className="sample-diff-lines">
            {expectedLines.length === 0 ? (
              <div className="sample-diff-line sample-diff-empty">(trống)</div>
            ) : (
              Array.from({ length: maxLines }).map((_, idx) => {
                const exp = expectedLines[idx];
                const act = actualLines[idx];
                const hasLine = exp !== undefined;
                const isDiff =
                  (exp !== undefined) !== (act !== undefined) ||
                  (exp ?? '').trimEnd() !== (act ?? '').trimEnd();
                return (
                  <div
                    key={idx}
                    className={`sample-diff-line ${isDiff && hasLine ? 'is-expected-diff' : ''}`}
                  >
                    <span className="sample-diff-ln">{idx + 1}</span>
                    <span className="sample-diff-text">{hasLine ? exp : ''}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="sample-diff-col">
          <div className="sample-diff-col-title">Chương trình của bạn in ra</div>
          <div className="sample-diff-lines">
            {actualLines.length === 0 ? (
              <div className="sample-diff-line is-actual-diff sample-diff-empty">(trống)</div>
            ) : (
              Array.from({ length: maxLines }).map((_, idx) => {
                const exp = expectedLines[idx];
                const act = actualLines[idx];
                const hasLine = act !== undefined;
                const isDiff =
                  (exp !== undefined) !== (act !== undefined) ||
                  (exp ?? '').trimEnd() !== (act ?? '').trimEnd();
                return (
                  <div
                    key={idx}
                    className={`sample-diff-line ${isDiff ? 'is-actual-diff' : ''}`}
                  >
                    <span className="sample-diff-ln">{idx + 1}</span>
                    <span className="sample-diff-text">
                      {hasLine ? act : <em className="sample-diff-empty">(thiếu dòng)</em>}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SubmissionResultPanel({ submission, submitting, error }) {
  if (submitting) {
    return (
      <div className="verdict-banner md-verdict-judging">
        <div className="verdict-banner-left">
          <MdIcon name="progress_activity" size={26} className="md-spin" />
          <div>
            <div className="verdict-banner-title">Đang chấm bài trên Judge0...</div>
            <p className="verdict-banner-sub">
              Hệ thống đang biên dịch mã nguồn C++ và thực thi trên tất cả test cases.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="md-alert md-alert-error">
        <MdIcon name="error" size={20} filled />
        <div>
          <p style={{ fontWeight: 600 }}>Không thể chấm bài</p>
          <p style={{ marginTop: 2, fontWeight: 400 }}>{error}</p>
        </div>
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="md-empty-state" style={{ padding: '18px 14px' }}>
        <MdIcon name="fact_check" size={26} />
        <p style={{ marginTop: 6, fontWeight: 600, fontSize: 13.5, color: 'var(--md-sys-color-on-surface)' }}>
          Chưa có kết quả chấm bài
        </p>
        <p style={{ marginTop: 4, fontSize: 12.5 }}>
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
    <div className="result-stack">
      <div className={`verdict-banner ${meta.className}`}>
        <div className="verdict-banner-left">
          <MdIcon name={getVerdictIconName(submission.status)} size={24} filled />
          <div>
            <div className="verdict-banner-title">
              <span>{meta.viLabel}</span>
              <span className="md-mono" style={{ fontSize: 12, opacity: 0.75 }}>
                #{submission.id}
              </span>
            </div>
            <p className="verdict-banner-sub">
              Đạt {submission.passed_test_cases}/{submission.total_test_cases} test cases
            </p>
          </div>
        </div>

        <div className="verdict-metrics">
          <span className="verdict-metric-pill">
            <MdIcon name="schedule" size={15} />
            {formatExecutionTime(submission.execution_time)}
          </span>
          <span className="verdict-metric-pill">
            <MdIcon name="memory" size={15} />
            {formatMemoryUsage(submission.memory_used)}
          </span>
        </div>
      </div>

      {submission.compile_output && (
        <div className="compile-card">
          <div className="compile-card-header">
            <MdIcon name="warning" size={18} filled />
            <span>Chi tiết lỗi biên dịch (GCC)</span>
          </div>
          <pre className="compile-card-pre">{submission.compile_output}</pre>
        </div>
      )}

      {testResults.length > 0 && (
        <div className="md-card-outlined" style={{ overflow: 'hidden' }}>
          <div className="result-table-header">Chi tiết từng Test Case</div>
          <div className="md-table-wrap">
            <table className="md-table md-table-compact">
              <thead>
                <tr>
                  <th>Test</th>
                  <th>Loại</th>
                  <th>Kết quả</th>
                  <th>Thời gian</th>
                  <th>Bộ nhớ</th>
                  <th>Mô tả</th>
                </tr>
              </thead>
              <tbody>
                {testResults.map((tc, index) => {
                  const orderIndex = tc.order_index ?? index + 1;
                  const isSample = tc.is_sample === true;
                  const showSampleDiff =
                    isSample && tc.status === 'WA' && tc.expected_output !== undefined;

                  return (
                    <Fragment key={tc.test_case_id ?? index}>
                      <tr>
                        <td className="md-mono" style={{ fontWeight: 600 }}>
                          #{orderIndex}
                        </td>
                        <td>
                          <span
                            className={`md-badge ${isSample ? 'md-sample-tag' : 'md-hidden-tag'}`}
                          >
                            {isSample ? 'Mẫu' : 'Ẩn'}
                          </span>
                        </td>
                        <td>
                          <span className="md-meta-inline">
                            <MdIcon
                              name={getVerdictIconName(tc.status)}
                              size={18}
                              filled
                              style={{ color: getVerdictColorVar(tc.status) }}
                            />
                            <VerdictBadge status={tc.status} />
                          </span>
                        </td>
                        <td className="md-mono">{formatExecutionTime(tc.time)}</td>
                        <td className="md-mono">{formatMemoryUsage(tc.memory)}</td>
                        <td style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                          {!isSample && tc.status === 'WA'
                            ? 'Test ẩn — không hiển thị chi tiết dữ liệu'
                            : tc.judge0_status_description || '—'}
                        </td>
                      </tr>

                      {showSampleDiff && (
                        <tr className="sample-diff-row">
                          <td colSpan={6}>
                            <SampleDiffBlock testCase={tc} orderIndex={orderIndex} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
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
