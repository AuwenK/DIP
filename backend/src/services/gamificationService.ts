export const XP_BY_DIFFICULTY: Record<number, number> = {
  1: 10,
  2: 20,
  3: 35,
  4: 55,
  5: 80,
};

// Level threshold: 100 * N^1.8 for N > 10, predefined for N <= 10
const LEVEL_THRESHOLDS = [0, 0, 100, 250, 500, 900, 1400, 2100, 3000, 4200, 5800];

export function getLevelThreshold(level: number): number {
  if (level <= 0) return 0;
  if (level < LEVEL_THRESHOLDS.length) return LEVEL_THRESHOLDS[level];
  return Math.floor(100 * Math.pow(level, 1.8));
}

export function computeLevel(xp: number): number {
  let level = 1;
  while (getLevelThreshold(level + 1) <= xp) {
    level++;
    if (level > 100) break; // safety cap
  }
  return level;
}

export function getStreakMultiplier(streakDays: number): number {
  if (streakDays >= 7) return 2;
  if (streakDays >= 3) return 1.5;
  return 1;
}

export function computeSessionXP(
  correctAnswers: Array<{ difficulty: number }>,
  streakDays: number,
  isComplete: boolean
): number {
  const multiplier = getStreakMultiplier(streakDays);
  const baseXP = correctAnswers.reduce((sum, a) => sum + (XP_BY_DIFFICULTY[a.difficulty] ?? 10), 0);
  const completionBonus = isComplete ? 50 : 0;
  return Math.round((baseXP + completionBonus) * multiplier);
}
