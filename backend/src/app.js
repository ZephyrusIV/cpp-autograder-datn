import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { env } from './config/env.js';
import { pool } from './db/pool.js';
import authRouter from './routes/auth.routes.js';
import adminRouter from './routes/admin.routes.js';
import problemsRouter from './routes/problems.routes.js';
import runRouter from './routes/run.routes.js';
import submissionsRouter from './routes/submissions.routes.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.corsOrigins,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (_req, res, next) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok' });
    } catch (error) {
      next(error);
    }
  });

  app.use('/api/auth', authRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/problems', problemsRouter);
  app.use('/api/run', runRouter);
  app.use('/api/submissions', submissionsRouter);

  app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError) {
      res.status(400).json({ error: `File upload error: ${err.message}` });
      return;
    }

    const statusCode = err.statusCode || 500;
    if (statusCode >= 500) {
      console.error(err);
    }
    res.status(statusCode).json({ error: err.message || 'Internal Server Error' });
  });

  return app;
}
