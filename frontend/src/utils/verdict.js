export const VERDICT_META = {
  AC: {
    code: 'AC',
    label: 'Accepted',
    viLabel: 'Chấp nhận (AC)',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    bannerClass: 'bg-emerald-50 border-emerald-300 text-emerald-900',
    accentClass: 'text-emerald-600',
  },
  WA: {
    code: 'WA',
    label: 'Wrong Answer',
    viLabel: 'Sai kết quả (WA)',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
    bannerClass: 'bg-rose-50 border-rose-300 text-rose-900',
    accentClass: 'text-rose-600',
  },
  TLE: {
    code: 'TLE',
    label: 'Time Limit Exceeded',
    viLabel: 'Quá thời gian (TLE)',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    bannerClass: 'bg-amber-50 border-amber-300 text-amber-900',
    accentClass: 'text-amber-600',
  },
  CE: {
    code: 'CE',
    label: 'Compilation Error',
    viLabel: 'Lỗi biên dịch (CE)',
    badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
    bannerClass: 'bg-purple-50 border-purple-300 text-purple-900',
    accentClass: 'text-purple-600',
  },
  RE: {
    code: 'RE',
    label: 'Runtime Error',
    viLabel: 'Lỗi thực thi (RE)',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-200',
    bannerClass: 'bg-orange-50 border-orange-300 text-orange-900',
    accentClass: 'text-orange-600',
  },
  IE: {
    code: 'IE',
    label: 'Internal Error',
    viLabel: 'Lỗi hệ thống (IE)',
    badgeClass: 'bg-slate-200 text-slate-800 border-slate-300',
    bannerClass: 'bg-slate-100 border-slate-300 text-slate-900',
    accentClass: 'text-slate-600',
  },
  JUDGING: {
    code: 'JUDGING',
    label: 'Judging',
    viLabel: 'Đang chấm',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
    bannerClass: 'bg-sky-50 border-sky-300 text-sky-900',
    accentClass: 'text-sky-600',
  },
};

export function getVerdictMeta(status) {
  return (
    VERDICT_META[status] || {
      code: status || 'UNKNOWN',
      label: status || 'Unknown',
      viLabel: status || 'Không xác định',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
      bannerClass: 'bg-slate-50 border-slate-200 text-slate-800',
      accentClass: 'text-slate-600',
    }
  );
}

export const DIFFICULTY_META = {
  Easy: {
    label: 'Easy',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  Medium: {
    label: 'Medium',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  Hard: {
    label: 'Hard',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

export function getDifficultyMeta(difficulty) {
  return (
    DIFFICULTY_META[difficulty] || {
      label: difficulty || 'Easy',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    }
  );
}
