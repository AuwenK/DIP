import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { getMySqlPool } from '../db/connection';
import { config } from '../config';
import { AuthPayload } from '../middleware/auth';

type MySqlUserRow = {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  isAdmin: number;
};

type MySqlStatsRow = {
  userId: string;
  xp: number;
  level: number;
  streakDays: number;
  lastActivityDate: string | null;
  lives: number;
  livesLastRechargedAt: number;
  totalQuestionsAnswered: number;
  totalCorrect: number;
};

export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: '7d' });
}

export async function registerUser(username: string, email: string, password: string) {
  const pool = getMySqlPool();
  const conn = await pool.getConnection();

  try {
    const [emailRows] = await conn.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if ((emailRows as any[]).length > 0) {
      throw Object.assign(new Error('Email already in use'), { status: 409 });
    }

    const [usernameRows] = await conn.query('SELECT id FROM users WHERE username = ? LIMIT 1', [username]);
    if ((usernameRows as any[]).length > 0) {
      throw Object.assign(new Error('Username already taken'), { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const id = uuidv4();
    const now = Date.now();

    await conn.beginTransaction();

    await conn.query(
      `
        INSERT INTO users (id, username, email, password_hash, is_admin, created_at)
        VALUES (?, ?, ?, ?, 0, ?)
      `,
      [id, username, email, passwordHash, now]
    );

    await conn.query(
      `
        INSERT INTO user_stats (
          user_id,
          lives_last_recharged_at
        )
        VALUES (?, ?)
      `,
      [id, now]
    );

    await conn.commit();

    const [userRows] = await conn.query(
      `
        SELECT
          id,
          username,
          email,
          password_hash AS passwordHash,
          is_admin AS isAdmin
        FROM users
        WHERE id = ?
        LIMIT 1
      `,
      [id]
    );

    const [statsRows] = await conn.query(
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
      [id]
    );

    const user = (userRows as MySqlUserRow[])[0];
    const stats = (statsRows as MySqlStatsRow[])[0];

    const token = signToken({ userId: id, email });
    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        isAdmin: Number(user.isAdmin) === 1,
      },
      stats,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function loginUser(email: string, password: string) {
  const pool = getMySqlPool();

  const [userRows] = await pool.query(
    `
      SELECT
        id,
        username,
        email,
        password_hash AS passwordHash,
        is_admin AS isAdmin
      FROM users
      WHERE email = ?
      LIMIT 1
    `,
    [email]
  );

  const user = (userRows as MySqlUserRow[])[0];
  if (!user) {
    throw Object.assign(new Error('Invalid credentials'), { status: 401 });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw Object.assign(new Error('Invalid credentials'), { status: 401 });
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
    [user.id]
  );

  const stats = (statsRows as MySqlStatsRow[])[0];
  if (!stats) {
    throw Object.assign(new Error('User stats missing'), { status: 500 });
  }

  const token = signToken({ userId: user.id, email: user.email });

  return {
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      isAdmin: Number(user.isAdmin) === 1,
    },
    stats,
  };
}
