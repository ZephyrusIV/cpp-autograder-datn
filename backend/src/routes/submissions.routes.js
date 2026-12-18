import { Router } from 'express';
import { optionalAuth } from '../middleware/auth.middleware.js';
import {
  createAndGradeSubmission,
  getSubmissionById,
  listSubmissions,
} from '../services/submission.service.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const submissions = await listSubmissions({
      problemId: req.query.problem_id,
      limit: req.query.limit,
    });
    res.json({ submissions });
  } catch (error) {
    next(error);
  }
});

router.post('/', optionalAuth, async (req, res, next) => {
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

router.get('/:id', async (req, res, next) => {
  try {
    const submission = await getSubmissionById(req.params.id);
    if (!submission) {
      res.status(404).json({ error: `Submission ${req.params.id} not found` });
      return;
    }
    res.json(submission);
  } catch (error) {
    next(error);
  }
});

export default router;
