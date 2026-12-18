# Project Rules: C++ Auto-Grader Web System

## Tech Stack (Strict)
- Judger Engine: Judge0 self-hosted via Docker Compose in `/judge0` (expose API on port 2358).
- Database: PostgreSQL for application data (`users`, `problems`, `test_cases`, `submissions`). Keep Judge0's internal DB/Redis isolated on Docker internal network so port 5432 does not conflict.
- Backend: Node.js + Express in `/backend` (RESTful API, asynchronous Judge0 polling/submission, JWT Auth, Multer for `.txt` upload).
- Frontend: ReactJS + Vite + Pure CSS (Material Design 3 Design Tokens, Google Blue seed `#0B57D0`) + Material Symbols Rounded + Monaco Editor in `/frontend`.

## Implementation Order (MVP First)
1. Priority 1 (Completed): Docker Compose for Judge0 + App PostgreSQL, Backend API (`POST /api/submissions`, `GET /api/submissions/:id`), and automated test script verifying AC, WA, TLE, and CE.
2. Priority 2 (Completed): Backend read APIs + CORS + Student Web UI in `/frontend` with Monaco Editor and submission status display.
3. Priority 3 (Completed): JWT Authentication (`student` / `admin`), Admin Panel (problem CRUD, `.txt` test case upload, submission monitoring), 10-problem C++ seed bank, and per-user data isolation.
4. Priority 4 (Current): Refactor `/frontend` UI from Tailwind CSS + `lucide-react` to Pure CSS Material Design 3 (MD3 Design Tokens, Google Blue `#0B57D0`) + Google Material Symbols Rounded without modifying `/backend` or `/judge0`.

## Engineering Rules
- Keep existing Priority 1, 2, and 3 flows along with `scripts/test-grader.js` and `scripts/verify-seed-problems.js` passing.
- Do not use Tailwind CSS, utility-first CSS frameworks, or `lucide-react` in `/frontend`. Use centralized MD3 design tokens and component stylesheets in `/frontend/src/styles/` (`--md-sys-*` CSS variables) and Google Material Symbols Rounded icons.
- Preserve per-user data isolation: submission history must remain filtered by `user_id`, and editor `localStorage` drafts must remain scoped by `user?.id` (`cpp_autograder_draft_${user?.id ?? 'guest'}_${problemId}`).
- Hash passwords with `bcryptjs` (or `bcrypt`); sign JWT using `JWT_SECRET` from `.env` and update `.env.example`.
- Protect all `/api/admin/*` endpoints with JWT authentication and `admin` role authorization middleware.
- Never expose hidden test cases (`is_sample = false`) in public or student APIs; only `/api/admin/*` may read or manage hidden test cases.
- Judge0 containers must run with `privileged: true` so the `isolate` sandbox works properly on Docker/WSL2.
- Keep code clean, modular, and free of redundant comments.
