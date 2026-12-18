import dotenv from 'dotenv';
import { performance } from 'node:perf_hooks';
import { pool } from '../src/db/pool.js';

dotenv.config();

const DEFAULT_AC_CODE = `#include <iostream>
using namespace std;

int main() {
    long long a, b;
    if (cin >> a >> b) {
        cout << (a + b) << "\\n";
    }
    return 0;
}
`;

const CE_CODE = `#include <iostream>
using namespace std;

int main() {
    cout << "missing semicolon"
    return 0;
}
`;

function parseArgs(argv) {
  const options = {
    concurrency: 10,
    problemId: 1,
    baseUrl: (process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(
      /\/+$/,
      ''
    ),
  };

  for (const arg of argv) {
    if (arg.startsWith('--concurrency=')) {
      const value = Number(arg.split('=')[1]);
      if (Number.isInteger(value) && value > 0) {
        options.concurrency = value;
      }
    } else if (arg.startsWith('--problem=')) {
      const value = Number(arg.split('=')[1]);
      if (Number.isInteger(value) && value > 0) {
        options.problemId = value;
      }
    } else if (arg.startsWith('--url=')) {
      const value = arg.slice('--url='.length).trim();
      if (value) {
        options.baseUrl = value.replace(/\/+$/, '');
      }
    }
  }

  return options;
}

function percentile(sortedValues, p) {
  if (sortedValues.length === 0) {
    return 0;
  }
  const index = Math.min(
    sortedValues.length - 1,
    Math.max(0, Math.ceil((p / 100) * sortedValues.length) - 1)
  );
  return sortedValues[index];
}

function formatMs(ms) {
  return `${ms.toFixed(1)} ms`;
}

async function sendSubmission(baseUrl, problemId, sourceCode) {
  const startedAt = performance.now();
  try {
    const response = await fetch(`${baseUrl}/api/submissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        problem_id: problemId,
        source_code: sourceCode,
      }),
    });

    const elapsedMs = performance.now() - startedAt;
    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    return {
      ok: response.ok,
      httpStatus: response.status,
      elapsedMs,
      id: payload?.id ?? null,
      verdict: payload?.status ?? null,
      passed: payload?.passed_test_cases ?? null,
      total: payload?.total_test_cases ?? null,
      error: payload?.error ?? null,
    };
  } catch (error) {
    return {
      ok: false,
      httpStatus: 0,
      elapsedMs: performance.now() - startedAt,
      id: null,
      verdict: null,
      passed: null,
      total: null,
      error: error.message,
    };
  }
}

async function runBenchmark() {
  const { concurrency, problemId, baseUrl } = parseArgs(process.argv.slice(2));
  const createdIds = [];

  console.log('=== C++ AutoGrader Benchmark ===');
  console.log(`Target API   : ${baseUrl}`);
  console.log(`Problem ID   : #${problemId}`);
  console.log(`Concurrency  : ${concurrency} simultaneous AC submissions + 1 Fail-fast CE`);

  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    if (!healthRes.ok) {
      throw new Error(`Health check failed (${healthRes.status})`);
    }
    const health = await healthRes.json();
    const graderInfo = health.grader || {};
    const modeLabel =
      graderInfo.use_batch === true
        ? `Batch API (chunk <= ${graderInfo.batch_chunk_size ?? 20})`
        : graderInfo.use_batch === false
          ? 'Single-test Parallel (JUDGE0_USE_BATCH=false)'
          : 'Unknown';

    console.log(`Server Mode  : ${modeLabel}`);
    console.log(`Queue Limit  : GRADER_CONCURRENCY=${graderInfo.concurrency ?? 'N/A'}\n`);

    const burstStart = performance.now();
    const burstResults = await Promise.all(
      Array.from({ length: concurrency }, () =>
        sendSubmission(baseUrl, problemId, DEFAULT_AC_CODE)
      )
    );
    const totalWallMs = performance.now() - burstStart;

    for (const r of burstResults) {
      if (Number.isInteger(r.id)) {
        createdIds.push(r.id);
      }
    }

    const rateLimitedCount = burstResults.filter((r) => r.httpStatus === 429).length;
    const successResults = burstResults.filter((r) => r.ok && r.verdict === 'AC');
    const failedResults = burstResults.filter((r) => !r.ok || r.verdict !== 'AC');

    const latencies = successResults.map((r) => r.elapsedMs).sort((a, b) => a - b);
    const minMs = latencies.length > 0 ? latencies[0] : 0;
    const maxMs = latencies.length > 0 ? latencies[latencies.length - 1] : 0;
    const avgMs =
      latencies.length > 0
        ? latencies.reduce((sum, value) => sum + value, 0) / latencies.length
        : 0;
    const p50Ms = percentile(latencies, 50);
    const p95Ms = percentile(latencies, 95);
    const throughput = totalWallMs > 0 ? (successResults.length / (totalWallMs / 1000)).toFixed(2) : '0.00';

    const ceResult = await sendSubmission(baseUrl, problemId, CE_CODE);
    if (Number.isInteger(ceResult.id)) {
      createdIds.push(ceResult.id);
    }
    const ceRateLimited = ceResult.httpStatus === 429;

    console.table([
      {
        Metric: 'Mode',
        Value: modeLabel,
      },
      {
        Metric: 'Success / Failed (AC Burst)',
        Value: `${successResults.length} / ${failedResults.length} (total ${concurrency})`,
      },
      {
        Metric: 'HTTP 429 (Rate Limited)',
        Value: `${rateLimitedCount + (ceRateLimited ? 1 : 0)}`,
      },
      {
        Metric: 'Total Wall Time',
        Value: formatMs(totalWallMs),
      },
      {
        Metric: 'Throughput',
        Value: `${throughput} req/s`,
      },
      {
        Metric: 'Latency Min / Avg',
        Value: `${formatMs(minMs)} / ${formatMs(avgMs)}`,
      },
      {
        Metric: 'Latency P50 / P95 / Max',
        Value: `${formatMs(p50Ms)} / ${formatMs(p95Ms)} / ${formatMs(maxMs)}`,
      },
      {
        Metric: 'Fail-fast CE Check',
        Value: ceRateLimited
          ? 'HTTP 429 (Rate Limited)'
          : `${ceResult.verdict || 'ERR'} (${ceResult.passed ?? '?'}/${ceResult.total ?? '?'}) in ${formatMs(ceResult.elapsedMs)}`,
      },
    ]);

    if (rateLimitedCount > 0 || ceRateLimited) {
      console.warn(
        `\n[WARNING] Detected HTTP 429 Rate Limit (${rateLimitedCount + (ceRateLimited ? 1 : 0)} requests). ` +
          'Wait for the rate-limit window to reset or lower --concurrency.'
      );
    }

    if (failedResults.length > 0) {
      console.error('\nFailed submission details:');
      for (const item of failedResults) {
        console.error(
          `  HTTP ${item.httpStatus} | verdict=${item.verdict} | error=${item.error || 'N/A'}`
        );
      }
      process.exitCode = 1;
    }

    if (!ceResult.ok || ceResult.verdict !== 'CE') {
      console.error(
        `\n[FAIL] Expected Fail-fast CE verdict, got HTTP ${ceResult.httpStatus}, verdict=${ceResult.verdict}`
      );
      process.exitCode = 1;
    }
  } finally {
    if (createdIds.length > 0) {
      await pool.query('DELETE FROM submissions WHERE id = ANY($1::int[])', [createdIds]);
      console.log(`Cleaned up ${createdIds.length} temporary benchmark submissions.`);
    }
    await pool.end();
  }
}

runBenchmark().catch((error) => {
  console.error('Benchmark execution failed:', error);
  process.exit(1);
});
