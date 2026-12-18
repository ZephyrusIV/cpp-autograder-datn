# Project Rules: C++ Auto-Grader Web System

## Tech Stack (Strict)
- Judger Engine: Judge0 self-hosted via Docker Compose in `/judge0` (expose API on port 2358).
- Database: PostgreSQL for application data (`problems`, `test_cases`, `submissions`). Keep Judge0's internal DB/Redis isolated on Docker internal network so port 5432 does not conflict.
- Backend: Node.js + Express in `/backend` (RESTful API, asynchronous Judge0 polling/submission).
- Frontend: ReactJS + Tailwind CSS + Monaco Editor in `/frontend`.

## Implementation Order (MVP First)
1. Priority 1 (Current): Docker Compose for Judge0 + App PostgreSQL, Backend API (`POST /api/submissions`, `GET /api/submissions/:id`), and automated test script verifying AC, WA, TLE, and CE.
2. Priority 2 (Later): Student Web UI with Monaco Editor and submission status display.
3. Priority 3 (Later): Admin Panel for managing problems and uploading `.txt` test cases.

## Engineering Rules
- Focus strictly on Priority 1 until verified. Do not scaffold Frontend or Admin Panel yet.
- Judge0 containers must run with `privileged: true` so the `isolate` sandbox works properly on Docker/WSL2.
- Keep code clean, modular, and free of redundant comments.
- Use `.env` for configuration and provide `.env.example`.
