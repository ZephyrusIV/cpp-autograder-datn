import { VerdictBadge } from './StatusBadge.jsx';
import { MdIcon } from './MdIcon.jsx';
import { formatDateTime, formatExecutionTime, formatMemoryUsage } from '../utils/format.js';

export function SubmissionHistory({
  submissions = [],
  loading = false,
  selectedId = null,
  loadingCodeId = null,
  onSelect,
  onLoadCode,
}) {
  if (loading) {
    return (
      <div className="history-list">
        {[1, 2, 3].map((item) => (
          <div key={item} className="md-skeleton" style={{ height: 68 }} />
        ))}
      </div>
    );
  }

  if (submissions.length === 0) {
    return (
      <div className="md-empty-state">
        <MdIcon name="history" size={32} />
        <p style={{ marginTop: 10, fontWeight: 600, color: 'var(--md-sys-color-on-surface)' }}>
          Chưa có lần nộp bài nào
        </p>
        <p style={{ marginTop: 4, fontSize: 12 }}>
          Các lần nộp gần nhất cho bài tập này sẽ hiển thị tại đây.
        </p>
      </div>
    );
  }

  return (
    <div className="history-list">
      {submissions.map((sub) => {
        const isSelected = selectedId === sub.id;
        const isLoadingThis = loadingCodeId === sub.id;

        return (
          <div
            key={sub.id}
            onClick={() => onSelect?.(sub)}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.target !== event.currentTarget) {
                return;
              }
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelect?.(sub);
              }
            }}
            className={`history-item ${isSelected ? 'is-selected' : ''}`}
          >
            <div className="history-item-top">
              <div className="history-item-meta">
                <span className="md-mono" style={{ fontSize: 12, fontWeight: 600 }}>
                  #{sub.id}
                </span>
                <VerdictBadge status={sub.status} />
                <span style={{ fontSize: 12, fontWeight: 500 }}>
                  {sub.passed_test_cases}/{sub.total_test_cases} test
                </span>
              </div>
              <span style={{ fontSize: 11, color: 'var(--md-sys-color-on-surface-variant)' }}>
                {formatDateTime(sub.created_at)}
              </span>
            </div>

            <div className="history-item-bottom">
              <div className="history-item-meta">
                <span className="md-meta-inline" style={{ fontSize: 12 }}>
                  <MdIcon name="schedule" size={15} />
                  {formatExecutionTime(sub.execution_time)}
                </span>
                <span className="md-meta-inline" style={{ fontSize: 12 }}>
                  <MdIcon name="memory" size={15} />
                  {formatMemoryUsage(sub.memory_used)}
                </span>
              </div>

              {onLoadCode && (
                <button
                  type="button"
                  disabled={Boolean(loadingCodeId)}
                  onClick={(event) => {
                    event.stopPropagation();
                    onLoadCode(sub.id);
                  }}
                  className="md-btn md-btn-text md-btn-sm"
                >
                  {isLoadingThis ? (
                    <>
                      <MdIcon name="progress_activity" size={15} className="md-spin" />
                      <span>Đang nạp...</span>
                    </>
                  ) : (
                    <>
                      <MdIcon name="code" size={16} />
                      <span>Nạp code</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
