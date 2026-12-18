import { Router } from 'express';
import { env } from '../config/env.js';
import { judgeRateLimiter } from '../middleware/rateLimit.middleware.js';
import { runTestCaseOnJudge0 } from '../services/judge0.service.js';

const router = Router();

const MAX_CPU_TIME_LIMIT = 5;
const MAX_MEMORY_LIMIT_KB = 256000;

router.post('/', judgeRateLimiter, async (req, res, next) => {
  try {
    const { source_code, stdin = '', language_id, cpu_time_limit, memory_limit } = req.body ?? {};

    if (typeof source_code !== 'string' || source_code.trim().length === 0) {
      res.status(400).json({ error: 'source_code must be a non-empty string' });
      return;
    }

    if (Buffer.byteLength(source_code, 'utf8') > env.limits.maxSourceBytes) {
      res.status(400).json({ error: 'Mã nguồn vượt quá dung lượng tối đa cho phép (64 KB).' });
      return;
    }

    if (stdin !== undefined && stdin !== null && typeof stdin !== 'string') {
      res.status(400).json({ error: 'stdin must be a string' });
      return;
    }

    const safeStdin = typeof stdin === 'string' ? stdin : '';
    if (Buffer.byteLength(safeStdin, 'utf8') > env.limits.maxStdinBytes) {
      res.status(400).json({
        error: 'Dữ liệu đầu vào (stdin) vượt quá dung lượng tối đa cho phép (64 KB).',
      });
      return;
    }

    const resolvedLanguageId =
      language_id !== undefined ? Number(language_id) : env.judge0.cppLanguageId;
    if (!Number.isInteger(resolvedLanguageId) || resolvedLanguageId <= 0) {
      res.status(400).json({ error: 'language_id must be a positive integer' });
      return;
    }

    const rawCpu = cpu_time_limit !== undefined ? Number(cpu_time_limit) : 2;
    const safeCpuLimit =
      Number.isFinite(rawCpu) && rawCpu > 0
        ? Math.min(Math.max(rawCpu, 0.1), MAX_CPU_TIME_LIMIT)
        : 2;

    const rawMem = memory_limit !== undefined ? Number(memory_limit) : 128000;
    const safeMemoryLimit =
      Number.isFinite(rawMem) && rawMem > 0
        ? Math.min(Math.max(Math.round(rawMem), 16000), MAX_MEMORY_LIMIT_KB)
        : 128000;

    const result = await runTestCaseOnJudge0({
      sourceCode: source_code,
      languageId: resolvedLanguageId,
      stdin: safeStdin,
      cpuTimeLimit: safeCpuLimit,
      memoryLimit: safeMemoryLimit,
    });

    res.json({
      status: result.status,
      judge0_status_id: result.judge0_status_id,
      judge0_status_description: result.judge0_status_description,
      stdout: result.stdout,
      stderr: result.stderr,
      compile_output: result.compile_output,
      message: result.message,
      time: result.time,
      memory: result.memory,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
