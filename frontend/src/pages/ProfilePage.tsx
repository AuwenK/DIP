import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { getMe, getLeaderboard } from '../api/users';
import type { LeaderboardEntry } from '../api/users';
import { getModules } from '../api/modules';
import type { Module } from '../api/modules';
import { XPBar } from '../components/gamification/XPBar';
import { StreakBadge } from '../components/gamification/StreakBadge';
import { LivesDisplay } from '../components/gamification/LivesDisplay';
import { ProficiencyRadar } from '../components/gamification/ProficiencyRadar';

export function ProfilePage() {
  const { user, stats, updateStats } = useAuthStore();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(true);
  const [tab, setTab] = useState<'stats' | 'proficiency' | 'leaderboard'>('stats');

  useEffect(() => {
    const load = async () => {
      try {
        const [meData, lbData, modsData] = await Promise.all([getMe(), getLeaderboard(), getModules()]);
        updateStats(meData.stats);
        setLeaderboard(lbData);
        setModules(modsData);
      } catch {
        // ignore
      } finally {
        setLoadingLeaderboard(false);
      }
    };
    load();
  }, [updateStats]);

  if (!user || !stats) return null;

  const accuracy =
    stats.totalQuestionsAnswered > 0
      ? Math.round((stats.totalCorrect / stats.totalQuestionsAnswered) * 100)
      : 0;

  const userRank = leaderboard.find((e) => e.username === user.username)?.rank ?? null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Profile header */}
      <div className="bg-gradient-to-br from-primary to-primary-dark rounded-3xl p-6 mb-6 text-white">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center text-3xl font-extrabold">
            {user.username[0].toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-extrabold">{user.username}</h1>
            <p className="text-white/70 text-sm">{user.email}</p>
            {userRank && <p className="text-white/80 text-xs mt-1 font-semibold">#{userRank} on leaderboard</p>}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white/20 rounded-xl p-3"><StreakBadge streakDays={stats.streakDays} /></div>
          <div className="bg-white/20 rounded-xl p-3 flex items-center">
            <LivesDisplay lives={stats.lives} livesLastRechargedAt={stats.livesLastRechargedAt} />
          </div>
        </div>
      </div>

      {/* XP Bar */}
      <div className="bg-white dark:bg-dark-card rounded-2xl border border-gray-100 dark:border-dark-border p-5 mb-6">
        <XPBar xp={stats.xp} level={stats.level} />
      </div>

      {/* Tabs */}
      <div role="tablist" aria-label="Profile sections" className="flex bg-gray-100 dark:bg-[#252D38] rounded-xl p-1 mb-6">
        {(['stats', 'proficiency', 'leaderboard'] as const).map((t) => (
          <button
            key={t}
            role="tab"
            id={`tab-${t}`}
            aria-selected={tab === t}
            aria-controls={`panel-${t}`}
            onClick={() => setTab(t)}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all capitalize focus:outline-none focus:ring-2 focus:ring-primary focus:ring-inset ${
              tab === t
                ? 'bg-white dark:bg-dark-card text-text-main dark:text-gray-100 shadow-sm'
                : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Stats tab */}
      {tab === 'stats' && (
        <div role="tabpanel" id="panel-stats" aria-labelledby="tab-stats" tabIndex={0} className="grid grid-cols-1 xs:grid-cols-2 gap-3 focus:outline-none" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 160px), 1fr))' }}>
          {[
            { label: 'Total XP', value: stats.xp.toLocaleString(), emoji: '⭐' },
            { label: 'Current Level', value: stats.level, emoji: '🎓' },
            { label: 'Questions Answered', value: stats.totalQuestionsAnswered, emoji: '📝' },
            { label: 'Correct Answers', value: stats.totalCorrect, emoji: '✅' },
            { label: 'Overall Accuracy', value: `${accuracy}%`, emoji: '🎯' },
            { label: 'Day Streak', value: stats.streakDays, emoji: '🔥' },
          ].map((stat) => (
            <div key={stat.label} className="bg-white dark:bg-dark-card rounded-2xl border border-gray-100 dark:border-dark-border p-5">
              <div className="text-2xl mb-2">{stat.emoji}</div>
              <p className="text-2xl font-extrabold text-text-main dark:text-gray-100">{stat.value}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Proficiency tab */}
      {tab === 'proficiency' && (
        <div role="tabpanel" id="panel-proficiency" aria-labelledby="tab-proficiency" tabIndex={0} className="bg-white dark:bg-dark-card rounded-2xl border border-gray-100 dark:border-dark-border p-5 focus:outline-none">
          <h2 className="text-lg font-bold text-text-main dark:text-gray-100 mb-2">Topic Proficiency</h2>
          <ProficiencyRadar modules={modules} />
        </div>
      )}

      {/* Leaderboard tab */}
      {tab === 'leaderboard' && (
        <div role="tabpanel" id="panel-leaderboard" aria-labelledby="tab-leaderboard" tabIndex={0} className="bg-white dark:bg-dark-card rounded-2xl border border-gray-100 dark:border-dark-border overflow-hidden focus:outline-none">
          {loadingLeaderboard ? (
            <div className="p-8 text-center text-gray-400">Loading...</div>
          ) : leaderboard.length === 0 ? (
            <div className="p-8 text-center text-gray-400">No one here yet!</div>
          ) : (
            <div className="divide-y divide-gray-50 dark:divide-gray-700">
              {leaderboard.map((entry) => {
                const isMe = entry.username === user.username;
                return (
                  <div
                    key={entry.rank}
                    className={`flex items-center gap-4 px-5 py-3.5 ${isMe ? 'bg-primary/5 border-l-4 border-primary' : ''}`}
                  >
                    <div className="w-8 text-center">
                      {entry.rank <= 3 ? (
                        <span className="text-xl">{entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : '🥉'}</span>
                      ) : (
                        <span className="text-sm font-bold text-gray-400 dark:text-gray-500">#{entry.rank}</span>
                      )}
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-primary/20 flex items-center justify-center font-bold text-primary shrink-0">
                      {entry.username[0].toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-semibold text-sm truncate ${isMe ? 'text-primary' : 'text-text-main dark:text-gray-100'}`}>
                        {entry.username} {isMe && '(you)'}
                      </p>
                      <p className="text-xs text-gray-400 dark:text-gray-500">Level {entry.level} · {entry.streakDays}🔥</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-sm text-text-main dark:text-gray-100">{entry.xp.toLocaleString()}</p>
                      <p className="text-xs text-gray-400 dark:text-gray-500">XP</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
