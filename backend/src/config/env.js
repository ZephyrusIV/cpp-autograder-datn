import dotenv from 'dotenv';

dotenv.config();

const rawCorsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
const corsOrigins = rawCorsOrigin
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = {
  port: Number(process.env.PORT || 3000),
  corsOrigins,
  jwt: {
    secret: process.env.JWT_SECRET || 'cpp_autograder_dev_jwt_secret_2026',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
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
  },
};
