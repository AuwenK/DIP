import { useEffect, useState } from 'react';

interface LivesDisplayProps {
  lives: number;
  livesLastRechargedAt: number;
  compact?: boolean;
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return '0:00';
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export function LivesDisplay({ lives, livesLastRechargedAt, compact = false }: LivesDisplayProps) {
  const [countdown, setCountdown] = useState('');
  const MAX_LIVES = 5;

  useEffect(() => {
    if (lives >= MAX_LIVES) { setCountdown(''); return; }
    const nextLifeAt = livesLastRechargedAt + 1 * 60 * 1000;
    const update = () => { setCountdown(formatCountdown(nextLifeAt - Date.now())); };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [lives, livesLastRechargedAt]);

  if (compact) {
    return (
      <span className="inline-flex items-center gap-1 text-sm font-bold select-none">
        ❤️ {lives}
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2" aria-label={`${lives} of ${MAX_LIVES} lives remaining`}>
      <div className="flex gap-1" aria-hidden="true">
        {Array.from({ length: MAX_LIVES }).map((_, i) => (
          <span key={i} className="text-lg leading-none select-none">
            {i < lives ? '❤️' : '🖤'}
          </span>
        ))}
      </div>
      {lives < MAX_LIVES && countdown && (
        <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">Next in {countdown}</span>
      )}
    </div>
  );
}
