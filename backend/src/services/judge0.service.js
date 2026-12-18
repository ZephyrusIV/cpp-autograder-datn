import { env } from '../config/env.js';

const TERMINAL_MIN_STATUS_ID = 3;
const RESULT_FIELDS = 'token,status,time,memory,stdout,stderr,compile_output,message';

function encodeBase64(value) {
  return Buffer.from(value ?? '', 'utf8').toString('base64');
}

function decodeBase64(value) {
  if (value === null || value === undefined) {
    return null;
  }
  return Buffer.from(value, 'base64').toString('utf8');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function mapJudge0Status(statusId) {
  switch (statusId) {
    case 3:
      return 'AC';
    case 4:
      return 'WA';
    case 5:
      return 'TLE';
    case 6:
      return 'CE';
    case 13:
      return 'IE';
    case 7:
    case 8:
    case 9:
    case 10:
    case 11:
    case 12:
    case 14:
      return 'RE';
    default:
      return 'IE';
  }
}

function buildJudge0Payload({
  sourceCode,
  languageId,
  stdin = '',
  expectedOutput,
  cpuTimeLimit,
  memoryLimit,
}) {
  const cpuLimit = Number(cpuTimeLimit);
  const wallTimeLimit = Math.max(cpuLimit * 2, cpuLimit + 1);

  const payload = {
    source_code: encodeBase64(sourceCode),
    language_id: languageId,
    stdin: encodeBase64(stdin),
    cpu_time_limit: cpuLimit,
    wall_time_limit: wallTimeLimit,
    memory_limit: Number(memoryLimit),
  };

  if (expectedOutput !== undefined && expectedOutput !== null) {
    payload.expected_output = encodeBase64(expectedOutput);
  }

  return payload;
}

function formatJudge0Result(data) {
  const statusId = data.status?.id;
  return {
    token: data.token ?? null,
    status: mapJudge0Status(statusId),
    judge0_status_id: statusId ?? null,
    judge0_status_description: data.status?.description ?? null,
    time: data.time !== null && data.time !== undefined ? Number(data.time) : null,
    memory: data.memory !== null && data.memory !== undefined ? Number(data.memory) : null,
    stdout: decodeBase64(data.stdout),
    stderr: decodeBase64(data.stderr),
    compile_output: decodeBase64(data.compile_output),
    message: decodeBase64(data.message),
  };
}

export async function submitToJudge0(params) {
  const payload = buildJudge0Payload(params);

  const response = await fetch(`${env.judge0.url}/submissions?base64_encoded=true&wait=false`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Judge0 submission failed (${response.status}): ${body}`);
  }

  const data = await response.json();
  if (!data.token) {
    throw new Error('Judge0 did not return a submission token');
  }
  return data.token;
}

export async function pollJudge0Result(token) {
  const deadline = Date.now() + env.judge0.pollTimeoutMs;

  while (Date.now() < deadline) {
    const response = await fetch(
      `${env.judge0.url}/submissions/${token}?base64_encoded=true&fields=${RESULT_FIELDS}`
    );

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Judge0 polling failed (${response.status}): ${body}`);
    }

    const data = await response.json();
    const statusId = data.status?.id;

    if (typeof statusId === 'number' && statusId >= TERMINAL_MIN_STATUS_ID) {
      return formatJudge0Result(data);
    }

    await sleep(env.judge0.pollIntervalMs);
  }

  throw new Error(`Judge0 polling timed out after ${env.judge0.pollTimeoutMs}ms for token ${token}`);
}

export async function runTestCaseOnJudge0(params) {
  const token = await submitToJudge0(params);
  return pollJudge0Result(token);
}

async function submitBatchToJudge0(items) {
  const submissions = items.map(buildJudge0Payload);

  const response = await fetch(`${env.judge0.url}/submissions/batch?base64_encoded=true`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ submissions }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Judge0 batch submission failed (${response.status}): ${body}`);
  }

  const data = await response.json();
  if (!Array.isArray(data) || data.length !== items.length) {
    throw new Error(
      `Judge0 batch submission returned unexpected token count (expected ${items.length})`
    );
  }

  const tokens = data.map((entry, idx) => {
    if (!entry?.token) {
      throw new Error(`Judge0 batch submission missing token at index ${idx}`);
    }
    return entry.token;
  });

  return tokens;
}

async function pollJudge0BatchResults(tokens) {
  const pendingTokens = new Set(tokens);
  const resultsByToken = new Map();
  const deadline = Date.now() + env.judge0.pollTimeoutMs;

  while (pendingTokens.size > 0 && Date.now() < deadline) {
    const tokenQuery = encodeURIComponent(Array.from(pendingTokens).join(','));
    const response = await fetch(
      `${env.judge0.url}/submissions/batch?tokens=${tokenQuery}&base64_encoded=true&fields=${RESULT_FIELDS}`
    );

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Judge0 batch polling failed (${response.status}): ${body}`);
    }

    const data = await response.json();
    const batchItems = Array.isArray(data?.submissions) ? data.submissions : [];

    for (const item of batchItems) {
      const itemToken = item?.token;
      const statusId = item?.status?.id;
      if (
        typeof itemToken === 'string' &&
        itemToken.length > 0 &&
        typeof statusId === 'number' &&
        statusId >= TERMINAL_MIN_STATUS_ID
      ) {
        resultsByToken.set(itemToken, formatJudge0Result(item));
        pendingTokens.delete(itemToken);
      }
    }

    if (pendingTokens.size > 0) {
      await sleep(env.judge0.pollIntervalMs);
    }
  }

  if (pendingTokens.size > 0) {
    throw new Error(
      `Judge0 batch polling timed out after ${env.judge0.pollTimeoutMs}ms (${pendingTokens.size}/${tokens.length} pending)`
    );
  }

  return tokens.map((token) => {
    const result = resultsByToken.get(token);
    if (!result) {
      throw new Error(`Judge0 batch polling missing decoded result for token ${token}`);
    }
    return result;
  });
}

export async function gradeBatchWithJudge0(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return [];
  }

  const chunkSize = env.judge0.batchChunkSize;
  const allResults = [];

  for (let offset = 0; offset < items.length; offset += chunkSize) {
    const chunk = items.slice(offset, offset + chunkSize);
    const tokens = await submitBatchToJudge0(chunk);
    const chunkResults = await pollJudge0BatchResults(tokens);
    allResults.push(...chunkResults);
  }

  if (allResults.length !== items.length) {
    throw new Error(
      `Judge0 batch grading count mismatch: expected ${items.length}, received ${allResults.length}`
    );
  }

  return allResults;
}
