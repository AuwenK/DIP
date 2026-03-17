import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { getModules } from '../api/modules';
import { getMe } from '../api/users';
import type { Module } from '../api/modules';
import { ModuleCard } from '../components/module/ModuleCard';
import { LivesDisplay } from '../components/gamification/LivesDisplay';

export function HomePage() {
  const { user, stats, updateStats } = useAuthStore();
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [modulesData, meData] = await Promise.all([getModules(), getMe()]);
        setModules(modulesData);
        updateStats(meData.stats);
      } catch {
        setError('Failed to load modules. Please refresh.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [updateStats]);

  const totalQuestionsAnswered = stats?.totalQuestionsAnswered ?? 0;
  const totalCorrect = stats?.totalCorrect ?? 0;
  const overallAccuracy =
    totalQuestionsAnswered > 0 ? Math.round((totalCorrect / totalQuestionsAnswered) * 100) : 0;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-primary to-primary-dark rounded-3xl p-6 mb-8 text-white shadow-lg">
        <h1 className="text-2xl font-extrabold mb-1">
          Welcome back, {user?.username ?? 'Learner'}! 👋
        </h1>
        <p className="text-white/80 text-sm mb-4">Keep your streak going and master circuit analysis.</p>

        {stats && (
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white/20 rounded-xl p-3 text-center">
              <p className="text-2xl font-extrabold">{stats.xp}</p>
              <p className="text-xs text-white/70 mt-0.5">Total XP</p>
            </div>
            <div className="bg-white/20 rounded-xl p-3 text-center">
              <p className="text-2xl font-extrabold">{stats.streakDays}</p>
              <p className="text-xs text-white/70 mt-0.5">Day streak 🔥</p>
            </div>
            <div className="bg-white/20 rounded-xl p-3 text-center">
              <p className="text-2xl font-extrabold">{overallAccuracy}%</p>
              <p className="text-xs text-white/70 mt-0.5">Accuracy</p>
            </div>
          </div>
        )}
      </div>

      {/* Lives bar */}
      {stats && (
        <div className="bg-white dark:bg-dark-card rounded-2xl border border-gray-100 dark:border-dark-border p-4 mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-text-main dark:text-gray-100 mb-1">Lives remaining</p>
            <p className="text-xs text-gray-400 dark:text-gray-500">Each wrong answer costs 1 life. Recharges every 1 min.</p>
          </div>
          <LivesDisplay lives={stats.lives} livesLastRechargedAt={stats.livesLastRechargedAt} />
        </div>
      )}

      {/* Modules section */}
      <div>
        <h2 className="text-xl font-extrabold text-text-main dark:text-gray-100 mb-4">Modules</h2>

        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white dark:bg-dark-card rounded-2xl border border-gray-100 dark:border-dark-border p-5 animate-pulse">
                <div className="flex gap-4">
                  <div className="w-14 h-14 bg-gray-200 dark:bg-[#252D38] rounded-2xl" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 dark:bg-[#252D38] rounded w-2/3" />
                    <div className="h-3 bg-gray-100 dark:bg-gray-600 rounded w-full" />
                    <div className="h-3 bg-gray-100 dark:bg-gray-600 rounded w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div role="alert" className="bg-danger/10 border border-danger/20 rounded-xl p-4 text-danger text-sm">
            {error}
          </div>
        )}

        {!loading && !error && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {modules.map((mod) => (
              <ModuleCard key={mod.id} module={mod} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
