import { Router } from 'express';
import { getProblemById, listProblems } from '../services/problem.service.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const problems = await listProblems();
    res.json({ problems });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const problem = await getProblemById(req.params.id);
    if (!problem) {
      res.status(404).json({ error: `Problem ${req.params.id} not found` });
      return;
    }
    res.json(problem);
  } catch (error) {
    next(error);
  }
});

export default router;
