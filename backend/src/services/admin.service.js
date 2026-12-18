import { pool } from '../db/pool.js';
import { buildAdminSubmissionsCsv } from '../utils/csv.js';

const ALLOWED_DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard']);
const ALLOWED_STATUSES = new Set(['AC', 'WA', 'TLE', 'CE', 'RE', 'IE', 'JUDGING', 'PENDING']);
const EXPORT_MAX_ROWS = 10000;

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export function normalizeTextContent(raw) {
  return String(raw ?? '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
}

function parsePositiveInt(value, fieldName) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw createHttpError(400, `${fieldName} must be a positive integer`);
  }
  return parsed;
}

function parseBooleanFlag(value) {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    return normalized === 'true' || normalized === '1' || normalized === 'yes';
  }
  return Boolean(value);
}

function validateProblemPayload({ title, description, difficulty, time_limit, memory_limit }) {
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanDescription = typeof description === 'string' ? normalizeTextContent(description).trim() : '';
  const cleanDifficulty = typeof difficulty === 'string' ? difficulty.trim() : 'Easy';
  const parsedTimeLimit = time_limit !== undefined ? Number(time_limit) : 1.0;
  const parsedMemoryLimit = memory_limit !== undefined ? Number(memory_limit) : 128000;

  if (cleanTitle.length < 2 || cleanTitle.length > 255) {
    throw createHttpError(400, 'title must be between 2 and 255 characters');
  }
  if (cleanDescription.length === 0) {
    throw createHttpError(400, 'description is required');
  }
  if (!ALLOWED_DIFFICULTIES.has(cleanDifficulty)) {
    throw createHttpError(400, 'difficulty must be Easy, Medium, or Hard');
  }
  if (Number.isNaN(parsedTimeLimit) || parsedTimeLimit < 0.1 || parsedTimeLimit > 15) {
    throw createHttpError(400, 'time_limit must be between 0.1 and 15 seconds');
  }
  if (!Number.isInteger(parsedMemoryLimit) || parsedMemoryLimit < 16000 || parsedMemoryLimit > 512000) {
    throw createHttpError(400, 'memory_limit must be an integer between 16000 and 512000 KB');
  }

  return {
    title: cleanTitle,
    description: cleanDescription,
    difficulty: cleanDifficulty,
    timeLimit: parsedTimeLimit,
    memoryLimit: parsedMemoryLimit,
  };
}

function formatAdminProblem(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    difficulty: row.difficulty,
    time_limit: Number(row.time_limit),
    memory_limit: Number(row.memory_limit),
    sample_test_cases_count: row.sample_test_cases_count ?? 0,
    hidden_test_cases_count: row.hidden_test_cases_count ?? 0,
    total_test_cases: row.total_test_cases ?? 0,
    submissions_count: row.submissions_count ?? 0,
    created_at: row.created_at,
  };
}

export async function adminListProblems() {
  const result = await pool.query(
    `SELECT
       p.id,
       p.title,
       p.description,
       p.difficulty,
       p.time_limit,
       p.memory_limit,
       p.created_at,
       COALESCE(tc.sample_count, 0)::int AS sample_test_cases_count,
       COALESCE(tc.hidden_count, 0)::int AS hidden_test_cases_count,
       COALESCE(tc.total_count, 0)::int AS total_test_cases,
       COALESCE(sub.sub_count, 0)::int AS submissions_count
     FROM problems p
     LEFT JOIN (
       SELECT
         problem_id,
         COUNT(*) FILTER (WHERE is_sample = TRUE) AS sample_count,
         COUNT(*) FILTER (WHERE is_sample = FALSE) AS hidden_count,
         COUNT(*) AS total_count
       FROM test_cases
       GROUP BY problem_id
     ) tc ON tc.problem_id = p.id
     LEFT JOIN (
       SELECT problem_id, COUNT(*) AS sub_count
       FROM submissions
       GROUP BY problem_id
     ) sub ON sub.problem_id = p.id
     ORDER BY p.id ASC`
  );

  return result.rows.map(formatAdminProblem);
}

export async function adminCreateProblem(payload) {
  const validated = validateProblemPayload(payload ?? {});
  const result = await pool.query(
    `INSERT INTO problems (title, description, difficulty, time_limit, memory_limit)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, title, description, difficulty, time_limit, memory_limit, created_at`,
    [
      validated.title,
      validated.description,
      validated.difficulty,
      validated.timeLimit,
      validated.memoryLimit,
    ]
  );

  return formatAdminProblem(result.rows[0]);
}

export async function adminUpdateProblem(id, payload) {
  const problemId = parsePositiveInt(id, 'problem id');
  const validated = validateProblemPayload(payload ?? {});

  const result = await pool.query(
    `UPDATE problems
     SET title = $1,
         description = $2,
         difficulty = $3,
         time_limit = $4,
         memory_limit = $5
     WHERE id = $6
     RETURNING id, title, description, difficulty, time_limit, memory_limit, created_at`,
    [
      validated.title,
      validated.description,
      validated.difficulty,
      validated.timeLimit,
      validated.memoryLimit,
      problemId,
    ]
  );

  if (result.rowCount === 0) {
    return null;
  }
  return formatAdminProblem(result.rows[0]);
}

export async function adminDeleteProblem(id) {
  const problemId = parsePositiveInt(id, 'problem id');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const existing = await client.query('SELECT id FROM problems WHERE id = $1', [problemId]);
    if (existing.rowCount === 0) {
      await client.query('ROLLBACK');
      return false;
    }

    await client.query('DELETE FROM test_cases WHERE problem_id = $1', [problemId]);
    await client.query('DELETE FROM submissions WHERE problem_id = $1', [problemId]);
    await client.query('DELETE FROM problems WHERE id = $1', [problemId]);

    await client.query('COMMIT');
    return true;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function adminListTestCases(problemIdRaw) {
  const problemId = parsePositiveInt(problemIdRaw, 'problem id');
  const problemCheck = await pool.query('SELECT id FROM problems WHERE id = $1', [problemId]);
  if (problemCheck.rowCount === 0) {
    throw createHttpError(404, `Problem ${problemId} not found`);
  }

  const result = await pool.query(
    `SELECT id, problem_id, input, expected_output, is_sample, order_index, created_at
     FROM test_cases
     WHERE problem_id = $1
     ORDER BY order_index ASC, id ASC`,
    [problemId]
  );
  return result.rows;
}

export async function adminCreateTestCase(problemIdRaw, { input, expectedOutput, isSample, orderIndex }) {
  const problemId = parsePositiveInt(problemIdRaw, 'problem id');
  const problemCheck = await pool.query('SELECT id FROM problems WHERE id = $1', [problemId]);
  if (problemCheck.rowCount === 0) {
    throw createHttpError(404, `Problem ${problemId} not found`);
  }

  if (input === undefined || input === null) {
    throw createHttpError(400, 'input is required');
  }
  if (expectedOutput === undefined || expectedOutput === null) {
    throw createHttpError(400, 'expected_output is required');
  }

  const cleanInput = normalizeTextContent(input);
  const cleanExpectedOutput = normalizeTextContent(expectedOutput);
  if (cleanExpectedOutput.trim().length === 0) {
    throw createHttpError(400, 'expected_output must not be empty');
  }

  let resolvedOrderIndex;
  if (orderIndex !== undefined && orderIndex !== null && String(orderIndex).trim() !== '') {
    resolvedOrderIndex = parsePositiveInt(orderIndex, 'order_index');
  } else {
    const maxRes = await pool.query(
      'SELECT COALESCE(MAX(order_index), 0)::int AS max_order FROM test_cases WHERE problem_id = $1',
      [problemId]
    );
    resolvedOrderIndex = maxRes.rows[0].max_order + 1;
  }

  const result = await pool.query(
    `INSERT INTO test_cases (problem_id, input, expected_output, is_sample, order_index)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, problem_id, input, expected_output, is_sample, order_index, created_at`,
    [problemId, cleanInput, cleanExpectedOutput, parseBooleanFlag(isSample), resolvedOrderIndex]
  );
  return result.rows[0];
}

export async function adminDeleteTestCase(testCaseIdRaw) {
  const testCaseId = parsePositiveInt(testCaseIdRaw, 'test case id');
  const result = await pool.query('DELETE FROM test_cases WHERE id = $1 RETURNING id', [testCaseId]);
  return result.rowCount > 0;
}

function buildSubmissionFilters({ problemId, status } = {}) {
  const conditions = [];
  const filterParams = [];

  if (problemId !== undefined && problemId !== '') {
    const parsedProblemId = parsePositiveInt(problemId, 'problem_id');
    filterParams.push(parsedProblemId);
    conditions.push(`s.problem_id = $${filterParams.length}`);
  }

  if (status !== undefined && String(status).trim() !== '') {
    const cleanStatus = String(status).trim().toUpperCase();
    if (!ALLOWED_STATUSES.has(cleanStatus)) {
      throw createHttpError(400, `Invalid status filter: ${status}`);
    }
    filterParams.push(cleanStatus);
    conditions.push(`s.status = $${filterParams.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return { whereClause, filterParams };
}

function formatAdminSubmissionRow(row) {
  const testCaseResults = Array.isArray(row.test_case_results) ? row.test_case_results : [];
  const passedCount = testCaseResults.filter((tc) => tc.status === 'AC').length;

  return {
    id: row.id,
    problem_id: row.problem_id,
    problem_title: row.problem_title,
    user_id: row.user_id ?? null,
    username: row.username ?? null,
    student_name: row.full_name || 'Khách (ẩn danh)',
    language_id: row.language_id,
    status: row.status,
    execution_time: row.execution_time !== null ? Number(row.execution_time) : null,
    memory_used: row.memory_used !== null ? Number(row.memory_used) : null,
    compile_output: row.compile_output,
    source_code: row.source_code,
    passed_test_cases: passedCount,
    total_test_cases: testCaseResults.length,
    test_case_results: testCaseResults,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function adminListSubmissions({ problemId, status, page, limit } = {}) {
  const { whereClause, filterParams } = buildSubmissionFilters({ problemId, status });

  const parsedLimit = limit !== undefined && limit !== '' ? Number(limit) : 20;
  const safeLimit = Number.isInteger(parsedLimit)
    ? Math.min(Math.max(parsedLimit, 1), 100)
    : 20;

  const parsedPage = page !== undefined && page !== '' ? Number(page) : 1;
  const requestedPage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM submissions s
     ${whereClause}`,
    filterParams
  );
  const total = countResult.rows[0]?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const safePage = Math.min(requestedPage, totalPages);
  const offset = (safePage - 1) * safeLimit;

  const queryParams = [...filterParams, safeLimit, offset];
  const limitParamIndex = filterParams.length + 1;
  const offsetParamIndex = filterParams.length + 2;

  const query = `
    SELECT
      s.id,
      s.problem_id,
      p.title AS problem_title,
      s.user_id,
      u.username,
      u.full_name,
      s.language_id,
      s.status,
      s.execution_time,
      s.memory_used,
      s.compile_output,
      s.source_code,
      s.test_case_results,
      s.created_at,
      s.updated_at
    FROM submissions s
    INNER JOIN problems p ON p.id = s.problem_id
    LEFT JOIN users u ON u.id = s.user_id
    ${whereClause}
    ORDER BY s.created_at DESC, s.id DESC
    LIMIT $${limitParamIndex}
    OFFSET $${offsetParamIndex}
  `;

  const result = await pool.query(query, queryParams);
  const submissions = result.rows.map(formatAdminSubmissionRow);

  return {
    submissions,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      total_pages: totalPages,
    },
  };
}

export async function adminExportSubmissionsCsv({ problemId, status } = {}) {
  const { whereClause, filterParams } = buildSubmissionFilters({ problemId, status });
  const queryParams = [...filterParams, EXPORT_MAX_ROWS];
  const limitParamIndex = filterParams.length + 1;

  const query = `
    SELECT
      s.id,
      s.problem_id,
      p.title AS problem_title,
      s.user_id,
      u.username,
      u.full_name,
      s.language_id,
      s.status,
      s.execution_time,
      s.memory_used,
      s.test_case_results,
      s.created_at
    FROM submissions s
    INNER JOIN problems p ON p.id = s.problem_id
    LEFT JOIN users u ON u.id = s.user_id
    ${whereClause}
    ORDER BY s.created_at DESC, s.id DESC
    LIMIT $${limitParamIndex}
  `;

  const result = await pool.query(query, queryParams);
  const formattedRows = result.rows.map(formatAdminSubmissionRow);
  return {
    csv: buildAdminSubmissionsCsv(formattedRows),
    count: formattedRows.length,
  };
}

function escapeLikePattern(value) {
  return String(value).replace(/[\\%_]/g, '\\$&');
}

export async function adminGetGradebook({ q } = {}) {
  const trimmedSearch = typeof q === 'string' ? q.trim() : '';
  const searchPattern = trimmedSearch ? `%${escapeLikePattern(trimmedSearch)}%` : null;

  const [problemsRes, studentsRes] = await Promise.all([
    pool.query('SELECT id, title, difficulty FROM problems ORDER BY id ASC'),
    pool.query(
      `WITH student_problem_status AS (
         SELECT
           s.user_id,
           s.problem_id,
           BOOL_OR(s.status = 'AC') AS is_solved
         FROM submissions s
         WHERE s.user_id IS NOT NULL
         GROUP BY s.user_id, s.problem_id
       ),
       student_problem_agg AS (
         SELECT
           user_id,
           COUNT(*) FILTER (WHERE is_solved)::int AS solved_count,
           COUNT(*) FILTER (WHERE NOT is_solved)::int AS attempted_count,
           COALESCE(
             ARRAY_AGG(problem_id ORDER BY problem_id ASC) FILTER (WHERE is_solved),
             ARRAY[]::int[]
           ) AS solved_problem_ids
         FROM student_problem_status
         GROUP BY user_id
       ),
       student_sub_agg AS (
         SELECT
           user_id,
           COUNT(*)::int AS total_submissions,
           COUNT(*) FILTER (WHERE status = 'AC')::int AS ac_submissions,
           MAX(created_at) AS last_submitted_at
         FROM submissions
         WHERE user_id IS NOT NULL
         GROUP BY user_id
       )
       SELECT
         u.id,
         u.username,
         u.full_name,
         u.created_at,
         COALESCE(pa.solved_count, 0)::int AS solved_count,
         COALESCE(pa.attempted_count, 0)::int AS attempted_count,
         COALESCE(pa.solved_problem_ids, ARRAY[]::int[]) AS solved_problem_ids,
         COALESCE(sa.total_submissions, 0)::int AS total_submissions,
         COALESCE(sa.ac_submissions, 0)::int AS ac_submissions,
         sa.last_submitted_at
       FROM users u
       LEFT JOIN student_problem_agg pa ON pa.user_id = u.id
       LEFT JOIN student_sub_agg sa ON sa.user_id = u.id
       WHERE u.role = 'student'
         AND (
           $1::text IS NULL
           OR u.full_name ILIKE $1 ESCAPE '\\'
           OR u.username ILIKE $1 ESCAPE '\\'
         )
       ORDER BY
         COALESCE(pa.solved_count, 0) DESC,
         CASE
           WHEN COALESCE(sa.total_submissions, 0) > 0
             THEN (COALESCE(sa.ac_submissions, 0)::numeric / sa.total_submissions)
           ELSE 0
         END DESC,
         u.username ASC`,
      [searchPattern]
    ),
  ]);

  const problems = problemsRes.rows;
  const totalProblems = problems.length;

  const students = studentsRes.rows.map((row) => {
    const solvedCount = Number(row.solved_count) || 0;
    const attemptedCount = Number(row.attempted_count) || 0;
    const totalSubmissions = Number(row.total_submissions) || 0;
    const acSubmissions = Number(row.ac_submissions) || 0;
    const acRate =
      totalSubmissions > 0 ? Math.round((acSubmissions / totalSubmissions) * 100) : 0;
    const score10 =
      totalProblems > 0 ? Number(((solvedCount / totalProblems) * 10).toFixed(2)) : 0;

    return {
      id: row.id,
      username: row.username,
      full_name: row.full_name,
      created_at: row.created_at,
      solved_count: solvedCount,
      attempted_count: attemptedCount,
      total_submissions: totalSubmissions,
      ac_submissions: acSubmissions,
      ac_rate: acRate,
      score_10: score10,
      last_submitted_at: row.last_submitted_at ?? null,
      solved_problem_ids: Array.isArray(row.solved_problem_ids) ? row.solved_problem_ids : [],
    };
  });

  return {
    total_problems: totalProblems,
    problems,
    students,
  };
}

export async function adminGetStats() {
  const [countsRes, statusRes, problemStatsRes] = await Promise.all([
    pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM problems) AS total_problems,
        (SELECT COUNT(*)::int FROM users WHERE role = 'student') AS total_students,
        (SELECT COUNT(*)::int FROM submissions) AS total_submissions,
        (SELECT COUNT(*)::int FROM submissions WHERE status = 'AC') AS total_ac
    `),
    pool.query(`
      SELECT status, COUNT(*)::int AS count
      FROM submissions
      GROUP BY status
    `),
    pool.query(`
      SELECT
        p.id,
        p.title,
        p.difficulty,
        COUNT(s.id)::int AS total_submissions,
        COUNT(s.id) FILTER (WHERE s.status = 'AC')::int AS ac_submissions
      FROM problems p
      LEFT JOIN submissions s ON s.problem_id = p.id
      GROUP BY p.id
      ORDER BY p.id ASC
    `),
  ]);

  const counts = countsRes.rows[0];
  const totalSubmissions = counts.total_submissions ?? 0;
  const totalAc = counts.total_ac ?? 0;

  const statusDistribution = {
    AC: 0,
    WA: 0,
    TLE: 0,
    CE: 0,
    RE: 0,
    IE: 0,
  };

  for (const row of statusRes.rows) {
    if (Object.prototype.hasOwnProperty.call(statusDistribution, row.status)) {
      statusDistribution[row.status] = row.count;
    }
  }

  const problemStats = problemStatsRes.rows.map((row) => ({
    id: row.id,
    title: row.title,
    difficulty: row.difficulty,
    total_submissions: row.total_submissions,
    ac_submissions: row.ac_submissions,
    ac_rate:
      row.total_submissions > 0
        ? Math.round((row.ac_submissions / row.total_submissions) * 100)
        : 0,
  }));

  return {
    summary: {
      total_problems: counts.total_problems ?? 0,
      total_students: counts.total_students ?? 0,
      total_submissions: totalSubmissions,
      total_ac: totalAc,
      ac_rate: totalSubmissions > 0 ? Math.round((totalAc / totalSubmissions) * 100) : 0,
    },
    status_distribution: statusDistribution,
    problem_stats: problemStats,
  };
}
