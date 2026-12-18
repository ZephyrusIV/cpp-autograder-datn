export function formatExecutionTime(seconds) {
  if (seconds === null || seconds === undefined || Number.isNaN(Number(seconds))) {
    return '—';
  }
  const value = Number(seconds);
  if (value < 1) {
    return `${Math.round(value * 1000)} ms`;
  }
  return `${value.toFixed(2)} s`;
}

export function formatMemoryUsage(kb) {
  if (kb === null || kb === undefined || Number.isNaN(Number(kb))) {
    return '—';
  }
  const value = Number(kb);
  if (value >= 1024) {
    return `${(value / 1024).toFixed(2)} MB`;
  }
  return `${Math.round(value)} KB`;
}

export function formatMemoryLimit(kb) {
  if (!kb) {
    return '—';
  }
  return `${Math.round(Number(kb) / 1000)} MB`;
}

export function formatDateTime(isoString) {
  if (!isoString) {
    return '—';
  }
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(isoString));
}
