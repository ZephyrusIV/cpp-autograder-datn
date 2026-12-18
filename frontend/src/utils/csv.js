import { formatDateTime } from './format.js';

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildSubmissionsCsv(submissions) {
  const headers = [
    'ID',
    'Sinh viên',
    'Username',
    'Bài tập',
    'Trạng thái',
    'Test đạt',
    'Tổng test',
    'Thời gian (ms)',
    'Bộ nhớ (KB)',
    'Thời điểm nộp',
  ];

  const rows = submissions.map((sub) => {
    const timeMs =
      sub.execution_time !== null && sub.execution_time !== undefined
        ? Math.round(Number(sub.execution_time) * 1000)
        : '';
    const memoryKb =
      sub.memory_used !== null && sub.memory_used !== undefined
        ? Math.round(Number(sub.memory_used))
        : '';

    return [
      sub.id,
      sub.student_name || '',
      sub.username || '',
      sub.problem_title || `#${sub.problem_id}`,
      sub.status || '',
      sub.passed_test_cases ?? 0,
      sub.total_test_cases ?? 0,
      timeMs,
      memoryKb,
      formatDateTime(sub.created_at),
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return `\uFEFF${[headers.map(escapeCsvCell).join(','), ...rows].join('\r\n')}\r\n`;
}

export function exportSubmissionsToCsv(submissions, filenamePrefix = 'bang-diem-submissions') {
  const csvContent = buildSubmissionsCsv(submissions);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;

  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenamePrefix}-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
