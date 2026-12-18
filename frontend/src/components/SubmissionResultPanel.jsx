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

export function SubmissionResultPanel({ submission, submitting, error }) {
  if (submitting) {
    return (
      <div className="verdict-banner md-verdict-judging">
        <div className="verdict-banner-left">
          <MdIcon name="progress_activity" size={26} className="md-spin" />
          <div>
            <div className="verdict-banner-title">Đang chấm bài trên Judge0...</div>
            <p className="verdict-banner-sub">
              Hệ thống đang biên dịch mã nguồn C++ và thực thi song song trên tất cả test cases.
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
      <div className="md-card md-empty-state">
        <MdIcon name="terminal" size={32} />
        <p style={{ marginTop: 10, fontWeight: 600, color: 'var(--md-sys-color-on-surface)' }}>
          Chưa có kết quả chấm bài
        </p>
        <p style={{ marginTop: 4, fontSize: 13 }}>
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
          <MdIcon name={getVerdictIconName(submission.status)} size={28} filled />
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
        <div className="md-card" style={{ overflow: 'hidden' }}>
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
                  const isPass = tc.status === 'AC';
                  return (
                    <tr key={tc.test_case_id ?? index}>
                      <td className="md-mono" style={{ fontWeight: 600 }}>
                        #{tc.order_index ?? index + 1}
                      </td>
                      <td>
                        <span
                          className={`md-badge ${
                            tc.is_sample === true ? 'md-sample-tag' : 'md-hidden-tag'
                          }`}
                        >
                          {tc.is_sample === true ? 'Mẫu' : 'Ẩn'}
                        </span>
                      </td>
                      <td>
                        <span className="md-meta-inline">
                          <MdIcon
                            name={isPass ? 'check_circle' : 'cancel'}
                            size={18}
                            filled
                            style={{
                              color: isPass
                                ? 'var(--md-sys-color-ac)'
                                : 'var(--md-sys-color-wa)',
                            }}
                          />
                          <VerdictBadge status={tc.status} />
                        </span>
                      </td>
                      <td className="md-mono">{formatExecutionTime(tc.time)}</td>
                      <td className="md-mono">{formatMemoryUsage(tc.memory)}</td>
                      <td style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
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
