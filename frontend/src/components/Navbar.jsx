import { Link } from 'react-router-dom';
import { Code2, Terminal } from 'lucide-react';

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900 text-white shadow-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 transition hover:opacity-90">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 text-white shadow-sm">
            <Code2 className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold tracking-tight text-white">C++ AutoGrader</span>
            <span className="text-[11px] text-slate-400">Hệ thống chấm bài lập trình tự động</span>
          </div>
        </Link>

        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
          >
            Danh sách bài tập
          </Link>
          <span className="hidden items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs text-slate-300 sm:inline-flex">
            <Terminal className="h-3.5 w-3.5 text-emerald-400" />
            GCC 9.2.0 · Judge0
          </span>
        </div>
      </div>
    </header>
  );
}
