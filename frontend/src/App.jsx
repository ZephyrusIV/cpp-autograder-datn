import { Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar.jsx';
import { ProblemListPage } from './pages/ProblemListPage.jsx';
import { ProblemSolvePage } from './pages/ProblemSolvePage.jsx';

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
      <Routes>
        <Route path="/" element={<ProblemListPage />} />
        <Route path="/problems/:id" element={<ProblemSolvePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
