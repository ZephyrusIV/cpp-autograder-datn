-- Priority Pack A: Idempotent composite indexes for student status & admin submission pagination

CREATE INDEX IF NOT EXISTS idx_submissions_user_problem_status
  ON submissions (user_id, problem_id, status)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_submissions_created_id_desc
  ON submissions (created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_submissions_problem_status_created
  ON submissions (problem_id, status, created_at DESC, id DESC);
