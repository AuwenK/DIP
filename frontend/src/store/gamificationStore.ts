import { create } from 'zustand';

// Level threshold calculation matching backend
function getLevelThreshold(level: number): number {
  const THRESHOLDS = [0, 0, 100, 250, 500, 900, 1400, 2100, 3000, 4200, 5800];
  if (level <= 0) return 0;
  if (level < THRESHOLDS.length) return THRESHOLDS[level];
  return Math.floor(100 * Math.pow(level, 1.8));
}

interface GamificationState {
  // Derived helpers
  getLevelProgress: (xp: number, level: number) => { current: number; start: number; end: number; percent: number };
  getNextLifeAt: (livesLastRechargedAt: number, lives: number) => number | null;
}

export const useGamificationStore = create<GamificationState>()(() => ({
  getLevelProgress: (xp: number, level: number) => {
    const start = getLevelThreshold(level);
    const end = getLevelThreshold(level + 1);
    const current = xp - start;
    const range = end - start;
    const percent = range > 0 ? Math.min(100, Math.round((current / range) * 100)) : 100;
    return { current, start, end, percent };
  },

  getNextLifeAt: (livesLastRechargedAt: number, lives: number) => {
    if (lives >= 5) return null;
    return livesLastRechargedAt + 1 * 60 * 1000;
  },
}));
