import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminFetchProblems, adminFetchStats } from '../api/client.js';
import { AdminProblemsTab } from '../components/admin/AdminProblemsTab.jsx';
import { AdminTestCasesTab } from '../components/admin/AdminTestCasesTab.jsx';
import { AdminSubmissionsTab } from '../components/admin/AdminSubmissionsTab.jsx';
import { AdminGradebookTab } from '../components/admin/AdminGradebookTab.jsx';
import { AdminStatsPanel } from '../components/admin/AdminStatsPanel.jsx';
import { MdIcon } from '../components/MdIcon.jsx';

const TABS = [
  { id: 'problems', label: 'Quản lý bài tập', icon: 'menu_book' },
  { id: 'test-cases', label: 'Quản lý Test case', icon: 'science' },
  { id: 'submissions', label: 'Theo dõi bài nộp', icon: 'assignment' },
  { id: 'gradebook', label: 'Bảng điểm sinh viên', icon: 'school' },
];

export function AdminPage() {
  const [activeTab, setActiveTab] = useState('problems');
  const [problems, setProblems] = useState([]);
  const [loadingProblems, setLoadingProblems] = useState(true);
  const [selectedProblemId, setSelectedProblemId] = useState('');
  const [adminStats, setAdminStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [dashboardError, setDashboardError] = useState(null);

  const loadDashboardData = useCallback(async () => {
    try {
      setLoadingProblems(true);
      setLoadingStats(true);
      setDashboardError(null);
      const [list, statsPayload] = await Promise.all([
        adminFetchProblems(),
        adminFetchStats().catch(() => null),
      ]);
      setProblems(list);
      setAdminStats(statsPayload);
      setSelectedProblemId((current) => {
        if (current && list.some((p) => String(p.id) === String(current))) {
          return current;
        }
        return list[0]?.id ? String(list[0].id) : '';
      });
    } catch (err) {
      setDashboardError(err.message || 'Không thể tải dữ liệu quản trị');
    } finally {
      setLoadingProblems(false);
      setLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const stats = useMemo(() => {
    const totalTests = problems.reduce((sum, p) => sum + (p.total_test_cases || 0), 0);
    const totalStudents =
      loadingStats || !adminStats ? '—' : (adminStats.summary?.total_students ?? 0);
    return { totalProblems: problems.length, totalTests, totalStudents };
  }, [problems, adminStats, loadingStats]);

  function handleSelectProblemForTestCases(problemId) {
    setSelectedProblemId(String(problemId));
    setActiveTab('test-cases');
  }

  return (
    <main className="md-container admin-container">
      <div className="md-page-header admin-page-header">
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
            <div className="admin-kpi-label">Sinh viên</div>
            <div className="admin-kpi-value admin-kpi-value-ac">{stats.totalStudents}</div>
          </div>
        </div>
      </div>

      {dashboardError && (
        <div className="md-alert md-alert-error md-alert-with-action" style={{ marginBottom: 14 }}>
          <div className="md-alert-main">
            <MdIcon name="error" size={20} filled />
            <div>
              <p style={{ fontWeight: 600 }}>Không thể tải dữ liệu quản trị</p>
              <p style={{ marginTop: 2, fontWeight: 400 }}>{dashboardError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadDashboardData}
            disabled={loadingProblems}
            className="md-btn md-btn-outlined-neutral md-btn-sm"
          >
            <MdIcon name="refresh" size={16} />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      <AdminStatsPanel stats={adminStats} loading={loadingStats} />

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
          onRefresh={loadDashboardData}
          onSelectForTestCases={handleSelectProblemForTestCases}
        />
      )}

      {activeTab === 'test-cases' && (
        <AdminTestCasesTab
          problems={problems}
          selectedProblemId={selectedProblemId}
          onSelectProblemId={setSelectedProblemId}
          onProblemsChanged={loadDashboardData}
        />
      )}

      {activeTab === 'submissions' && <AdminSubmissionsTab problems={problems} />}

      {activeTab === 'gradebook' && <AdminGradebookTab />}
    </main>
  );
}

export default AdminPage;
