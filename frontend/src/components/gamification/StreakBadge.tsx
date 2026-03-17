interface StreakBadgeProps {
  streakDays: number;
  compact?: boolean;
}

export function StreakBadge({ streakDays, compact = false }: StreakBadgeProps) {
  const color =
    streakDays >= 7
      ? 'bg-orange-500 text-white'
      : streakDays >= 3
      ? 'bg-warning text-white'
      : 'bg-gray-100 dark:bg-[#252D38] text-gray-600 dark:text-gray-300';

  if (compact) {
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold ${color}`}>
        🔥 {streakDays}
      </span>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl ${color}`}>
      <span className="text-xl">🔥</span>
      <div>
        <p className="font-bold text-sm leading-tight">{streakDays} day streak</p>
        {streakDays >= 7 && <p className="text-xs opacity-80">2x XP bonus!</p>}
        {streakDays >= 3 && streakDays < 7 && <p className="text-xs opacity-80">1.5x XP bonus!</p>}
      </div>
    </div>
  );
}
