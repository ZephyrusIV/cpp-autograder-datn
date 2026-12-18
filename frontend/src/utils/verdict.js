export const VERDICT_META = {
  AC: {
    code: 'AC',
    label: 'Accepted',
    viLabel: 'Chấp nhận (AC)',
    className: 'md-verdict-ac',
  },
  WA: {
    code: 'WA',
    label: 'Wrong Answer',
    viLabel: 'Sai kết quả (WA)',
    className: 'md-verdict-wa',
  },
  TLE: {
    code: 'TLE',
    label: 'Time Limit Exceeded',
    viLabel: 'Quá thời gian (TLE)',
    className: 'md-verdict-tle',
  },
  CE: {
    code: 'CE',
    label: 'Compilation Error',
    viLabel: 'Lỗi biên dịch (CE)',
    className: 'md-verdict-ce',
  },
  RE: {
    code: 'RE',
    label: 'Runtime Error',
    viLabel: 'Lỗi thực thi (RE)',
    className: 'md-verdict-re',
  },
  IE: {
    code: 'IE',
    label: 'Internal Error',
    viLabel: 'Lỗi hệ thống (IE)',
    className: 'md-verdict-ie',
  },
  JUDGING: {
    code: 'JUDGING',
    label: 'Judging',
    viLabel: 'Đang chấm',
    className: 'md-verdict-judging',
  },
};

export function getVerdictMeta(status) {
  return (
    VERDICT_META[status] || {
      code: status || 'UNKNOWN',
      label: status || 'Unknown',
      viLabel: status || 'Không xác định',
      className: 'md-verdict-ie',
    }
  );
}

export const DIFFICULTY_META = {
  Easy: {
    label: 'Easy',
    className: 'md-diff-easy',
  },
  Medium: {
    label: 'Medium',
    className: 'md-diff-medium',
  },
  Hard: {
    label: 'Hard',
    className: 'md-diff-hard',
  },
};

export function getDifficultyMeta(difficulty) {
  return (
    DIFFICULTY_META[difficulty] || {
      label: difficulty || 'Easy',
      className: 'md-verdict-ie',
    }
  );
}
