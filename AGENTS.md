## Implementation Order (MVP First)
1. Priority 1 (Completed): Docker Compose for Judge0 + App PostgreSQL, Backend API (`POST /api/submissions`, `GET /api/submissions/:id`), and automated test script verifying AC, WA, TLE, and CE.
2. Priority 2 (Current): Backend read APIs + CORS + Student Web UI in `/frontend` with Monaco Editor and submission status display.
3. Priority 3 (Later): Authentication and Admin Panel for managing problems and uploading `.txt` test cases.

## Engineering Rules
- Focus strictly on Priority 2 until verified. Do not implement Authentication or Admin Panel yet.
- Never expose hidden test cases (`is_sample = false`) in public problem-detail APIs.
- Judge0 containers must run with `privileged: true` so the `isolate` sandbox works properly on Docker/WSL2.
- Keep code clean, modular, and free of redundant comments.
- Use `.env` for configuration and provide `.env.example`.
