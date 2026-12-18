import { pool } from '../db/pool.js';

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export async function listProblems({ userId = null } = {}) {
  const query = userId
    ? `SELECT
         p.id,
         p.title,
         p.difficulty,
         p.time_limit,
         p.memory_limit,
         p.created_at,
         COALESCE(tc.sample_count, 0)::int AS sample_test_cases_count,
         COALESCE(tc.total_count, 0)::int AS total_test_cases,
         us.user_status
       FROM problems p
       LEFT JOIN (
         SELECT
           problem_id,
           COUNT(*) FILTER (WHERE is_sample = TRUE) AS sample_count,
           COUNT(*) AS total_count
         FROM test_cases
         GROUP BY problem_id
       ) tc ON tc.problem_id = p.id
       LEFT JOIN (
         SELECT
           problem_id,
           CASE
             WHEN BOOL_OR(status = 'AC') THEN 'AC'
             ELSE 'ATTEMPTED'
           END AS user_status
         FROM submissions
         WHERE user_id = $1
         GROUP BY problem_id
       ) us ON us.problem_id = p.id
       ORDER BY p.id ASC`
    : `SELECT
         p.id,
         p.title,
         p.difficulty,
         p.time_limit,
         p.memory_limit,
         p.created_at,
         COALESCE(tc.sample_count, 0)::int AS sample_test_cases_count,
         COALESCE(tc.total_count, 0)::int AS total_test_cases,
         NULL::text AS user_status
       FROM problems p
       LEFT JOIN (
         SELECT
           problem_id,
           COUNT(*) FILTER (WHERE is_sample = TRUE) AS sample_count,
           COUNT(*) AS total_count
         FROM test_cases
         GROUP BY problem_id
       ) tc ON tc.problem_id = p.id
       ORDER BY p.id ASC`;

  const result = userId ? await pool.query(query, [userId]) : await pool.query(query);

  return result.rows.map((row) => ({
    id: row.id,
    title: row.title,
    difficulty: row.difficulty,
    time_limit: Number(row.time_limit),
    memory_limit: Number(row.memory_limit),
    sample_test_cases_count: row.sample_test_cases_count,
    total_test_cases: row.total_test_cases,
    user_status: row.user_status ?? null,
    created_at: row.created_at,
  }));
}

export async function getProblemById(id) {
  const parsedId = Number(id);
  if (!Number.isInteger(parsedId) || parsedId <= 0) {
    throw createHttpError(400, 'Problem id must be a positive integer');
  }

  const problemResult = await pool.query(
    `SELECT id, title, description, difficulty, time_limit, memory_limit, created_at
     FROM problems
     WHERE id = $1`,
    [parsedId]
  );

  if (problemResult.rowCount === 0) {
    return null;
  }

  const problem = problemResult.rows[0];

  const [sampleResult, countResult] = await Promise.all([
    pool.query(
      `SELECT id, order_index, input, expected_output
       FROM test_cases
       WHERE problem_id = $1 AND is_sample = TRUE
       ORDER BY order_index ASC, id ASC`,
      [parsedId]
    ),
    pool.query(
      `SELECT COUNT(*)::int AS total_test_cases
       FROM test_cases
       WHERE problem_id = $1`,
      [parsedId]
    ),
  ]);

  return {
    id: problem.id,
    title: problem.title,
    description: problem.description,
    difficulty: problem.difficulty,
    time_limit: Number(problem.time_limit),
    memory_limit: Number(problem.memory_limit),
    total_test_cases: countResult.rows[0].total_test_cases,
    sample_test_cases: sampleResult.rows,
    created_at: problem.created_at,
  };
}
