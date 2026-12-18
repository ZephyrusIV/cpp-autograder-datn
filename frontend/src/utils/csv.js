import { formatDateTime } from './format.js';

const FORMULA_PREFIX_RE = /^[\t\r=+\-@]/;

function sanitizeCsvText(value) {
  if (value === null || value === undefined) {
    return '';
  }
  const str = String(value);
  if (FORMULA_PREFIX_RE.test(str)) {
    return `'${str}`;
  }
  return str;
}

function escapeCsvCell(value, { isNumeric = false } = {}) {
  if (value === null || value === undefined || value === '') {
    return '';
  }
  const str = isNumeric ? String(value) : sanitizeCsvText(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerCsvDownload(csvContent, filenamePrefix) {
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
      escapeCsvCell(sub.id, { isNumeric: true }),
      escapeCsvCell(sub.student_name || ''),
      escapeCsvCell(sub.username || ''),
      escapeCsvCell(sub.problem_title || `#${sub.problem_id}`),
      escapeCsvCell(sub.status || ''),
      escapeCsvCell(sub.passed_test_cases ?? 0, { isNumeric: true }),
      escapeCsvCell(sub.total_test_cases ?? 0, { isNumeric: true }),
      escapeCsvCell(timeMs, { isNumeric: true }),
      escapeCsvCell(memoryKb, { isNumeric: true }),
      escapeCsvCell(formatDateTime(sub.created_at)),
    ].join(',');
  });

  return `\uFEFF${[headers.map((h) => escapeCsvCell(h)).join(','), ...rows].join('\r\n')}\r\n`;
}

export function exportSubmissionsToCsv(submissions, filenamePrefix = 'bang-diem-submissions') {
  triggerCsvDownload(buildSubmissionsCsv(submissions), filenamePrefix);
}

export function buildGradebookCsv(students, totalProblems) {
  const headers = [
    'STT',
    'Họ và tên',
    'Username',
    'Số bài đã giải',
    'Tổng số bài',
    'Số bài đang thử',
    'Điểm (thang 10)',
    'Tổng lượt nộp',
    'Lượt đạt AC',
    'Tỷ lệ AC (%)',
    'Lần nộp gần nhất',
  ];

  const rows = students.map((student, index) =>
    [
      escapeCsvCell(index + 1, { isNumeric: true }),
      escapeCsvCell(student.full_name || ''),
      escapeCsvCell(student.username || ''),
      escapeCsvCell(student.solved_count ?? 0, { isNumeric: true }),
      escapeCsvCell(totalProblems ?? 0, { isNumeric: true }),
      escapeCsvCell(student.attempted_count ?? 0, { isNumeric: true }),
      escapeCsvCell(student.score_10 ?? 0, { isNumeric: true }),
      escapeCsvCell(student.total_submissions ?? 0, { isNumeric: true }),
      escapeCsvCell(student.ac_submissions ?? 0, { isNumeric: true }),
      escapeCsvCell(student.ac_rate ?? 0, { isNumeric: true }),
      escapeCsvCell(student.last_submitted_at ? formatDateTime(student.last_submitted_at) : 'Chưa nộp'),
    ].join(',')
  );

  return `\uFEFF${[headers.map((h) => escapeCsvCell(h)).join(','), ...rows].join('\r\n')}\r\n`;
}

export function exportGradebookToCsv(students, totalProblems, filenamePrefix = 'bang-diem-sinh-vien') {
  triggerCsvDownload(buildGradebookCsv(students, totalProblems), filenamePrefix);
}
