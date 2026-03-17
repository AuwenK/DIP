import { v4 as uuidv4 } from 'uuid';
import { getMySqlPool } from '../db/connection';
import {
  XP_BY_DIFFICULTY,
  getStreakMultiplier,
  computeLevel,
} from './gamificationService';

export const QUESTIONS_PER_SESSION = 10;
const MAX_LIVES = 5;
const LIFE_REGEN_MS = 1 * 60 * 1000;

type SessionRow = {
  id: string;
  user_id: string;
  topic_id: number;
  status: string;
  started_at: number;
  ended_at: number | null;
  initial_difficulty: number;
  final_difficulty: number | null;
  xp_earned: number;
  lives_lost: number;
  questions_answered: number;
  correct_count: number;
  current_difficulty: number;
  consecutive_correct: number;
  consecutive_wrong: number;
};

type StatsRow = {
  user_id: string;
  xp: number;
  level: number;
  streak_days: number;
  last_activity_date: string | null;
  lives: number;
  lives_last_recharged_at: number;
  total_questions_answered: number;
  total_correct: number;
};

type QuestionRow = {
  id: number;
  topic_id: number;
  difficulty: number;
  type: 'mcq' | 'long';
  prompt: string;
  option_a: string | null;
  option_b: string | null;
  option_c: string | null;
  option_d: string | null;
  answer: string;
  image_url: string | null;
  explanation: string | null;
};

function buildSessionState(session: SessionRow, stats: StatsRow | null) {
  return {
    questionsAnswered: session.questions_answered,
    totalQuestions: QUESTIONS_PER_SESSION,
    correctCount: session.correct_count,
    currentDifficulty: session.current_difficulty,
    xpEarned: session.xp_earned,
    lives: stats?.lives ?? 5,
    status: session.status,
  };
}

function formatQuestion(q: QuestionRow) {
  return {
    id: q.id,
    topicId: q.topic_id,
    difficulty: q.difficulty,
    type: q.type,
    prompt: q.prompt,
    options:
      q.type === 'mcq'
        ? {
            A: q.option_a,
            B: q.option_b,
            C: q.option_c,
            D: q.option_d,
          }
        : null,
    imageUrl: q.image_url,
  };
}

async function getStats(userId: string): Promise<StatsRow | null> {
  const pool = getMySqlPool();
  const [rows] = await pool.query(
    `
      SELECT
        user_id,
        xp,
        level,
        streak_days,
        last_activity_date,
        lives,
        lives_last_recharged_at,
        total_questions_answered,
        total_correct
      FROM user_stats
      WHERE user_id = ?
      LIMIT 1
    `,
    [userId]
  );
  return (rows as StatsRow[])[0] ?? null;
}

async function getSession(sessionId: string): Promise<SessionRow | null> {
  const pool = getMySqlPool();
  const [rows] = await pool.query('SELECT * FROM sessions WHERE id = ? LIMIT 1', [sessionId]);
  return (rows as SessionRow[])[0] ?? null;
}

async function getQuestion(questionId: number): Promise<QuestionRow | null> {
  const pool = getMySqlPool();
  const [rows] = await pool.query('SELECT * FROM questions WHERE id = ? LIMIT 1', [questionId]);
  return (rows as QuestionRow[])[0] ?? null;
}

async function getAnsweredQuestionIds(sessionId: string): Promise<number[]> {
  const pool = getMySqlPool();
  const [rows] = await pool.query('SELECT question_id FROM session_answers WHERE session_id = ?', [sessionId]);
  return (rows as Array<{ question_id: number }>).map((r) => Number(r.question_id));
}

async function getCorrectlyAnsweredIds(userId: string, topicId: number): Promise<number[]> {
  const pool = getMySqlPool();
  const [rows] = await pool.query(
    `SELECT uqp.question_id
     FROM user_question_progress uqp
     INNER JOIN questions q ON q.id = uqp.question_id
     WHERE uqp.user_id = ? AND q.topic_id = ? AND uqp.answered_correctly = 1`,
    [userId, topicId]
  );
  return (rows as Array<{ question_id: number }>).map((r) => Number(r.question_id));
}

async function pickQuestion(topicId: number, difficulty: number, excludeIds: number[]): Promise<QuestionRow | null> {
  const pool = getMySqlPool();
  // Try current difficulty first, then nearby, then all remaining
  const tried = new Set<number>();
  const tryDifficulties = [
    difficulty,
    Math.max(1, difficulty - 1),
    Math.min(5, difficulty + 1),
  ];
  // Add all remaining difficulties (2 away, etc.) so we never skip available questions
  for (let d = 1; d <= 5; d++) {
    if (!tryDifficulties.includes(d)) tryDifficulties.push(d);
  }

  for (const d of tryDifficulties) {
    if (tried.has(d)) continue;
    tried.add(d);

    let query = 'SELECT * FROM questions WHERE topic_id = ? AND difficulty = ?';
    const params: Array<number> = [topicId, d];

    if (excludeIds.length > 0) {
      const placeholders = excludeIds.map(() => '?').join(',');
      query += ` AND id NOT IN (${placeholders})`;
      params.push(...excludeIds);
    }

    query += ' ORDER BY RAND() LIMIT 1';

    const [rows] = await pool.query(query, params);
    const q = (rows as QuestionRow[])[0] ?? null;
    if (q) return q;
  }

  return null;
}

async function upsertQuestionProgress(userId: string, questionId: number, isCorrect: boolean): Promise<void> {
  const pool = getMySqlPool();
  const now = Date.now();
  await pool.query(
    `INSERT INTO user_question_progress (user_id, question_id, answered_correctly, attempts, last_attempted_at)
     VALUES (?, ?, ?, 1, ?)
     ON DUPLICATE KEY UPDATE
       answered_correctly = CASE WHEN ? = 1 THEN 1 ELSE answered_correctly END,
       attempts = attempts + 1,
       last_attempted_at = ?`,
    [userId, questionId, isCorrect ? 1 : 0, now, isCorrect ? 1 : 0, now]
  );
}

async function upsertModuleProgress(
  userId: string,
  topicId: number,
  questionsSeen: number,
  questionsCorrect: number,
  currentDifficulty: number,
  xpEarned: number
): Promise<void> {
  const pool = getMySqlPool();

  const [countRows] = await pool.query('SELECT COUNT(*) AS cnt FROM questions WHERE topic_id = ?', [topicId]);
  const totalQuestions = Number((countRows as Array<{ cnt: number }>)[0]?.cnt ?? 0);

  const [existingRows] = await pool.query(
    `
      SELECT
        id,
        questions_seen,
        questions_correct,
        xp_earned,
        completed
      FROM user_module_progress
      WHERE user_id = ? AND topic_id = ?
      LIMIT 1
    `,
    [userId, topicId]
  );

  const now = Date.now();
  const existing = (existingRows as Array<{
    id: number;
    questions_seen: number;
    questions_correct: number;
    xp_earned: number;
    completed: number;
  }>)[0] ?? null;

  if (existing) {
    const updatedSeen = totalQuestions > 0
      ? Math.min(totalQuestions, Number(existing.questions_seen) + questionsSeen)
      : Number(existing.questions_seen) + questionsSeen;
    const updatedCorrect = totalQuestions > 0
      ? Math.min(updatedSeen, Number(existing.questions_correct) + questionsCorrect)
      : Number(existing.questions_correct) + questionsCorrect;

    await pool.query(
      `
        UPDATE user_module_progress
        SET
          questions_seen = ?,
          questions_correct = ?,
          current_difficulty = ?,
          xp_earned = ?,
          completed = ?,
          last_attempted_at = ?
        WHERE user_id = ? AND topic_id = ?
      `,
      [
        updatedSeen,
        updatedCorrect,
        currentDifficulty,
        Number(existing.xp_earned) + xpEarned,
        totalQuestions > 0 && updatedSeen >= totalQuestions ? 1 : Number(existing.completed),
        now,
        userId,
        topicId,
      ]
    );
  } else {
    const initialSeen = totalQuestions > 0 ? Math.min(totalQuestions, questionsSeen) : questionsSeen;
    const initialCorrect = totalQuestions > 0 ? Math.min(initialSeen, questionsCorrect) : questionsCorrect;

    await pool.query(
      `
        INSERT INTO user_module_progress (
          user_id,
          topic_id,
          questions_seen,
          questions_correct,
          current_difficulty,
          xp_earned,
          completed,
          last_attempted_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        userId,
        topicId,
        initialSeen,
        initialCorrect,
        currentDifficulty,
        xpEarned,
        totalQuestions > 0 && initialSeen >= totalQuestions ? 1 : 0,
        now,
      ]
    );
  }
}

function computeUpdatedStreak(lastActivityDate: string | null, currentStreak: number) {
  const today = new Date().toISOString().slice(0, 10);
  if (lastActivityDate === today) {
    return { streakDays: currentStreak, lastActivityDate: today };
  }

  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const newStreak = lastActivityDate === yesterday ? currentStreak + 1 : 1;

  return { streakDays: newStreak, lastActivityDate: today };
}

export async function startSession(userId: string, topicId: number) {
  const stats = await getStats(userId);
  if (!stats) throw Object.assign(new Error('User not found'), { status: 404 });

  if (Number(stats.lives) <= 0) {
    const nextLifeAt = Number(stats.lives_last_recharged_at) + LIFE_REGEN_MS;
    throw Object.assign(new Error('NO_LIVES'), { status: 403, nextLifeAt });
  }

  const pool = getMySqlPool();

  // Get IDs of questions already answered correctly — these are excluded
  const correctIds = await getCorrectlyAnsweredIds(userId, topicId);

  const [totalQRows] = await pool.query(
    'SELECT COUNT(*) AS cnt FROM questions WHERE topic_id = ?',
    [topicId]
  );
  const totalQuestions = Number((totalQRows as any[])[0]?.cnt ?? 0);

  if (totalQuestions > 0 && correctIds.length >= totalQuestions) {
    throw Object.assign(
      new Error('MODULE_COMPLETE'),
      { status: 403 }
    );
  }

  const [progressRows] = await pool.query(
    `
      SELECT current_difficulty
      FROM user_module_progress
      WHERE user_id = ? AND topic_id = ?
      LIMIT 1
    `,
    [userId, topicId]
  );
  const progress = (progressRows as Array<{ current_difficulty: number }>)[0] ?? null;
  const startDifficulty = Number(progress?.current_difficulty ?? 1);

  const sessionId = uuidv4();
  const now = Date.now();

  await pool.query(
    `
      INSERT INTO sessions (
        id,
        user_id,
        topic_id,
        status,
        started_at,
        initial_difficulty,
        current_difficulty,
        consecutive_correct,
        consecutive_wrong
      )
      VALUES (?, ?, ?, 'active', ?, ?, ?, 0, 0)
    `,
    [sessionId, userId, topicId, now, startDifficulty, startDifficulty]
  );

  const firstQuestion = await pickQuestion(topicId, startDifficulty, correctIds);
  if (!firstQuestion) {
    throw Object.assign(new Error('No questions available for this topic'), { status: 404 });
  }

  const session = await getSession(sessionId);
  if (!session) throw Object.assign(new Error('Session not found'), { status: 404 });

  return {
    sessionId,
    question: formatQuestion(firstQuestion),
    sessionState: buildSessionState(session, stats),
  };
}

export async function answerQuestion(
  sessionId: string,
  userId: string,
  questionId: number,
  userAnswer: string,
  timeTakenMs?: number
) {
  const session = await getSession(sessionId);
  if (!session) throw Object.assign(new Error('Session not found'), { status: 404 });
  if (session.user_id !== userId) throw Object.assign(new Error('Forbidden'), { status: 403 });
  if (session.status !== 'active') {
    throw Object.assign(new Error('Session is not active'), { status: 400 });
  }

  const question = await getQuestion(questionId);
  if (!question) throw Object.assign(new Error('Question not found'), { status: 404 });

  const stats = await getStats(userId);
  if (!stats) throw Object.assign(new Error('User not found'), { status: 404 });

  const isCorrect = userAnswer.trim().toLowerCase() === question.answer.trim().toLowerCase();

  // Track per-question progress
  await upsertQuestionProgress(userId, questionId, isCorrect);

  const pool = getMySqlPool();
  await pool.query(
    `
      INSERT INTO session_answers (
        session_id,
        question_id,
        user_answer,
        is_correct,
        difficulty_at_time,
        time_taken_ms,
        answered_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    [
      sessionId,
      questionId,
      userAnswer,
      isCorrect ? 1 : 0,
      session.current_difficulty,
      timeTakenMs ?? null,
      Date.now(),
    ]
  );

  let currentDifficulty = Number(session.current_difficulty);
  let consecutiveCorrect = Number(session.consecutive_correct);
  let consecutiveWrong = Number(session.consecutive_wrong);
  let livesLostThisAnswer = 0;

  if (isCorrect) {
    consecutiveCorrect++;
    consecutiveWrong = 0;
    if (consecutiveCorrect >= 2 && currentDifficulty < 5) {
      currentDifficulty++;
      consecutiveCorrect = 0;
    }
  } else {
    consecutiveWrong++;
    consecutiveCorrect = 0;

    const currentLives = Number(stats.lives);
    if (currentLives > 0) {
      const newLives = currentLives - 1;
      const newRechargedAt = currentLives === MAX_LIVES ? Date.now() : Number(stats.lives_last_recharged_at);
      await pool.query(
        'UPDATE user_stats SET lives = ?, lives_last_recharged_at = ? WHERE user_id = ?',
        [newLives, newRechargedAt, userId]
      );
      livesLostThisAnswer = 1;
    }

    if (currentDifficulty > 1) {
      currentDifficulty--;
      consecutiveWrong = 0;
    }
  }

  let xpEarnedThisQ = 0;
  if (isCorrect) {
    const multiplier = getStreakMultiplier(Number(stats.streak_days));
    xpEarnedThisQ = Math.round((XP_BY_DIFFICULTY[Number(session.current_difficulty)] ?? 10) * multiplier);
  }

  const newQuestionsAnswered = Number(session.questions_answered) + 1;
  const newCorrectCount = Number(session.correct_count) + (isCorrect ? 1 : 0);
  const newLivesLost = Number(session.lives_lost) + livesLostThisAnswer;
  const newXpEarned = Number(session.xp_earned) + xpEarnedThisQ;

  let isSessionComplete = newQuestionsAnswered >= QUESTIONS_PER_SESSION;

  let nextQuestion: QuestionRow | null = null;
  let difficultyUnavailable = false;
  if (!isSessionComplete) {
    // Exclude questions answered in this session AND previously answered correctly
    const answeredIds = await getAnsweredQuestionIds(sessionId);
    answeredIds.push(questionId);
    const correctIds = await getCorrectlyAnsweredIds(userId, Number(session.topic_id));
    const excludeIds = [...new Set([...answeredIds, ...correctIds])];

    // Check if there are questions at the target difficulty
    const pool2 = getMySqlPool();
    let checkQuery = 'SELECT COUNT(*) AS cnt FROM questions WHERE topic_id = ? AND difficulty = ?';
    const checkParams: Array<number> = [Number(session.topic_id), currentDifficulty];
    if (excludeIds.length > 0) {
      const ph = excludeIds.map(() => '?').join(',');
      checkQuery += ` AND id NOT IN (${ph})`;
      checkParams.push(...excludeIds);
    }
    const [checkRows] = await pool2.query(checkQuery, checkParams);
    const availableAtDifficulty = Number((checkRows as any[])[0]?.cnt ?? 0);

    nextQuestion = await pickQuestion(Number(session.topic_id), currentDifficulty, excludeIds);
    if (!nextQuestion) {
      isSessionComplete = true;
    } else if (availableAtDifficulty === 0) {
      difficultyUnavailable = true;
    }
  }

  if (isSessionComplete) {
    const completionMultiplier = getStreakMultiplier(Number(stats.streak_days));
    const completionBonus = Math.round(50 * completionMultiplier);
    const totalXp = newXpEarned + completionBonus;

    await pool.query(
      `
        UPDATE sessions
        SET
          status = 'completed',
          ended_at = ?,
          final_difficulty = ?,
          xp_earned = ?,
          lives_lost = ?,
          questions_answered = ?,
          correct_count = ?,
          current_difficulty = ?,
          consecutive_correct = ?,
          consecutive_wrong = ?
        WHERE id = ?
      `,
      [
        Date.now(),
        currentDifficulty,
        totalXp,
        newLivesLost,
        newQuestionsAnswered,
        newCorrectCount,
        currentDifficulty,
        consecutiveCorrect,
        consecutiveWrong,
        sessionId,
      ]
    );

    const currentXp = Number(stats.xp);
    const newXpTotal = currentXp + totalXp;
    const newLevel = computeLevel(newXpTotal);
    const streak = computeUpdatedStreak(stats.last_activity_date, Number(stats.streak_days));

    await pool.query(
      `
        UPDATE user_stats
        SET
          xp = ?,
          level = ?,
          streak_days = ?,
          last_activity_date = ?,
          total_questions_answered = ?,
          total_correct = ?
        WHERE user_id = ?
      `,
      [
        newXpTotal,
        newLevel,
        streak.streakDays,
        streak.lastActivityDate,
        Number(stats.total_questions_answered) + newQuestionsAnswered,
        Number(stats.total_correct) + newCorrectCount,
        userId,
      ]
    );

    await upsertModuleProgress(
      userId,
      Number(session.topic_id),
      newQuestionsAnswered,
      newCorrectCount,
      currentDifficulty,
      totalXp
    );

    const updatedStats = await getStats(userId);
    const updatedSession = await getSession(sessionId);
    if (!updatedStats || !updatedSession) {
      throw Object.assign(new Error('Failed to refresh session state'), { status: 500 });
    }

    return {
      isCorrect,
      correctAnswer: question.answer,
      explanation: question.explanation ?? null,
      xpEarned: totalXp,
      nextQuestion: null,
      sessionState: buildSessionState(updatedSession, updatedStats),
    };
  }

  await pool.query(
    `
      UPDATE sessions
      SET
        xp_earned = ?,
        lives_lost = ?,
        questions_answered = ?,
        correct_count = ?,
        current_difficulty = ?,
        consecutive_correct = ?,
        consecutive_wrong = ?
      WHERE id = ?
    `,
    [
      newXpEarned,
      newLivesLost,
      newQuestionsAnswered,
      newCorrectCount,
      currentDifficulty,
      consecutiveCorrect,
      consecutiveWrong,
      sessionId,
    ]
  );

  const updatedStats = await getStats(userId);
  const updatedSession = await getSession(sessionId);
  if (!updatedStats || !updatedSession) {
    throw Object.assign(new Error('Failed to refresh session state'), { status: 500 });
  }

  return {
    isCorrect,
    correctAnswer: question.answer,
    explanation: question.explanation ?? null,
    xpEarned: xpEarnedThisQ,
    nextQuestion: nextQuestion ? formatQuestion(nextQuestion) : null,
    sessionState: buildSessionState(updatedSession, updatedStats),
    difficultyUnavailable,
  };
}

export async function abandonSession(sessionId: string, userId: string) {
  const session = await getSession(sessionId);
  if (!session) throw Object.assign(new Error('Session not found'), { status: 404 });
  if (session.user_id !== userId) throw Object.assign(new Error('Forbidden'), { status: 403 });

  const pool = getMySqlPool();
  await pool.query('UPDATE sessions SET status = ?, ended_at = ? WHERE id = ?', ['abandoned', Date.now(), sessionId]);

  // Persist module progress even when abandoning so the UI reflects answered questions
  if (Number(session.questions_answered) > 0) {
    await upsertModuleProgress(
      userId,
      Number(session.topic_id),
      Number(session.questions_answered),
      Number(session.correct_count),
      Number(session.current_difficulty),
      Number(session.xp_earned)
    );
  }
}

export async function getSessionSummary(sessionId: string, userId: string) {
  const session = await getSession(sessionId);
  if (!session) throw Object.assign(new Error('Session not found'), { status: 404 });
  if (session.user_id !== userId) throw Object.assign(new Error('Forbidden'), { status: 403 });

  const pool = getMySqlPool();
  const [rows] = await pool.query(
    `
      SELECT
        sa.question_id,
        sa.user_answer,
        sa.is_correct,
        sa.time_taken_ms,
        q.prompt,
        q.type,
        q.difficulty,
        q.image_url,
        q.option_a,
        q.option_b,
        q.option_c,
        q.option_d,
        q.answer,
        q.explanation
      FROM session_answers sa
      INNER JOIN questions q ON q.id = sa.question_id
      WHERE sa.session_id = ?
      ORDER BY sa.id ASC
    `,
    [sessionId]
  );

  const enriched = (rows as any[]).map((r) => ({
    question: {
      id: Number(r.question_id),
      prompt: r.prompt,
      type: r.type,
      difficulty: Number(r.difficulty),
      imageUrl: r.image_url,
      options:
        r.type === 'mcq'
          ? { A: r.option_a, B: r.option_b, C: r.option_c, D: r.option_d }
          : null,
    },
    userAnswer: r.user_answer,
    isCorrect: Number(r.is_correct) === 1,
    correctAnswer: r.answer,
    explanation: r.explanation,
    timeTakenMs: r.time_taken_ms,
  }));

  const accuracyPercent = Number(session.questions_answered) > 0
    ? Math.round((Number(session.correct_count) / Number(session.questions_answered)) * 100)
    : 0;

  return {
    session: {
      id: session.id,
      topicId: Number(session.topic_id),
      status: session.status,
      startedAt: Number(session.started_at),
      endedAt: session.ended_at === null ? null : Number(session.ended_at),
      questionsAnswered: Number(session.questions_answered),
      correctCount: Number(session.correct_count),
    },
    answers: enriched,
    xpEarned: Number(session.xp_earned),
    livesLost: Number(session.lives_lost),
    accuracyPercent,
  };
}

export async function getSessionCurrentQuestion(sessionId: string, userId: string) {
  const session = await getSession(sessionId);
  if (!session) throw Object.assign(new Error('Session not found'), { status: 404 });
  if (session.user_id !== userId) throw Object.assign(new Error('Forbidden'), { status: 403 });

  const stats = await getStats(userId);

  if (session.status !== 'active') {
    return {
      session,
      question: null,
      sessionState: buildSessionState(session, stats),
    };
  }

  const answeredIds = await getAnsweredQuestionIds(sessionId);
  const correctIds = await getCorrectlyAnsweredIds(userId, Number(session.topic_id));
  const excludeIds = [...new Set([...answeredIds, ...correctIds])];
  const nextQ = await pickQuestion(Number(session.topic_id), Number(session.current_difficulty), excludeIds);

  return {
    question: nextQ ? formatQuestion(nextQ) : null,
    sessionState: buildSessionState(session, stats),
  };
}
