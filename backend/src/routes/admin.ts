import { Router, Response, NextFunction } from 'express';
import { requireAuth, requireAdmin, AuthRequest } from '../middleware/auth';
import { getMySqlPool } from '../db/connection';

const router = Router();
const MAX_LIVES = 5;

router.use(requireAuth);
router.use(requireAdmin);

router.get('/stats', async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const pool = getMySqlPool();

    const [usersResult] = await pool.query('SELECT COUNT(*) AS count FROM users');
    const [questionsResult] = await pool.query('SELECT COUNT(*) AS count FROM questions');
    const [topicsResult] = await pool.query('SELECT COUNT(*) AS count FROM topics');
    const [sessionsResult] = await pool.query('SELECT COUNT(*) AS count FROM sessions');
    const [completedSessionsResult] = await pool.query("SELECT COUNT(*) AS count FROM sessions WHERE status = 'completed'");
    const [answersResult] = await pool.query('SELECT COUNT(*) AS count FROM session_answers');
    const [correctAnswersResult] = await pool.query('SELECT COUNT(*) AS count FROM session_answers WHERE is_correct = 1');

    const usersRow = (usersResult as any[])[0] ?? { count: 0 };
    const questionsRow = (questionsResult as any[])[0] ?? { count: 0 };
    const topicsRow = (topicsResult as any[])[0] ?? { count: 0 };
    const sessionsRow = (sessionsResult as any[])[0] ?? { count: 0 };
    const completedSessionsRow = (completedSessionsResult as any[])[0] ?? { count: 0 };
    const answersRow = (answersResult as any[])[0] ?? { count: 0 };
    const correctAnswersRow = (correctAnswersResult as any[])[0] ?? { count: 0 };

    const totalUsers = Number(usersRow.count ?? 0);
    const totalQuestions = Number(questionsRow.count ?? 0);
    const totalTopics = Number(topicsRow.count ?? 0);
    const totalSessions = Number(sessionsRow.count ?? 0);
    const completedSessions = Number(completedSessionsRow.count ?? 0);
    const totalAnswers = Number(answersRow.count ?? 0);
    const correctAnswers = Number(correctAnswersRow.count ?? 0);

    res.json({
      totalUsers,
      totalQuestions,
      totalTopics,
      totalSessions,
      completedSessions,
      totalAnswers,
      correctAnswers,
      overallAccuracy: totalAnswers > 0 ? Math.round((correctAnswers / totalAnswers) * 100) : 0,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/users', async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const pool = getMySqlPool();
    const [rows] = await pool.query(
      `
        SELECT
          u.id AS id,
          u.username AS username,
          u.email AS email,
          u.is_admin AS isAdmin,
          u.created_at AS createdAt,
          us.xp AS xp,
          us.level AS level,
          us.streak_days AS streakDays,
          us.lives AS lives,
          us.total_questions_answered AS totalQuestionsAnswered,
          us.total_correct AS totalCorrect
        FROM users u
        LEFT JOIN user_stats us ON u.id = us.user_id
        ORDER BY u.created_at DESC
      `
    );

    res.json(
      (rows as any[]).map((r) => ({
        id: r.id,
        username: r.username,
        email: r.email,
        isAdmin: Number(r.isAdmin) === 1,
        createdAt: Number(r.createdAt),
        xp: Number(r.xp ?? 0),
        level: Number(r.level ?? 1),
        streakDays: Number(r.streakDays ?? 0),
        lives: Number(r.lives ?? 5),
        totalQuestionsAnswered: Number(r.totalQuestionsAnswered ?? 0),
        totalCorrect: Number(r.totalCorrect ?? 0),
      }))
    );
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:userId/admin', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.params;
    const { isAdmin } = req.body;

    if (typeof isAdmin !== 'boolean') {
      res.status(400).json({ error: 'isAdmin must be a boolean' });
      return;
    }

    if (userId === req.user!.userId && !isAdmin) {
      res.status(400).json({ error: 'Cannot remove your own admin role' });
      return;
    }

    const pool = getMySqlPool();
    const [userRows] = await pool.query('SELECT id FROM users WHERE id = ? LIMIT 1', [userId]);
    const user = (userRows as any[])[0] ?? null;
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    await pool.query('UPDATE users SET is_admin = ? WHERE id = ?', [isAdmin ? 1 : 0, userId]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:userId/lives/refill', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.params;
    const pool = getMySqlPool();

    const [userRows] = await pool.query('SELECT id FROM users WHERE id = ? LIMIT 1', [userId]);
    const user = (userRows as any[])[0] ?? null;
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const [statsRows] = await pool.query('SELECT user_id AS userId FROM user_stats WHERE user_id = ? LIMIT 1', [userId]);
    const stats = (statsRows as any[])[0] ?? null;
    if (!stats) {
      res.status(404).json({ error: 'User stats not found' });
      return;
    }

    const now = Date.now();
    await pool.query('UPDATE user_stats SET lives = ?, lives_last_recharged_at = ? WHERE user_id = ?', [MAX_LIVES, now, userId]);

    res.json({ ok: true, lives: MAX_LIVES, livesLastRechargedAt: now });
  } catch (err) {
    next(err);
  }
});

router.delete('/users/:userId', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.params;

    if (userId === req.user!.userId) {
      res.status(400).json({ error: 'Cannot delete your own account' });
      return;
    }

    const pool = getMySqlPool();
    const [userRows] = await pool.query('SELECT id FROM users WHERE id = ? LIMIT 1', [userId]);
    const user = (userRows as any[])[0] ?? null;
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    await pool.query('DELETE FROM users WHERE id = ?', [userId]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get('/questions', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const topicId = req.query.topicId ? parseInt(req.query.topicId as string, 10) : undefined;
    const pool = getMySqlPool();

    if (topicId) {
      const [rows] = await pool.query(
        `
          SELECT
            id,
            topic_id AS topicId,
            difficulty,
            type,
            prompt,
            option_a AS optionA,
            option_b AS optionB,
            option_c AS optionC,
            option_d AS optionD,
            answer,
            image_url AS imageUrl,
            explanation
          FROM questions
          WHERE topic_id = ?
          ORDER BY difficulty, id
        `,
        [topicId]
      );
      res.json(rows);
      return;
    }

    const [rows] = await pool.query(
      `
        SELECT
          id,
          topic_id AS topicId,
          difficulty,
          type,
          prompt,
          option_a AS optionA,
          option_b AS optionB,
          option_c AS optionC,
          option_d AS optionD,
          answer,
          image_url AS imageUrl,
          explanation
        FROM questions
        ORDER BY topic_id, difficulty, id
      `
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/questions', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { topicId, difficulty, type, prompt, optionA, optionB, optionC, optionD, answer, imageUrl, explanation } = req.body;

    if (!topicId || !difficulty || !type || !prompt || !answer) {
      res.status(400).json({ error: 'topicId, difficulty, type, prompt, and answer are required' });
      return;
    }

    const pool = getMySqlPool();
    const [maxResult] = await pool.query('SELECT MAX(id) AS maxId FROM questions');
    const maxRow = (maxResult as any[])[0] ?? { maxId: 0 };
    const nextId = Number(maxRow.maxId ?? 0) + 1;

    await pool.query(
      `
        INSERT INTO questions (
          id, topic_id, difficulty, type, prompt,
          option_a, option_b, option_c, option_d,
          answer, image_url, explanation
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        nextId,
        parseInt(topicId, 10),
        parseInt(difficulty, 10),
        type,
        prompt,
        optionA || null,
        optionB || null,
        optionC || null,
        optionD || null,
        answer,
        imageUrl || null,
        explanation || null,
      ]
    );

    const [createdRows] = await pool.query(
      `
        SELECT
          id,
          topic_id AS topicId,
          difficulty,
          type,
          prompt,
          option_a AS optionA,
          option_b AS optionB,
          option_c AS optionC,
          option_d AS optionD,
          answer,
          image_url AS imageUrl,
          explanation
        FROM questions
        WHERE id = ?
        LIMIT 1
      `,
      [nextId]
    );

    res.status(201).json((createdRows as any[])[0]);
  } catch (err) {
    next(err);
  }
});

router.put('/questions/:questionId', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const questionId = parseInt(req.params.questionId, 10);
    const pool = getMySqlPool();

    const [existingRows] = await pool.query(
      `
        SELECT
          id,
          topic_id AS topicId,
          difficulty,
          type,
          prompt,
          option_a AS optionA,
          option_b AS optionB,
          option_c AS optionC,
          option_d AS optionD,
          answer,
          image_url AS imageUrl,
          explanation
        FROM questions
        WHERE id = ?
        LIMIT 1
      `,
      [questionId]
    );
    const existing = (existingRows as any[])[0] ?? null;

    if (!existing) {
      res.status(404).json({ error: 'Question not found' });
      return;
    }

    const { topicId, difficulty, type, prompt, optionA, optionB, optionC, optionD, answer, imageUrl, explanation } = req.body;

    await pool.query(
      `
        UPDATE questions
        SET
          topic_id = ?,
          difficulty = ?,
          type = ?,
          prompt = ?,
          option_a = ?,
          option_b = ?,
          option_c = ?,
          option_d = ?,
          answer = ?,
          image_url = ?,
          explanation = ?
        WHERE id = ?
      `,
      [
        topicId !== undefined ? parseInt(topicId, 10) : Number(existing.topicId),
        difficulty !== undefined ? parseInt(difficulty, 10) : Number(existing.difficulty),
        type ?? existing.type,
        prompt ?? existing.prompt,
        optionA !== undefined ? (optionA || null) : existing.optionA,
        optionB !== undefined ? (optionB || null) : existing.optionB,
        optionC !== undefined ? (optionC || null) : existing.optionC,
        optionD !== undefined ? (optionD || null) : existing.optionD,
        answer ?? existing.answer,
        imageUrl !== undefined ? (imageUrl || null) : existing.imageUrl,
        explanation !== undefined ? (explanation || null) : existing.explanation,
        questionId,
      ]
    );

    const [updatedRows] = await pool.query(
      `
        SELECT
          id,
          topic_id AS topicId,
          difficulty,
          type,
          prompt,
          option_a AS optionA,
          option_b AS optionB,
          option_c AS optionC,
          option_d AS optionD,
          answer,
          image_url AS imageUrl,
          explanation
        FROM questions
        WHERE id = ?
        LIMIT 1
      `,
      [questionId]
    );

    res.json((updatedRows as any[])[0]);
  } catch (err) {
    next(err);
  }
});

router.delete('/questions/:questionId', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const questionId = parseInt(req.params.questionId, 10);
    const pool = getMySqlPool();

    const [existingRows] = await pool.query('SELECT id FROM questions WHERE id = ? LIMIT 1', [questionId]);
    const existing = (existingRows as any[])[0] ?? null;
    if (!existing) {
      res.status(404).json({ error: 'Question not found' });
      return;
    }

    await pool.query('DELETE FROM questions WHERE id = ?', [questionId]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get('/topics', async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const pool = getMySqlPool();
    const [rows] = await pool.query(
      `
        SELECT
          t.id AS id,
          t.name AS name,
          t.description AS description,
          t.icon_key AS iconKey,
          t.order_index AS orderIndex,
          COUNT(q.id) AS questionCount
        FROM topics t
        LEFT JOIN questions q ON q.topic_id = t.id
        GROUP BY t.id, t.name, t.description, t.icon_key, t.order_index
        ORDER BY t.order_index
      `
    );

    res.json(
      (rows as any[]).map((r) => ({
        id: Number(r.id),
        name: r.name,
        description: r.description,
        iconKey: r.iconKey,
        orderIndex: Number(r.orderIndex),
        questionCount: Number(r.questionCount ?? 0),
      }))
    );
  } catch (err) {
    next(err);
  }
});

router.post('/topics', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { name, description, iconKey } = req.body;

    if (!name || !description || !iconKey) {
      res.status(400).json({ error: 'name, description, and iconKey are required' });
      return;
    }

    const pool = getMySqlPool();
    const [maxIdResult] = await pool.query('SELECT MAX(id) AS maxId FROM topics');
    const [maxOrderResult] = await pool.query('SELECT MAX(order_index) AS maxOrder FROM topics');
    const maxIdRow = (maxIdResult as any[])[0] ?? { maxId: 0 };
    const maxOrderRow = (maxOrderResult as any[])[0] ?? { maxOrder: 0 };
    const nextId = Number(maxIdRow.maxId ?? 0) + 1;
    const nextOrder = Number(maxOrderRow.maxOrder ?? 0) + 1;

    await pool.query(
      'INSERT INTO topics (id, name, description, icon_key, order_index) VALUES (?, ?, ?, ?, ?)',
      [nextId, name, description, iconKey, nextOrder]
    );

    res.status(201).json({
      id: nextId,
      name,
      description,
      iconKey,
      orderIndex: nextOrder,
    });
  } catch (err) {
    next(err);
  }
});

router.put('/topics/:topicId', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const topicId = parseInt(req.params.topicId, 10);
    const pool = getMySqlPool();

    const [existingRows] = await pool.query(
      `
        SELECT
          id,
          name,
          description,
          icon_key AS iconKey,
          order_index AS orderIndex
        FROM topics
        WHERE id = ?
        LIMIT 1
      `,
      [topicId]
    );
    const existing = (existingRows as any[])[0] ?? null;

    if (!existing) {
      res.status(404).json({ error: 'Topic not found' });
      return;
    }

    const { name, description, iconKey } = req.body;

    await pool.query(
      `
        UPDATE topics
        SET
          name = ?,
          description = ?,
          icon_key = ?
        WHERE id = ?
      `,
      [name ?? existing.name, description ?? existing.description, iconKey ?? existing.iconKey, topicId]
    );

    const [updatedRows] = await pool.query(
      `
        SELECT
          id,
          name,
          description,
          icon_key AS iconKey,
          order_index AS orderIndex
        FROM topics
        WHERE id = ?
        LIMIT 1
      `,
      [topicId]
    );

    res.json((updatedRows as any[])[0]);
  } catch (err) {
    next(err);
  }
});

export default router;
