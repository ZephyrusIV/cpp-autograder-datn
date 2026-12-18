import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

export const authRateLimiter = rateLimit({
  windowMs: env.rateLimit.authWindowMs,
  max: env.rateLimit.authMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Bạn đã gửi quá nhiều yêu cầu đăng nhập/đăng ký. Vui lòng thử lại sau ít phút.',
  },
});

export const judgeRateLimiter = rateLimit({
  windowMs: env.rateLimit.submitWindowMs,
  max: env.rateLimit.submitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Bạn đang gửi yêu cầu chạy thử/nộp bài quá nhanh. Vui lòng chờ một lát rồi thử lại.',
  },
});
