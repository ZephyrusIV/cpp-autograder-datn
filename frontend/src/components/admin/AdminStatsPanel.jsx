import { useState } from 'react';
import { MdIcon } from '../MdIcon.jsx';

const BASE_STATUS_SEGMENTS = [
  { key: 'AC', label: 'Accepted (AC)', colorVar: 'var(--md-sys-color-ac)' },
  { key: 'WA', label: 'Wrong Answer (WA)', colorVar: 'var(--md-sys-color-wa)' },
  { key: 'TLE', label: 'Time Limit (TLE)', colorVar: 'var(--md-sys-color-tle)' },
  { key: 'CE', label: 'Compile Error (CE)', colorVar: 'var(--md-sys-color-ce)' },
  { key: 'RE', label: 'Runtime Error (RE)', colorVar: 'var(--md-sys-color-re)' },
];

const IE_STATUS_SEGMENT = {
  key: 'IE',
  label: 'Internal Error (IE)',
  colorVar: 'var(--md-sys-color-outline)',
};

export function AdminStatsPanel({ stats, loading }) {
  const [expanded, setExpanded] = useState(true);

  const summary = stats?.summary || {
    total_problems: 0,
    total_students: 0,
    total_submissions: 0,
    total_ac: 0,
    ac_rate: 0,
  };
  const distribution = stats?.status_distribution || {};
  const problemStats = Array.isArray(stats?.problem_stats) ? stats.problem_stats : [];

  const statusSegments =
    Number(distribution.IE || 0) > 0
      ? [...BASE_STATUS_SEGMENTS, IE_STATUS_SEGMENT]
      : BASE_STATUS_SEGMENTS;

  const totalSubmissions = Number(summary.total_submissions) || 0;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;

  let cumulativeLength = 0;
  const donutSlices =
    totalSubmissions > 0
      ? statusSegments.map((seg) => {
          const count = Number(distribution[seg.key] || 0);
          const ratio = count / totalSubmissions;
          const arcLength = ratio * circumference;
          const slice = {
            ...seg,
            count,
            percent: Math.round(ratio * 100),
            arcLength,
            dashOffset: -cumulativeLength,
          };
          cumulativeLength += arcLength;
          return slice;
        })
      : statusSegments.map((seg) => ({
          ...seg,
          count: 0,
          percent: 0,
          arcLength: 0,
          dashOffset: 0,
        }));

  return (
    <section className="md-card stats-panel">
      <div className="stats-panel-header">
        <div className="stats-panel-title-group">
          <MdIcon name="donut_large" size={19} style={{ color: 'var(--md-sys-color-primary)' }} />
          <div>
            <h2 className="stats-panel-title">Thống kê kết quả chấm bài</h2>
            <p className="stats-panel-subtitle">
              {totalSubmissions} lượt nộp · {summary.total_ac} AC · tỷ lệ AC tổng{' '}
              <strong>{summary.ac_rate}%</strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="md-btn md-btn-text md-btn-sm"
          aria-expanded={expanded}
        >
          <MdIcon name={expanded ? 'expand_less' : 'expand_more'} size={18} />
          <span>{expanded ? 'Thu gọn' : 'Mở rộng'}</span>
        </button>
      </div>

      {expanded && (
        <div className="stats-panel-body">
          {loading && !stats ? (
            <div className="stats-grid">
              <div className="md-skeleton" style={{ height: 210, borderRadius: 12 }} />
              <div className="md-skeleton" style={{ height: 210, borderRadius: 12 }} />
            </div>
          ) : (
            <div className="stats-grid">
              <div className="stats-card-inner">
                <h3 className="stats-card-heading">Phân bố kết quả chấm bài</h3>
                <div className="donut-layout">
                  <svg
                    viewBox="0 0 180 180"
                    className="donut-svg"
                    role="img"
                    aria-label={`Biểu đồ tỷ lệ trạng thái bài nộp: ${summary.ac_rate}% AC trên ${totalSubmissions} lượt nộp`}
                  >
                    <circle
                      cx="90"
                      cy="90"
                      r={radius}
                      fill="none"
                      stroke="var(--md-sys-color-surface-container-highest)"
                      strokeWidth="22"
                    />
                    {totalSubmissions > 0 &&
                      donutSlices
                        .filter((slice) => slice.count > 0)
                        .map((slice) => (
                          <circle
                            key={slice.key}
                            cx="90"
                            cy="90"
                            r={radius}
                            fill="none"
                            stroke={slice.colorVar}
                            strokeWidth="22"
                            strokeDasharray={`${slice.arcLength} ${circumference}`}
                            strokeDashoffset={slice.dashOffset}
                            transform="rotate(-90 90 90)"
                          />
                        ))}
                    <text x="90" y="85" textAnchor="middle" className="donut-center-value">
                      {totalSubmissions > 0 ? `${summary.ac_rate}%` : '0%'}
                    </text>
                    <text x="90" y="106" textAnchor="middle" className="donut-center-label">
                      {totalSubmissions > 0 ? `${totalSubmissions} lượt nộp` : 'Chưa có lượt nộp'}
                    </text>
                  </svg>

                  <div className="donut-legend">
                    {donutSlices.map((slice) => (
                      <div key={slice.key} className="donut-legend-row">
                        <span className="donut-legend-left">
                          <span
                            className="donut-legend-dot"
                            style={{ backgroundColor: slice.colorVar }}
                          />
                          <span>{slice.label}</span>
                        </span>
                        <span className="md-mono donut-legend-val">
                          {slice.count} ({slice.percent}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="stats-card-inner">
                <h3 className="stats-card-heading">Tỷ lệ AC theo từng bài tập</h3>
                {problemStats.length === 0 ? (
                  <p style={{ fontSize: 13, color: 'var(--md-sys-color-on-surface-variant)' }}>
                    Chưa có bài tập nào.
                  </p>
                ) : (
                  <div className="problem-bars-list">
                    {problemStats.map((item) => {
                      const safeRate = Math.min(100, Math.max(0, Number(item.ac_rate) || 0));
                      return (
                        <div key={item.id} className="problem-bar-row">
                          <div className="problem-bar-meta">
                            <span className="problem-bar-title" title={item.title}>
                              <span className="md-mono" style={{ opacity: 0.7 }}>
                                #{item.id}
                              </span>{' '}
                              {item.title}
                            </span>
                            <span className="md-mono problem-bar-rate">
                              {safeRate}% ({item.ac_submissions}/{item.total_submissions})
                            </span>
                          </div>
                          <div className="problem-bar-track" aria-hidden="true">
                            {safeRate > 0 && (
                              <div
                                className="problem-bar-fill"
                                style={{ width: `${safeRate}%` }}
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
