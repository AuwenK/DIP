import { Router, Response, NextFunction } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import {
  startSession,
  answerQuestion,
  abandonSession,
  getSessionSummary,
  getSessionCurrentQuestion,
} from '../services/sessionServiceMysql';

const router = Router();

// POST /api/sessions - start a new session
router.post('/', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { topicId } = req.body;

    if (!topicId || isNaN(parseInt(topicId, 10))) {
      res.status(400).json({ error: 'topicId is required' });
      return;
    }

    const parsedTopicId = parseInt(topicId, 10);
    const result = await startSession(userId, parsedTopicId);
    res.status(201).json(result);
  } catch (err: any) {
    if (err.message === 'NO_LIVES') {
      res.status(403).json({ error: 'NO_LIVES', nextLifeAt: err.nextLifeAt });
      return;
    }
    if (err.message === 'MODULE_COMPLETE') {
      res.status(403).json({ error: 'MODULE_COMPLETE' });
      return;
    }
    if (err.status) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    next(err);
  }
});

// GET /api/sessions/:sessionId - get current state / question
router.get('/:sessionId', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { sessionId } = req.params;
    const result = await getSessionCurrentQuestion(sessionId, userId);
    res.json(result);
  } catch (err: any) {
    if (err.status) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    next(err);
  }
});

// POST /api/sessions/:sessionId/answer
router.post(
  '/:sessionId/answer',
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const { sessionId } = req.params;
      const { questionId, answer, timeTakenMs } = req.body;

      if (!questionId || !answer) {
        res.status(400).json({ error: 'questionId and answer are required' });
        return;
      }

      const parsedQuestionId = parseInt(questionId, 10);
      const parsedTimeTaken = timeTakenMs ? parseInt(timeTakenMs, 10) : undefined;

      const result = await answerQuestion(sessionId, userId, parsedQuestionId, answer, parsedTimeTaken);
      res.json(result);
    } catch (err: any) {
      if (err.status) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      next(err);
    }
  }
);

// POST /api/sessions/:sessionId/abandon
router.post(
  '/:sessionId/abandon',
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const { sessionId } = req.params;
      await abandonSession(sessionId, userId);
      res.json({ ok: true });
    } catch (err: any) {
      if (err.status) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      next(err);
    }
  }
);

// GET /api/sessions/:sessionId/summary
router.get(
  '/:sessionId/summary',
  requireAuth,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const { sessionId } = req.params;
      const result = await getSessionSummary(sessionId, userId);
      res.json(result);
    } catch (err: any) {
      if (err.status) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      next(err);
    }
  }
);

export default router;
