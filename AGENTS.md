# Project Rules: C++ Auto-Grader Web System

## Tech Stack (Strict)
- Judger Engine: Judge0 self-hosted via Docker Compose in `/judge0` (expose API on port 2358).
- Database: PostgreSQL for application data (`users`, `problems`, `test_cases`, `submissions`). Keep Judge0's internal DB/Redis isolated on Docker internal network so port 5432 does not conflict.
- Backend: Node.js + Express in `/backend` (RESTful API, asynchronous Judge0 polling/submission, JWT Auth, Multer for `.txt` upload).
- Frontend: ReactJS + Tailwind CSS + Monaco Editor in `/frontend`.

## Implementation Order (MVP First)
1. Priority 1 (Completed): Docker Compose for Judge0 + App PostgreSQL, Backend API (`POST /api/submissions`, `GET /api/submissions/:id`), and automated test script verifying AC, WA, TLE, and CE.
2. Priority 2 (Completed): Backend read APIs + CORS + Student Web UI in `/frontend` with Monaco Editor and submission status display.
3. Priority 3 (Current): JWT Authentication (`student` / `admin`) and Admin Panel for managing problems, uploading `.txt` test cases, and monitoring student submissions.

## Engineering Rules
- Keep existing Priority 1 and Priority 2 flows and `scripts/test-grader.js` regression tests passing.
- Hash passwords with `bcryptjs` (or `bcrypt`); sign JWT using `JWT_SECRET` from `.env` and update `.env.example`.
- Protect all `/api/admin/*` endpoints with JWT authentication and `admin` role authorization middleware.
- Never expose hidden test cases (`is_sample = false`) in public or student APIs; only `/api/admin/*` may read or manage hidden test cases.
- Judge0 containers must run with `privileged: true` so the `isolate` sandbox works properly on Docker/WSL2.
- Keep code clean, modular, and free of redundant comments.
