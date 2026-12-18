import { pool } from '../db/pool.js';

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export async function listProblems() {
  const result = await pool.query(
    `SELECT
       p.id,
       p.title,
       p.difficulty,
       p.time_limit,
       p.memory_limit,
       p.created_at,
       COUNT(tc.id) FILTER (WHERE tc.is_sample = TRUE)::int AS sample_test_cases_count,
       COUNT(tc.id)::int AS total_test_cases
     FROM problems p
     LEFT JOIN test_cases tc ON tc.problem_id = p.id
     GROUP BY p.id
     ORDER BY p.id ASC`
  );

  return result.rows.map((row) => ({
    id: row.id,
    title: row.title,
    difficulty: row.difficulty,
    time_limit: Number(row.time_limit),
    memory_limit: Number(row.memory_limit),
    sample_test_cases_count: row.sample_test_cases_count,
    total_test_cases: row.total_test_cases,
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
