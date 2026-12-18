import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminFetchProblems } from '../api/client.js';
import { AdminProblemsTab } from '../components/admin/AdminProblemsTab.jsx';
import { AdminTestCasesTab } from '../components/admin/AdminTestCasesTab.jsx';
import { AdminSubmissionsTab } from '../components/admin/AdminSubmissionsTab.jsx';
import { MdIcon } from '../components/MdIcon.jsx';

const TABS = [
  { id: 'problems', label: 'Quản lý bài tập', icon: 'menu_book' },
  { id: 'test-cases', label: 'Quản lý Test case', icon: 'science' },
  { id: 'submissions', label: 'Theo dõi bài nộp', icon: 'assignment' },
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
    <main className="md-container">
      <div className="md-page-header">
        <div>
          <div className="md-eyebrow">
            <MdIcon name="admin_panel_settings" size={16} filled />
            <span>Phân hệ Quản trị Giảng viên</span>
          </div>
          <h1 className="md-page-title">Bảng điều khiển Quản trị</h1>
          <p className="md-page-subtitle">
            Quản lý ngân hàng bài tập C++, upload bộ test mẫu/ẩn (.txt) và theo dõi bài nộp của sinh viên.
          </p>
        </div>

        <div className="admin-kpi-grid">
          <div className="admin-kpi-card">
            <div className="admin-kpi-label">Bài tập</div>
            <div className="admin-kpi-value">{stats.totalProblems}</div>
          </div>
          <div className="admin-kpi-card">
            <div className="admin-kpi-label">Test cases</div>
            <div className="admin-kpi-value admin-kpi-value-primary">{stats.totalTests}</div>
          </div>
          <div className="admin-kpi-card">
            <div className="admin-kpi-label">Lượt nộp</div>
            <div className="admin-kpi-value admin-kpi-value-ac">{stats.totalSubmissions}</div>
          </div>
        </div>
      </div>

      <div className="admin-tabs-wrap">
        <div className="md-tabs md-tabs-surface" role="tablist">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`md-tab ${isActive ? 'is-active' : ''}`}
              >
                <MdIcon name={tab.icon} size={18} filled={isActive} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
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
