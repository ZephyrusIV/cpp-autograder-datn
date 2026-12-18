import { Router } from 'express';
import { optionalAuth } from '../middleware/auth.middleware.js';
import { judgeRateLimiter } from '../middleware/rateLimit.middleware.js';
import {
  createAndGradeSubmission,
  getSubmissionById,
  listSubmissions,
} from '../services/submission.service.js';

const router = Router();

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const submissions = await listSubmissions({
      problemId: req.query.problem_id,
      limit: req.query.limit,
      userId: req.user?.id ?? null,
    });
    res.json({ submissions });
  } catch (error) {
    next(error);
  }
});

router.post('/', judgeRateLimiter, optionalAuth, async (req, res, next) => {
  try {
    const { problem_id, source_code, language_id } = req.body ?? {};
    const submission = await createAndGradeSubmission({
      problemId: problem_id,
      sourceCode: source_code,
      languageId: language_id,
      userId: req.user?.id ?? null,
    });
    res.status(201).json(submission);
  } catch (error) {
    next(error);
  }
});

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const submission = await getSubmissionById(req.params.id);
    if (!submission) {
      res.status(404).json({ error: `Submission ${req.params.id} not found` });
      return;
    }

    if (submission.user_id !== null) {
      const isOwner = req.user && req.user.id === submission.user_id;
      const isAdmin = req.user && req.user.role === 'admin';
      if (!isOwner && !isAdmin) {
        res.status(403).json({ error: 'You do not have permission to view this submission' });
        return;
      }
    }

    res.json(submission);
  } catch (error) {
    next(error);
  }
});

export default router;
