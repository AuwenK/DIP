import { Router, Response, NextFunction } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { getMySqlPool } from '../db/connection';

const router = Router();
const MAX_LIVES = 5;
const LIFE_REGEN_MS = 1 * 60 * 1000;

router.get('/me', requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const pool = getMySqlPool();

    const [userRows] = await pool.query(
      `
        SELECT id, username, email, is_admin AS isAdmin
        FROM users
        WHERE id = ?
        LIMIT 1
      `,
      [userId]
    );

    const user = (userRows as any[])[0];
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const [statsRows] = await pool.query(
      `
        SELECT
          user_id AS userId,
          xp,
          level,
          streak_days AS streakDays,
          last_activity_date AS lastActivityDate,
          lives,
          lives_last_recharged_at AS livesLastRechargedAt,
          total_questions_answered AS totalQuestionsAnswered,
          total_correct AS totalCorrect
        FROM user_stats
        WHERE user_id = ?
        LIMIT 1
      `,
      [userId]
    );

    let stats = (statsRows as any[])[0] ?? null;
    if (!stats) {
      res.status(404).json({ error: 'User stats not found' });
      return;
    }

    if (Number(stats.lives) < MAX_LIVES) {
      const now = Date.now();
      const elapsed = now - Number(stats.livesLastRechargedAt);
      const livesAdded = Math.min(MAX_LIVES - Number(stats.lives), Math.floor(elapsed / LIFE_REGEN_MS));

      if (livesAdded > 0) {
        const newLives = Number(stats.lives) + livesAdded;
        const newRechargedAt = Number(stats.livesLastRechargedAt) + livesAdded * LIFE_REGEN_MS;

        await pool.query(
          `
            UPDATE user_stats
            SET lives = ?, lives_last_recharged_at = ?
            WHERE user_id = ?
          `,
          [newLives, newRechargedAt, userId]
        );

        stats = {
          ...stats,
          lives: newLives,
          livesLastRechargedAt: newRechargedAt,
        };
      }
    }

    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        isAdmin: Number(user.isAdmin) === 1,
      },
      stats: {
        userId: stats.userId,
        xp: Number(stats.xp),
        level: Number(stats.level),
        streakDays: Number(stats.streakDays),
        lastActivityDate: stats.lastActivityDate,
        lives: Number(stats.lives),
        livesLastRechargedAt: Number(stats.livesLastRechargedAt),
        totalQuestionsAnswered: Number(stats.totalQuestionsAnswered),
        totalCorrect: Number(stats.totalCorrect),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/leaderboard', requireAuth, async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    let rows: Array<{
      userId: string;
      xp: number;
      level: number;
      streakDays: number;
      username: string;
    }>;
    const pool = getMySqlPool();
    const [mysqlRows] = await pool.query(
      `
        SELECT
          us.user_id AS userId,
          us.xp AS xp,
          us.level AS level,
          us.streak_days AS streakDays,
          u.username AS username
        FROM user_stats us
        INNER JOIN users u ON us.user_id = u.id
        ORDER BY us.xp DESC
        LIMIT 20
      `
    );
    rows = mysqlRows as Array<{
      userId: string;
      xp: number;
      level: number;
      streakDays: number;
      username: string;
    }>;

    const leaderboard = rows.map((r, i) => ({
      rank: i + 1,
      username: r.username,
      xp: r.xp,
      level: r.level,
      streakDays: r.streakDays,
    }));

    res.json(leaderboard);
  } catch (err) {
    next(err);
  }
});

export default router;
