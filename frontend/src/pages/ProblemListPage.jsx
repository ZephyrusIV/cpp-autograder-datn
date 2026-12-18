import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock, Cpu, Search, Layers, AlertCircle } from 'lucide-react';
import { fetchProblems } from '../api/client.js';
import { DifficultyBadge } from '../components/StatusBadge.jsx';
import { formatMemoryLimit } from '../utils/format.js';

const DIFFICULTY_FILTERS = ['Tất cả', 'Easy', 'Medium', 'Hard'];

export function ProblemListPage() {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('Tất cả');

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchProblems();
        if (active) {
          setProblems(data);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Không thể tải danh sách bài tập');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  const filteredProblems = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return problems.filter((problem) => {
      const matchesDifficulty =
        difficultyFilter === 'Tất cả' || problem.difficulty === difficultyFilter;
      const matchesSearch =
        !keyword ||
        problem.title.toLowerCase().includes(keyword) ||
        String(problem.id).includes(keyword);
      return matchesDifficulty && matchesSearch;
    });
  }, [problems, search, difficultyFilter]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <BookOpen className="h-3.5 w-3.5" />
            Luyện tập C++
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Danh sách bài tập</h1>
          <p className="mt-1 text-sm text-slate-600">
            Chọn một bài tập bên dưới, viết mã nguồn C++ và nộp để hệ thống chấm tự động qua Judge0.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs">
          <Layers className="h-4 w-4 text-indigo-600" />
          <span className="text-xs font-medium text-slate-500">Tổng bài tập:</span>
          <span className="text-sm font-bold text-slate-900">{problems.length}</span>
        </div>
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="problem-search"
            name="problem-search"
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm bài tập theo tiêu đề hoặc mã số..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {DIFFICULTY_FILTERS.map((level) => {
            const active = difficultyFilter === level;
            return (
              <button
                key={level}
                type="button"
                onClick={() => setDifficultyFilter(level)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {level}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <p className="font-semibold">Lỗi kết nối máy chủ</p>
            <p className="mt-0.5 text-xs text-rose-700">{error}</p>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-16 px-5 py-3.5 font-semibold">#</th>
                <th className="px-5 py-3.5 font-semibold">Tiêu đề</th>
                <th className="px-5 py-3.5 font-semibold">Độ khó</th>
                <th className="px-5 py-3.5 font-semibold">Giới hạn thời gian</th>
                <th className="px-5 py-3.5 font-semibold">Giới hạn bộ nhớ</th>
                <th className="px-5 py-3.5 font-semibold">Bộ test</th>
                <th className="px-5 py-3.5 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                [1, 2, 3].map((row) => (
                  <tr key={row}>
                    <td colSpan={7} className="px-5 py-4">
                      <div className="h-6 animate-pulse rounded bg-slate-100" />
                    </td>
                  </tr>
                ))
              ) : filteredProblems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-slate-500">
                    Không tìm thấy bài tập phù hợp.
                  </td>
                </tr>
              ) : (
                filteredProblems.map((problem) => (
                  <tr key={problem.id} className="transition hover:bg-slate-50/90">
                    <td className="px-5 py-4 font-mono text-xs font-semibold text-slate-500">
                      #{problem.id}
                    </td>
                    <td className="px-5 py-4">
                      <Link
                        to={`/problems/${problem.id}`}
                        className="font-semibold text-slate-900 transition hover:text-indigo-600"
                      >
                        {problem.title}
                      </Link>
                    </td>
                    <td className="px-5 py-4">
                      <DifficultyBadge difficulty={problem.difficulty} />
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {Number(problem.time_limit).toFixed(2)} s
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                        <Cpu className="h-3.5 w-3.5 text-slate-400" />
                        {formatMemoryLimit(problem.memory_limit)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600">
                      {problem.sample_test_cases_count} mẫu / {problem.total_test_cases} tổng
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        to={`/problems/${problem.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                      >
                        Làm bài
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
