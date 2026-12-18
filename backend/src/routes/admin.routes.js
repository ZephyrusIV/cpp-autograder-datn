import { Router } from 'express';
import multer from 'multer';
import { requireAdmin, requireAuth } from '../middleware/auth.middleware.js';
import {
  adminCreateProblem,
  adminCreateTestCase,
  adminDeleteProblem,
  adminDeleteTestCase,
  adminExportSubmissionsCsv,
  adminGetGradebook,
  adminGetStats,
  adminListProblems,
  adminListSubmissions,
  adminListTestCases,
  adminUpdateProblem,
} from '../services/admin.service.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const isTxtExtension = /\.txt$/i.test(file.originalname || '');
    const isPlainText = file.mimetype === 'text/plain' || file.mimetype === 'application/octet-stream';
    if (isTxtExtension || isPlainText) {
      cb(null, true);
      return;
    }
    const err = new Error('Only .txt files are allowed for test case upload');
    err.statusCode = 400;
    cb(err);
  },
});

const uploadTestCasePair = upload.fields([
  { name: 'input_file', maxCount: 1 },
  { name: 'output_file', maxCount: 1 },
]);

function maybeHandleMultipartTestCase(req, res, next) {
  if (req.is('multipart/form-data')) {
    uploadTestCasePair(req, res, next);
    return;
  }
  next();
}

router.use(requireAuth, requireAdmin);

router.get('/stats', async (_req, res, next) => {
  try {
    const stats = await adminGetStats();
    res.json(stats);
  } catch (error) {
    next(error);
  }
});

router.get('/gradebook', async (req, res, next) => {
  try {
    const gradebook = await adminGetGradebook({ q: req.query.q });
    res.json(gradebook);
  } catch (error) {
    next(error);
  }
});

router.get('/submissions/export', async (req, res, next) => {
  try {
    const { csv } = await adminExportSubmissionsCsv({
      problemId: req.query.problem_id,
      status: req.query.status,
    });

    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
    const filename = `bang-diem-submissions-${stamp}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (error) {
    next(error);
  }
});

router.get('/problems', async (_req, res, next) => {
  try {
    const problems = await adminListProblems();
    res.json({ problems });
  } catch (error) {
    next(error);
  }
});

router.post('/problems', async (req, res, next) => {
  try {
    const problem = await adminCreateProblem(req.body);
    res.status(201).json(problem);
  } catch (error) {
    next(error);
  }
});

router.put('/problems/:id', async (req, res, next) => {
  try {
    const problem = await adminUpdateProblem(req.params.id, req.body);
    if (!problem) {
      res.status(404).json({ error: `Problem ${req.params.id} not found` });
      return;
    }
    res.json(problem);
  } catch (error) {
    next(error);
  }
});

router.delete('/problems/:id', async (req, res, next) => {
  try {
    const deleted = await adminDeleteProblem(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: `Problem ${req.params.id} not found` });
      return;
    }
    res.json({ deleted: true, id: Number(req.params.id) });
  } catch (error) {
    next(error);
  }
});

router.get('/problems/:id/test-cases', async (req, res, next) => {
  try {
    const testCases = await adminListTestCases(req.params.id);
    res.json({ test_cases: testCases });
  } catch (error) {
    next(error);
  }
});

router.post('/problems/:id/test-cases', maybeHandleMultipartTestCase, async (req, res, next) => {
  try {
    const isMultipart = req.is('multipart/form-data');
    let input;
    let expectedOutput;

    if (isMultipart) {
      const inputFile = req.files?.input_file?.[0];
      const outputFile = req.files?.output_file?.[0];

      if (!inputFile || !outputFile) {
        res.status(400).json({ error: 'Both input_file and output_file (.txt) are required' });
        return;
      }

      input = inputFile.buffer.toString('utf8');
      expectedOutput = outputFile.buffer.toString('utf8');
    } else {
      input = req.body?.input;
      expectedOutput = req.body?.expected_output;
    }

    const testCase = await adminCreateTestCase(req.params.id, {
      input,
      expectedOutput,
      isSample: req.body?.is_sample,
      orderIndex: req.body?.order_index,
    });

    res.status(201).json(testCase);
  } catch (error) {
    next(error);
  }
});

router.delete('/test-cases/:id', async (req, res, next) => {
  try {
    const deleted = await adminDeleteTestCase(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: `Test case ${req.params.id} not found` });
      return;
    }
    res.json({ deleted: true, id: Number(req.params.id) });
  } catch (error) {
    next(error);
  }
});

router.get('/submissions', async (req, res, next) => {
  try {
    const result = await adminListSubmissions({
      problemId: req.query.problem_id,
      status: req.query.status,
      page: req.query.page,
      limit: req.query.limit,
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
});

export default router;
