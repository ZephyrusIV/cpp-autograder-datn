import { getDifficultyMeta, getVerdictMeta } from '../utils/verdict.js';

export function VerdictBadge({ status, showFullLabel = false }) {
  const meta = getVerdictMeta(status);
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
    >
      {showFullLabel ? meta.viLabel : meta.code}
    </span>
  );
}

export function DifficultyBadge({ difficulty }) {
  const meta = getDifficultyMeta(difficulty);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}
