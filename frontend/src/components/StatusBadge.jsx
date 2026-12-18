import { getDifficultyMeta, getVerdictMeta } from '../utils/verdict.js';

export function VerdictBadge({ status, showFullLabel = false }) {
  const meta = getVerdictMeta(status);
  return (
    <span className={`md-badge ${meta.className}`}>
      {showFullLabel ? meta.viLabel : meta.code}
    </span>
  );
}

export function DifficultyBadge({ difficulty }) {
  const meta = getDifficultyMeta(difficulty);
  return <span className={`md-badge md-badge-pill ${meta.className}`}>{meta.label}</span>;
}
