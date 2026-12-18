import dotenv from 'dotenv';

dotenv.config();

const rawCorsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
const corsOrigins = rawCorsOrigin
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

function parseBooleanEnv(value, defaultValue = true) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return defaultValue;
  }
  const normalized = String(value).trim().toLowerCase();
  if (['false', '0', 'no', 'off'].includes(normalized)) {
    return false;
  }
  if (['true', '1', 'yes', 'on'].includes(normalized)) {
    return true;
  }
  return defaultValue;
}

function parseClampedInt(value, defaultValue, min, max) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) {
    return defaultValue;
  }
  return Math.min(Math.max(parsed, min), max);
}

export const env = {
  port: Number(process.env.PORT || 3000),
  corsOrigins,
  jwt: {
    secret: process.env.JWT_SECRET || 'cpp_autograder_dev_jwt_secret_2026',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  rateLimit: {
    authWindowMs: Number(process.env.RATE_LIMIT_AUTH_WINDOW_MS || 15 * 60 * 1000),
    authMax: Number(process.env.RATE_LIMIT_AUTH_MAX || 15),
    submitWindowMs: Number(process.env.RATE_LIMIT_SUBMIT_WINDOW_MS || 60 * 1000),
    submitMax: Number(process.env.RATE_LIMIT_SUBMIT_MAX || 30),
  },
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || 'grader',
    password: process.env.DB_PASSWORD || 'grader_secret',
    database: process.env.DB_NAME || 'cpp_grader',
  },
  judge0: {
    url: (process.env.JUDGE0_URL || 'http://localhost:2358').replace(/\/+$/, ''),
    cppLanguageId: Number(process.env.JUDGE0_CPP_LANGUAGE_ID || 54),
    pollIntervalMs: Number(process.env.JUDGE0_POLL_INTERVAL_MS || 300),
    pollTimeoutMs: Number(process.env.JUDGE0_POLL_TIMEOUT_MS || 30000),
    useBatch: parseBooleanEnv(process.env.JUDGE0_USE_BATCH, true),
    batchChunkSize: parseClampedInt(process.env.JUDGE0_BATCH_CHUNK_SIZE, 20, 1, 20),
  },
  grader: {
    concurrency: parseClampedInt(process.env.GRADER_CONCURRENCY, 4, 1, 32),
  },
  limits: {
    maxSourceBytes: 64 * 1024,
    maxStdinBytes: 64 * 1024,
  },
};
