import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FlaskConical,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  adminCreateProblem,
  adminDeleteProblem,
  adminUpdateProblem,
} from '../../api/client.js';
import { DifficultyBadge } from '../StatusBadge.jsx';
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
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  function openCreateForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFeedback(null);
    setShowForm(true);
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
    setFeedback(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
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
        setFeedback({ type: 'success', text: `Đã tạo bài tập mới #${created.id}: ${created.title}.` });
      }
      closeForm();
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Không thể lưu bài tập' });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(problemId) {
    try {
      setDeletingId(problemId);
      setFeedback(null);
      await adminDeleteProblem(problemId);
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: `Đã xóa bài tập #${problemId} cùng toàn bộ dữ liệu liên quan.` });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Không thể xóa bài tập' });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Danh sách bài tập ({problems.length})</h2>
          <p className="text-xs text-slate-500">
            Tạo mới, chỉnh sửa đề bài hoặc quản lý giới hạn thời gian và bộ nhớ.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Thêm bài tập mới
        </button>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-5 shadow-xs"
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              {editingId ? `Chỉnh sửa bài tập #${editingId}` : 'Tạo bài tập C++ mới'}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="cursor-pointer rounded p-1 text-slate-500 hover:bg-slate-200/70 hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label htmlFor="admin-problem-title" className="mb-1 block text-xs font-semibold text-slate-700">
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
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-problem-difficulty" className="mb-1 block text-xs font-semibold text-slate-700">
                Độ khó
              </label>
              <select
                id="admin-problem-difficulty"
                name="difficulty"
                value={form.difficulty}
                onChange={(event) => setForm({ ...form, difficulty: event.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="admin-problem-time" className="mb-1 block text-xs font-semibold text-slate-700">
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
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="admin-problem-memory" className="mb-1 block text-xs font-semibold text-slate-700">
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
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-4">
              <label htmlFor="admin-problem-description" className="mb-1 block text-xs font-semibold text-slate-700">
                Mô tả đề bài (Input / Output / Giới hạn)
              </label>
              <textarea
                id="admin-problem-description"
                name="description"
                rows={5}
                required
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="Nhập nội dung mô tả bài toán..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={closeForm}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingId ? 'Lưu thay đổi' : 'Tạo bài tập'}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-16 px-4 py-3 font-semibold">#</th>
                <th className="px-4 py-3 font-semibold">Tiêu đề</th>
                <th className="px-4 py-3 font-semibold">Độ khó</th>
                <th className="px-4 py-3 font-semibold">Giới hạn</th>
                <th className="px-4 py-3 font-semibold">Test cases</th>
                <th className="px-4 py-3 font-semibold">Lượt nộp</th>
                <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                [1, 2, 3].map((row) => (
                  <tr key={row}>
                    <td colSpan={7} className="px-4 py-4">
                      <div className="h-5 animate-pulse rounded bg-slate-100" />
                    </td>
                  </tr>
                ))
              ) : problems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                    Chưa có bài tập nào.
                  </td>
                </tr>
              ) : (
                problems.map((problem) => (
                  <tr key={problem.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-500">
                      #{problem.id}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900">{problem.title}</td>
                    <td className="px-4 py-3.5">
                      <DifficultyBadge difficulty={problem.difficulty} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {Number(problem.time_limit).toFixed(2)}s · {formatMemoryLimit(problem.memory_limit)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <span className="font-medium text-sky-700">{problem.sample_test_cases_count} mẫu</span>
                      {' · '}
                      <span className="font-medium text-slate-700">{problem.hidden_test_cases_count} ẩn</span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-700">
                      {problem.submissions_count}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectForTestCases(problem.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <FlaskConical className="h-3.5 w-3.5 text-indigo-600" />
                          Test
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditForm(problem)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5 text-amber-600" />
                          Sửa
                        </button>

                        {confirmDeleteId === problem.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={deletingId === problem.id}
                              onClick={() => handleDelete(problem.id)}
                              className="cursor-pointer rounded-md bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                            >
                              {deletingId === problem.id ? 'Đang xóa...' : 'Xác nhận'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="cursor-pointer rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(problem.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Xóa
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
