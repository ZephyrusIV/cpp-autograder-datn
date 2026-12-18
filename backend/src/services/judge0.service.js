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

export async function submitToJudge0({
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
      return {
        token: data.token,
        status: mapJudge0Status(statusId),
        judge0_status_id: statusId,
        judge0_status_description: data.status?.description ?? null,
        time: data.time !== null && data.time !== undefined ? Number(data.time) : null,
        memory: data.memory !== null && data.memory !== undefined ? Number(data.memory) : null,
        stdout: decodeBase64(data.stdout),
        stderr: decodeBase64(data.stderr),
        compile_output: decodeBase64(data.compile_output),
        message: decodeBase64(data.message),
      };
    }

    await sleep(env.judge0.pollIntervalMs);
  }

  throw new Error(`Judge0 polling timed out after ${env.judge0.pollTimeoutMs}ms for token ${token}`);
}

export async function runTestCaseOnJudge0(params) {
  const token = await submitToJudge0(params);
  return pollJudge0Result(token);
}
