import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { loginUser, registerStudent } from '../services/auth.service.js';

const router = Router();

router.post('/register', async (req, res, next) => {
  try {
    const { username, full_name, password } = req.body ?? {};
    const result = await registerStudent({
      username,
      fullName: full_name,
      password,
    });
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body ?? {};
    const result = await loginUser({ username, password });
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
