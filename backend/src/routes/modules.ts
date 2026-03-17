import { Router, Response, NextFunction } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { getMySqlPool } from '../db/connection';

const router = Router();

router.get('/', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const pool = getMySqlPool();

    const [rows] = await pool.query(
      `
        SELECT
          t.id,
          t.name,
          t.description,
          t.icon_key AS iconKey,
          t.order_index AS orderIndex,
          (SELECT COUNT(*) FROM questions q WHERE q.topic_id = t.id) AS totalQuestions,
          ump.questions_seen AS questionsSeen,
          ump.questions_correct AS questionsCorrect,
          ump.current_difficulty AS currentDifficulty,
          ump.xp_earned AS xpEarned,
          ump.last_attempted_at AS lastAttemptedAt,
          (SELECT COUNT(*) FROM user_question_progress uqp
           INNER JOIN questions q2 ON q2.id = uqp.question_id
           WHERE uqp.user_id = ? AND q2.topic_id = t.id AND uqp.answered_correctly = 1) AS correctCount
        FROM topics t
        LEFT JOIN user_module_progress ump
          ON ump.topic_id = t.id AND ump.user_id = ?
        ORDER BY t.order_index ASC
      `,
      [userId, userId]
    );

    const result = (rows as any[]).map((r) => {
      const totalQ = Number(r.totalQuestions ?? 0);
      const correctCount = Number(r.correctCount ?? 0);
      return {
        id: Number(r.id),
        name: r.name,
        description: r.description,
        iconKey: r.iconKey,
        totalQuestions: totalQ,
        progress: r.questionsSeen === null
          ? null
          : {
              questionsSeen: Number(r.questionsSeen ?? 0),
              questionsCorrect: Number(r.questionsCorrect ?? 0),
              currentDifficulty: Number(r.currentDifficulty ?? 1),
              xpEarned: Number(r.xpEarned ?? 0),
              completed: totalQ > 0 && correctCount >= totalQ,
              lastAttemptedAt: r.lastAttemptedAt === null ? null : Number(r.lastAttemptedAt),
            },
      };
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/:topicId', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const topicId = parseInt(req.params.topicId, 10);

    if (isNaN(topicId)) {
      res.status(400).json({ error: 'Invalid topicId' });
      return;
    }
    const pool = getMySqlPool();

    const [topicRows] = await pool.query(
      `
        SELECT id, name, description, icon_key AS iconKey, order_index AS orderIndex
        FROM topics
        WHERE id = ?
        LIMIT 1
      `,
      [topicId]
    );

    const topic = (topicRows as any[])[0] ?? null;
    if (!topic) {
      res.status(404).json({ error: 'Topic not found' });
      return;
    }

    const [totalRows] = await pool.query(
      'SELECT COUNT(*) AS totalQuestions FROM questions WHERE topic_id = ?',
      [topicId]
    );
    const totalQuestions = Number((totalRows as any[])[0]?.totalQuestions ?? 0);

    const [progressRows] = await pool.query(
      `
        SELECT
          questions_seen AS questionsSeen,
          questions_correct AS questionsCorrect,
          current_difficulty AS currentDifficulty,
          xp_earned AS xpEarned,
          completed,
          last_attempted_at AS lastAttemptedAt
        FROM user_module_progress
        WHERE user_id = ? AND topic_id = ?
        LIMIT 1
      `,
      [userId, topicId]
    );

    const progressRow = (progressRows as any[])[0] ?? null;

    const [correctRows] = await pool.query(
      `SELECT COUNT(*) AS cnt FROM user_question_progress uqp
       INNER JOIN questions q ON q.id = uqp.question_id
       WHERE uqp.user_id = ? AND q.topic_id = ? AND uqp.answered_correctly = 1`,
      [userId, topicId]
    );
    const correctCount = Number((correctRows as any[])[0]?.cnt ?? 0);

    const [difficultyRows] = await pool.query(
      `
        SELECT difficulty, COUNT(*) AS cnt
        FROM questions
        WHERE topic_id = ?
        GROUP BY difficulty
      `,
      [topicId]
    );

    const difficultyBreakdown: Record<number, number> = {};
    for (const row of difficultyRows as any[]) {
      difficultyBreakdown[Number(row.difficulty)] = Number(row.cnt ?? 0);
    }

    res.json({
      topic: {
        id: Number(topic.id),
        name: topic.name,
        description: topic.description,
        iconKey: topic.iconKey,
        orderIndex: Number(topic.orderIndex),
      },
      progress: progressRow
        ? {
            questionsSeen: Number(progressRow.questionsSeen ?? 0),
            questionsCorrect: Number(progressRow.questionsCorrect ?? 0),
            currentDifficulty: Number(progressRow.currentDifficulty ?? 1),
            xpEarned: Number(progressRow.xpEarned ?? 0),
            completed: totalQuestions > 0 && correctCount >= totalQuestions,
            lastAttemptedAt:
              progressRow.lastAttemptedAt === null ? null : Number(progressRow.lastAttemptedAt),
          }
        : null,
      totalQuestions,
      difficultyBreakdown,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
