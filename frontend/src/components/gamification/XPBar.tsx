function getLevelThreshold(level: number): number {
  const THRESHOLDS = [0, 0, 100, 250, 500, 900, 1400, 2100, 3000, 4200, 5800];
  if (level <= 0) return 0;
  if (level < THRESHOLDS.length) return THRESHOLDS[level];
  return Math.floor(100 * Math.pow(level, 1.8));
}

interface XPBarProps {
  xp: number;
  level: number;
  compact?: boolean;
}

export function XPBar({ xp, level, compact = false }: XPBarProps) {
  const start = getLevelThreshold(level);
  const end = getLevelThreshold(level + 1);
  const current = xp - start;
  const range = end - start;
  const percent = range > 0 ? Math.min(100, Math.round((current / range) * 100)) : 100;

  if (compact) {
    return (
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-xs font-bold text-primary shrink-0">Lv.{level}</span>
        <div
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Level ${level} XP progress`}
          className="flex-1 bg-gray-200 dark:bg-[#252D38] rounded-full h-2 overflow-hidden min-w-0"
        >
          <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${percent}%` }} />
        </div>
        <span className="text-xs text-gray-500 dark:text-gray-400 shrink-0">{xp} XP</span>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center">
        <span className="text-sm font-bold text-text-main dark:text-gray-100">Level {level}</span>
        <span className="text-xs text-gray-500 dark:text-gray-400">{current} / {range} XP</span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Level ${level} XP progress, ${current} of ${range} XP`}
        className="w-full bg-gray-200 dark:bg-[#252D38] rounded-full h-4 overflow-hidden"
      >
        <div className="h-full bg-primary rounded-full transition-all duration-700 ease-out" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-xs text-gray-400 dark:text-gray-500 text-right">{xp} total XP</p>
    </div>
  );
}
