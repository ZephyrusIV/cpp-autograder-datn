import { useEffect, useRef, useState } from 'react';
import {
  adminCreateProblem,
  adminDeleteProblem,
  adminUpdateProblem,
} from '../../api/client.js';
import { DifficultyBadge } from '../StatusBadge.jsx';
import { MarkdownRenderer } from '../MarkdownRenderer.jsx';
import { MdIcon } from '../MdIcon.jsx';
import { MdDialog } from '../MdDialog.jsx';
import { formatMemoryLimit } from '../../utils/format.js';

const EMPTY_FORM = {
  title: '',
  description: '',
  difficulty: 'Easy',
  time_limit: '1.00',
  memory_limit: '128000',
};

export function AdminProblemsTab({
  problems,
  loading,
  onRefresh,
  onSelectForTestCases,
}) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [descriptionTab, setDescriptionTab] = useState('edit');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [formScrollTick, setFormScrollTick] = useState(0);
  const formRef = useRef(null);

  useEffect(() => {
    if (showForm && formScrollTick > 0) {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [showForm, formScrollTick]);

  function openCreateForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setDescriptionTab('edit');
    setFeedback(null);
    setShowForm(true);
    setFormScrollTick((tick) => tick + 1);
  }

  function openEditForm(problem) {
    setEditingId(problem.id);
    setForm({
      title: problem.title,
      description: problem.description,
      difficulty: problem.difficulty || 'Easy',
      time_limit: String(problem.time_limit ?? 1.0),
      memory_limit: String(problem.memory_limit ?? 128000),
    });
    setDescriptionTab('edit');
    setFeedback(null);
    setShowForm(true);
    setFormScrollTick((tick) => tick + 1);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setDescriptionTab('edit');
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      setSaving(true);
      setFeedback(null);
      const payload = {
        title: form.title.trim(),
        description: form.description,
        difficulty: form.difficulty,
        time_limit: Number(form.time_limit),
        memory_limit: Number(form.memory_limit),
      };

      if (editingId) {
        await adminUpdateProblem(editingId, payload);
        setFeedback({ type: 'success', text: `Đã cập nhật bài tập #${editingId}.` });
      } else {
        const created = await adminCreateProblem(payload);
        setFeedback({
          type: 'success',
          text: `Đã tạo bài tập mới #${created.id}: ${created.title}.`,
        });
      }
      closeForm();
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Không thể lưu bài tập' });
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) {
      return;
    }
    const targetId = deleteTarget.id;
    try {
      setDeleting(true);
      setFeedback(null);
      await adminDeleteProblem(targetId);
      setDeleteTarget(null);
      setFeedback({
        type: 'success',
        text: `Đã xóa bài tập #${targetId} cùng toàn bộ dữ liệu liên quan.`,
      });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Không thể xóa bài tập' });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="admin-section">
      <div className="admin-section-bar">
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>Danh sách bài tập ({problems.length})</h2>
          <p style={{ marginTop: 2, fontSize: 13, color: 'var(--md-sys-color-on-surface-variant)' }}>
            Tạo mới, chỉnh sửa đề bài hoặc quản lý giới hạn thời gian và bộ nhớ.
          </p>
        </div>

        <button type="button" onClick={openCreateForm} className="md-btn md-btn-filled">
          <MdIcon name="add" size={18} />
          <span>Thêm bài tập mới</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`md-alert ${
            feedback.type === 'success' ? 'md-alert-success' : 'md-alert-error'
          }`}
        >
          <MdIcon name={feedback.type === 'success' ? 'check_circle' : 'error'} size={18} filled />
          <span>{feedback.text}</span>
        </div>
      )}

      {showForm && (
        <form ref={formRef} onSubmit={handleSubmit} className="admin-form-card">
          <div className="admin-section-bar" style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: 16, fontWeight: 600 }}>
              {editingId ? `Chỉnh sửa bài tập #${editingId}` : 'Tạo bài tập C++ mới'}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="md-icon-btn"
              aria-label="Đóng biểu mẫu"
            >
              <MdIcon name="close" size={20} />
            </button>
          </div>

          <div className="admin-form-grid">
            <div className="md-field admin-span-2">
              <label htmlFor="admin-problem-title" className="md-field-label">
                Tiêu đề bài tập
              </label>
              <input
                id="admin-problem-title"
                name="title"
                type="text"
                required
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="Ví dụ: Tính giai thừa N!"
                className="md-input"
              />
            </div>

            <div className="md-field">
              <label htmlFor="admin-problem-difficulty" className="md-field-label">
                Độ khó
              </label>
              <select
                id="admin-problem-difficulty"
                name="difficulty"
                value={form.difficulty}
                onChange={(event) => setForm({ ...form, difficulty: event.target.value })}
                className="md-select"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div className="admin-limits-pair">
              <div className="md-field">
                <label htmlFor="admin-problem-time" className="md-field-label">
                  Time (s)
                </label>
                <input
                  id="admin-problem-time"
                  name="time_limit"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="15"
                  required
                  value={form.time_limit}
                  onChange={(event) => setForm({ ...form, time_limit: event.target.value })}
                  className="md-input"
                />
              </div>
              <div className="md-field">
                <label htmlFor="admin-problem-memory" className="md-field-label">
                  Mem (KB)
                </label>
                <input
                  id="admin-problem-memory"
                  name="memory_limit"
                  type="number"
                  step="1000"
                  min="16000"
                  max="512000"
                  required
                  value={form.memory_limit}
                  onChange={(event) => setForm({ ...form, memory_limit: event.target.value })}
                  className="md-input"
                />
              </div>
            </div>

            <div className="md-field admin-span-4">
              <div className="admin-desc-toolbar">
                <div>
                  <label htmlFor="admin-problem-description" className="md-field-label">
                    Mô tả đề bài (Hỗ trợ Markdown &amp; công thức toán LaTeX)
                  </label>
                  <p className="admin-markdown-hint">
                    Cú pháp: <code>**đậm**</code>, <code>`code`</code>, <code>$O(N \log N)$</code>,{' '}
                    <code>$$...$$</code>
                  </p>
                </div>

                <div className="md-segmented" role="group" aria-label="Chế độ soạn thảo mô tả">
                  <button
                    type="button"
                    onClick={() => setDescriptionTab('edit')}
                    className={`md-segmented-btn ${descriptionTab === 'edit' ? 'is-active' : ''}`}
                  >
                    <MdIcon name="edit_note" size={16} />
                    <span>Soạn thảo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDescriptionTab('preview')}
                    className={`md-segmented-btn ${descriptionTab === 'preview' ? 'is-active' : ''}`}
                  >
                    <MdIcon name="visibility" size={16} />
                    <span>Xem trước</span>
                  </button>
                </div>
              </div>

              {descriptionTab === 'edit' ? (
                <textarea
                  id="admin-problem-description"
                  name="description"
                  rows={6}
                  required
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder="Nhập mô tả bài toán bằng Markdown và công thức LaTeX..."
                  className="md-textarea md-mono"
                />
              ) : (
                <div className="admin-markdown-preview">
                  <MarkdownRenderer
                    content={form.description}
                    emptyText="Chưa có nội dung để xem trước. Chuyển sang Soạn thảo để nhập đề bài."
                  />
                </div>
              )}
            </div>
          </div>

          <div className="admin-form-footer" style={{ justifyContent: 'flex-end' }}>
            <button type="button" onClick={closeForm} className="md-btn md-btn-text">
              Hủy
            </button>
            <button type="submit" disabled={saving} className="md-btn md-btn-filled">
              {saving && <MdIcon name="progress_activity" size={16} className="md-spin" />}
              <span>{editingId ? 'Lưu thay đổi' : 'Tạo bài tập'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="md-card" style={{ overflow: 'hidden' }}>
        <div className="md-table-wrap">
          <table className="md-table">
            <thead>
              <tr>
                <th style={{ width: 64 }}>#</th>
                <th>Tiêu đề</th>
                <th>Độ khó</th>
                <th>Giới hạn</th>
                <th>Test cases</th>
                <th>Lượt nộp</th>
                <th className="md-align-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [1, 2, 3].map((row) => (
                  <tr key={row}>
                    <td colSpan={7}>
                      <div className="md-skeleton" style={{ height: 22 }} />
                    </td>
                  </tr>
                ))
              ) : problems.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      textAlign: 'center',
                      padding: '40px 20px',
                      color: 'var(--md-sys-color-on-surface-variant)',
                    }}
                  >
                    Chưa có bài tập nào.
                  </td>
                </tr>
              ) : (
                problems.map((problem) => (
                  <tr key={problem.id}>
                    <td
                      className="md-mono"
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color: 'var(--md-sys-color-on-surface-variant)',
                      }}
                    >
                      #{problem.id}
                    </td>
                    <td style={{ fontWeight: 600 }}>{problem.title}</td>
                    <td>
                      <DifficultyBadge difficulty={problem.difficulty} />
                    </td>
                    <td style={{ fontSize: 13, color: 'var(--md-sys-color-on-surface-variant)' }}>
                      {Number(problem.time_limit).toFixed(2)}s ·{' '}
                      {formatMemoryLimit(problem.memory_limit)}
                    </td>
                    <td style={{ fontSize: 13 }}>
                      <span style={{ fontWeight: 600, color: 'var(--md-sys-color-secondary)' }}>
                        {problem.sample_test_cases_count} mẫu
                      </span>
                      {' · '}
                      <span style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                        {problem.hidden_test_cases_count} ẩn
                      </span>
                    </td>
                    <td className="md-mono" style={{ fontSize: 13 }}>
                      {problem.submissions_count}
                    </td>
                    <td className="md-align-right">
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          onClick={() => onSelectForTestCases(problem.id)}
                          className="md-btn md-btn-tonal md-btn-sm"
                        >
                          <MdIcon name="science" size={16} />
                          <span>Test</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditForm(problem)}
                          className="md-btn md-btn-outlined-neutral md-btn-sm"
                        >
                          <MdIcon name="edit" size={16} />
                          <span>Sửa</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(problem)}
                          className="md-btn md-btn-danger-tonal md-btn-sm"
                        >
                          <MdIcon name="delete" size={16} />
                          <span>Xóa</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <MdDialog
        open={Boolean(deleteTarget)}
        size="sm"
        title="Xác nhận xóa bài tập?"
        subtitle={deleteTarget ? `#${deleteTarget.id} — ${deleteTarget.title}` : undefined}
        icon={<MdIcon name="delete" size={22} />}
        onClose={() => !deleting && setDeleteTarget(null)}
        actions={
          <>
            <button
              type="button"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
              className="md-btn md-btn-text"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="md-btn md-btn-danger"
            >
              {deleting && <MdIcon name="progress_activity" size={16} className="md-spin" />}
              <span>{deleting ? 'Đang xóa...' : 'Xóa bài tập'}</span>
            </button>
          </>
        }
      >
        <p style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--md-sys-color-on-surface-variant)' }}>
          Thao tác này sẽ xóa vĩnh viễn bài tập cùng toàn bộ{' '}
          <strong>{deleteTarget?.total_test_cases ?? 0} test cases</strong> và{' '}
          <strong>{deleteTarget?.submissions_count ?? 0} lượt nộp bài</strong> liên quan trong cùng
          giao dịch. Không thể hoàn tác.
        </p>
      </MdDialog>
    </div>
  );
}
