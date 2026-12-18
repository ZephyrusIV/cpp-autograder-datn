import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import multer from 'multer';
import { env } from './config/env.js';
import { pool } from './db/pool.js';
import { getGraderQueueStats } from './services/submission.service.js';
import authRouter from './routes/auth.routes.js';
import adminRouter from './routes/admin.routes.js';
import problemsRouter from './routes/problems.routes.js';
import runRouter from './routes/run.routes.js';
import submissionsRouter from './routes/submissions.routes.js';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(compression());
  app.use(
    cors({
      origin: env.corsOrigins,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      exposedHeaders: ['Content-Disposition'],
    })
  );
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', async (_req, res, next) => {
    try {
      await pool.query('SELECT 1');
      res.json({
        status: 'ok',
        grader: {
          use_batch: env.judge0.useBatch,
          batch_chunk_size: env.judge0.batchChunkSize,
          concurrency: env.grader.concurrency,
          queue: getGraderQueueStats(),
        },
      });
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

    if (err?.type === 'entity.too.large' || err?.status === 413) {
      res.status(413).json({
        error: 'Dữ liệu gửi lên vượt quá giới hạn dung lượng cho phép (256 KB).',
      });
      return;
    }

    const statusCode = err.statusCode || err.status || 500;
    if (statusCode >= 500) {
      console.error(err);
    }
    res.status(statusCode).json({ error: err.message || 'Internal Server Error' });
  });

  return app;
}
