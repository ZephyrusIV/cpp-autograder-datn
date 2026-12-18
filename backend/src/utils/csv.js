const FORMULA_PREFIX_RE = /^[\t\r=+\-@]/;

export function sanitizeCsvText(value) {
  if (value === null || value === undefined) {
    return '';
  }
  const str = String(value);
  if (FORMULA_PREFIX_RE.test(str)) {
    return `'${str}`;
  }
  return str;
}

export function escapeCsvCell(value, { isNumeric = false } = {}) {
  if (value === null || value === undefined || value === '') {
    return '';
  }
  const str = isNumeric ? String(value) : sanitizeCsvText(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatDateTimeVn(isoValue) {
  if (!isoValue) {
    return '';
  }
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) {
    return String(isoValue);
  }
  return date.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function buildAdminSubmissionsCsv(rows) {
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

  const lines = [headers.map((header) => escapeCsvCell(header)).join(',')];

  for (const row of rows) {
    const timeMs =
      row.execution_time !== null && row.execution_time !== undefined
        ? Math.round(Number(row.execution_time) * 1000)
        : '';
    const memoryKb =
      row.memory_used !== null && row.memory_used !== undefined
        ? Math.round(Number(row.memory_used))
        : '';

    const cells = [
      escapeCsvCell(row.id, { isNumeric: true }),
      escapeCsvCell(row.student_name || ''),
      escapeCsvCell(row.username || ''),
      escapeCsvCell(row.problem_title || `#${row.problem_id}`),
      escapeCsvCell(row.status || ''),
      escapeCsvCell(row.passed_test_cases ?? 0, { isNumeric: true }),
      escapeCsvCell(row.total_test_cases ?? 0, { isNumeric: true }),
      escapeCsvCell(timeMs, { isNumeric: true }),
      escapeCsvCell(memoryKb, { isNumeric: true }),
      escapeCsvCell(formatDateTimeVn(row.created_at)),
    ];

    lines.push(cells.join(','));
  }

  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
