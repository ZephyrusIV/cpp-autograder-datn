import { pool } from '../db/pool.js';
import { env } from '../config/env.js';
import { createConcurrencyQueue } from '../utils/concurrencyQueue.js';
import { gradeBatchWithJudge0, runTestCaseOnJudge0 } from './judge0.service.js';

const VERDICT_PRIORITY = ['CE', 'IE', 'TLE', 'RE', 'WA', 'AC'];
const SAMPLE_TEXT_MAX_LEN = 2000;
const graderQueue = createConcurrencyQueue(env.grader.concurrency);

export function getGraderQueueStats() {
  return graderQueue.getStats();
}

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function truncateSampleText(value, maxLen = SAMPLE_TEXT_MAX_LEN) {
  if (value === null || value === undefined) {
    return null;
  }
  const str = String(value);
  if (str.length <= maxLen) {
    return str;
  }
  return `${str.slice(0, maxLen)}\n... (đã cắt gọn, tổng ${str.length} ký tự)`;
}

function sanitizeTestCaseResult(tc) {
  const isSample = tc?.is_sample === true;
  const base = {
    test_case_id: tc.test_case_id,
    order_index: tc.order_index,
    is_sample: isSample,
    token: tc.token ?? null,
    status: tc.status,
    judge0_status_id: tc.judge0_status_id ?? null,
    judge0_status_description: tc.judge0_status_description ?? null,
    time: tc.time ?? null,
    memory: tc.memory ?? null,
    compile_output: tc.compile_output ?? null,
    message: tc.message ?? null,
  };

  if (isSample) {
    return {
      ...base,
      input: truncateSampleText(tc.input),
      expected_output: truncateSampleText(tc.expected_output),
      actual_output: truncateSampleText(tc.actual_output !== undefined ? tc.actual_output : tc.stdout),
      stderr: truncateSampleText(tc.stderr),
    };
  }

  return base;
}

function aggregateVerdict(results) {
  const statuses = new Set(results.map((item) => item.status));
  for (const verdict of VERDICT_PRIORITY) {
    if (statuses.has(verdict)) {
      return verdict;
    }
  }
  return 'IE';
}

function formatSubmissionRow(row) {
  const rawResults = Array.isArray(row.test_case_results) ? row.test_case_results : [];
  const testCaseResults = rawResults.map(sanitizeTestCaseResult);
  const passedCount = testCaseResults.filter((tc) => tc.status === 'AC').length;

  return {
    id: row.id,
    problem_id: row.problem_id,
    user_id: row.user_id ?? null,
    source_code: row.source_code,
    language_id: row.language_id,
    status: row.status,
    execution_time: row.execution_time !== null ? Number(row.execution_time) : null,
    memory_used: row.memory_used !== null ? Number(row.memory_used) : null,
    compile_output: row.compile_output,
    passed_test_cases: passedCount,
    total_test_cases: testCaseResults.length,
    test_case_results: testCaseResults,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function createAndGradeSubmission({ problemId, sourceCode, languageId, userId = null }) {
  const parsedProblemId = Number(problemId);
  if (!Number.isInteger(parsedProblemId) || parsedProblemId <= 0) {
    throw createHttpError(400, 'problem_id must be a positive integer');
  }
  if (typeof sourceCode !== 'string' || sourceCode.trim().length === 0) {
    throw createHttpError(400, 'source_code must be a non-empty string');
  }
  if (Buffer.byteLength(sourceCode, 'utf8') > env.limits.maxSourceBytes) {
    throw createHttpError(400, 'Mã nguồn vượt quá dung lượng tối đa cho phép (64 KB).');
  }

  const resolvedLanguageId = languageId !== undefined ? Number(languageId) : env.judge0.cppLanguageId;
  if (!Number.isInteger(resolvedLanguageId) || resolvedLanguageId <= 0) {
    throw createHttpError(400, 'language_id must be a positive integer');
  }

  const problemResult = await pool.query(
    'SELECT id, title, time_limit, memory_limit FROM problems WHERE id = $1',
    [parsedProblemId]
  );
  if (problemResult.rowCount === 0) {
    throw createHttpError(404, `Problem ${parsedProblemId} not found`);
  }
  const problem = problemResult.rows[0];

  const testCasesResult = await pool.query(
    `SELECT id, input, expected_output, is_sample, order_index
     FROM test_cases
     WHERE problem_id = $1
     ORDER BY order_index ASC, id ASC`,
    [parsedProblemId]
  );
  if (testCasesResult.rowCount === 0) {
    throw createHttpError(400, `Problem ${parsedProblemId} has no test cases`);
  }
  const testCases = testCasesResult.rows;

  const insertResult = await pool.query(
    `INSERT INTO submissions (problem_id, user_id, source_code, language_id, status)
     VALUES ($1, $2, $3, $4, 'JUDGING')
     RETURNING id`,
    [parsedProblemId, userId, sourceCode, resolvedLanguageId]
  );
  const submissionId = insertResult.rows[0].id;

  try {
    const formatEvaluatedTestCase = (tc, result) => {
      const isSample = Boolean(tc.is_sample);
      return sanitizeTestCaseResult({
        test_case_id: tc.id,
        order_index: tc.order_index,
        is_sample: isSample,
        ...result,
        ...(isSample
          ? {
              input: tc.input,
              expected_output: tc.expected_output,
              actual_output: result.stdout,
            }
          : {}),
      });
    };

    const buildJudge0Params = (tc) => ({
      sourceCode,
      languageId: resolvedLanguageId,
      stdin: tc.input,
      expectedOutput: tc.expected_output,
      cpuTimeLimit: problem.time_limit,
      memoryLimit: problem.memory_limit,
    });

    const rawResults = await graderQueue.run(async () => {
      const [firstTestCase, ...remainingTestCases] = testCases;
      const firstJudge0Result = await runTestCaseOnJudge0(buildJudge0Params(firstTestCase));
      const firstResult = formatEvaluatedTestCase(firstTestCase, firstJudge0Result);

      if (firstResult.status === 'CE') {
        const skippedResults = remainingTestCases.map((tc) => {
          const isSample = Boolean(tc.is_sample);
          return sanitizeTestCaseResult({
            test_case_id: tc.id,
            order_index: tc.order_index,
            is_sample: isSample,
            token: null,
            status: 'CE',
            judge0_status_id: firstResult.judge0_status_id,
            judge0_status_description: firstResult.judge0_status_description,
            time: null,
            memory: null,
            compile_output: firstResult.compile_output,
            message: firstResult.message,
            ...(isSample
              ? {
                  input: tc.input,
                  expected_output: tc.expected_output,
                  actual_output: null,
                }
              : {}),
          });
        });
        return [firstResult, ...skippedResults];
      }

      if (remainingTestCases.length === 0) {
        return [firstResult];
      }

      if (env.judge0.useBatch) {
        const batchParams = remainingTestCases.map(buildJudge0Params);
        const batchResults = await gradeBatchWithJudge0(batchParams);
        const formattedRemaining = remainingTestCases.map((tc, index) =>
          formatEvaluatedTestCase(tc, batchResults[index])
        );
        return [firstResult, ...formattedRemaining];
      }

      const remainingResults = await Promise.all(
        remainingTestCases.map(async (tc) => {
          const singleResult = await runTestCaseOnJudge0(buildJudge0Params(tc));
          return formatEvaluatedTestCase(tc, singleResult);
        })
      );
      return [firstResult, ...remainingResults];
    });

    const overallStatus = aggregateVerdict(rawResults);
    const times = rawResults.map((r) => r.time).filter((t) => typeof t === 'number' && !Number.isNaN(t));
    const memories = rawResults.map((r) => r.memory).filter((m) => typeof m === 'number' && !Number.isNaN(m));

    const maxTime = times.length > 0 ? Math.max(...times) : null;
    const maxMemory = memories.length > 0 ? Math.max(...memories) : null;
    const compileOutput = rawResults.find((r) => r.compile_output)?.compile_output ?? null;

    const updateResult = await pool.query(
      `UPDATE submissions
       SET status = $1,
           execution_time = $2,
           memory_used = $3,
           compile_output = $4,
           test_case_results = $5::jsonb,
           updated_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [overallStatus, maxTime, maxMemory, compileOutput, JSON.stringify(rawResults), submissionId]
    );

    return formatSubmissionRow(updateResult.rows[0]);
  } catch (error) {
    await pool.query(
      `UPDATE submissions
       SET status = 'IE',
           compile_output = $1,
           updated_at = NOW()
       WHERE id = $2`,
      [error.message, submissionId]
    );
    throw error;
  }
}

export async function listSubmissions({ problemId, limit, userId = null } = {}) {
  if (!userId) {
    return [];
  }

  const parsedLimit = limit !== undefined ? Number(limit) : 20;
  const safeLimit = Number.isInteger(parsedLimit)
    ? Math.min(Math.max(parsedLimit, 1), 50)
    : 20;

  if (problemId !== undefined && problemId !== '') {
    const parsedProblemId = Number(problemId);
    if (!Number.isInteger(parsedProblemId) || parsedProblemId <= 0) {
      throw createHttpError(400, 'problem_id must be a positive integer');
    }

    const result = await pool.query(
      `SELECT *
       FROM submissions
       WHERE user_id = $1 AND problem_id = $2
       ORDER BY created_at DESC, id DESC
       LIMIT $3`,
      [userId, parsedProblemId, safeLimit]
    );
    return result.rows.map(formatSubmissionRow);
  }

  const result = await pool.query(
    `SELECT *
     FROM submissions
     WHERE user_id = $1
     ORDER BY created_at DESC, id DESC
     LIMIT $2`,
    [userId, safeLimit]
  );
  return result.rows.map(formatSubmissionRow);
}

export async function getSubmissionById(id) {
  const parsedId = Number(id);
  if (!Number.isInteger(parsedId) || parsedId <= 0) {
    throw createHttpError(400, 'Submission id must be a positive integer');
  }

  const result = await pool.query('SELECT * FROM submissions WHERE id = $1', [parsedId]);
  if (result.rowCount === 0) {
    return null;
  }
  return formatSubmissionRow(result.rows[0]);
}
