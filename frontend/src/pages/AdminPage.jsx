import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, ClipboardList, FlaskConical, ShieldCheck } from 'lucide-react';
import { adminFetchProblems } from '../api/client.js';
import { AdminProblemsTab } from '../components/admin/AdminProblemsTab.jsx';
import { AdminTestCasesTab } from '../components/admin/AdminTestCasesTab.jsx';
import { AdminSubmissionsTab } from '../components/admin/AdminSubmissionsTab.jsx';

const TABS = [
  { id: 'problems', label: 'Quản lý bài tập', icon: BookOpen },
  { id: 'test-cases', label: 'Quản lý Test case', icon: FlaskConical },
  { id: 'submissions', label: 'Theo dõi bài nộp', icon: ClipboardList },
];

export function AdminPage() {
  const [activeTab, setActiveTab] = useState('problems');
  const [problems, setProblems] = useState([]);
  const [loadingProblems, setLoadingProblems] = useState(true);
  const [selectedProblemId, setSelectedProblemId] = useState('');

  const loadProblems = useCallback(async () => {
    try {
      setLoadingProblems(true);
      const list = await adminFetchProblems();
      setProblems(list);
      setSelectedProblemId((current) => {
        if (current && list.some((p) => String(p.id) === String(current))) {
          return current;
        }
        return list[0]?.id ? String(list[0].id) : '';
      });
    } finally {
      setLoadingProblems(false);
    }
  }, []);

  useEffect(() => {
    loadProblems();
  }, [loadProblems]);

  const stats = useMemo(() => {
    const totalTests = problems.reduce((sum, p) => sum + (p.total_test_cases || 0), 0);
    const totalSubmissions = problems.reduce((sum, p) => sum + (p.submissions_count || 0), 0);
    return { totalProblems: problems.length, totalTests, totalSubmissions };
  }, [problems]);

  function handleSelectProblemForTestCases(problemId) {
    setSelectedProblemId(String(problemId));
    setActiveTab('test-cases');
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <ShieldCheck className="h-4 w-4" />
            Phân hệ Quản trị Giảng viên
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Bảng điều khiển Quản trị</h1>
          <p className="mt-1 text-sm text-slate-600">
            Quản lý ngân hàng bài tập C++, upload bộ test mẫu/ẩn (.txt) và theo dõi bài nộp của sinh viên.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-center shadow-xs">
            <div className="text-[11px] font-medium text-slate-500">Bài tập</div>
            <div className="text-lg font-bold text-slate-900">{stats.totalProblems}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-center shadow-xs">
            <div className="text-[11px] font-medium text-slate-500">Test cases</div>
            <div className="text-lg font-bold text-indigo-600">{stats.totalTests}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-center shadow-xs">
            <div className="text-[11px] font-medium text-slate-500">Lượt nộp</div>
            <div className="text-lg font-bold text-emerald-600">{stats.totalSubmissions}</div>
          </div>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                isActive
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'problems' && (
        <AdminProblemsTab
          problems={problems}
          loading={loadingProblems}
          onRefresh={loadProblems}
          onSelectForTestCases={handleSelectProblemForTestCases}
        />
      )}

      {activeTab === 'test-cases' && (
        <AdminTestCasesTab
          problems={problems}
          selectedProblemId={selectedProblemId}
          onSelectProblemId={setSelectedProblemId}
          onProblemsChanged={loadProblems}
        />
      )}

      {activeTab === 'submissions' && <AdminSubmissionsTab problems={problems} />}
    </main>
  );
}
