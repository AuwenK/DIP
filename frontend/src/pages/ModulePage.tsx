import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getModule } from '../api/modules';
import { startSession } from '../api/sessions';
import { useAuthStore } from '../store/authStore';
import { useSessionStore } from '../store/sessionStore';
import type { ModuleDetail } from '../api/modules';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';

const DIFFICULTY_LABELS: Record<number, { label: string; color: string }> = {
  1: { label: 'Beginner', color: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400' },
  2: { label: 'Easy', color: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400' },
  3: { label: 'Medium', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400' },
  4: { label: 'Hard', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400' },
  5: { label: 'Expert', color: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400' },
};

export function ModulePage() {
  const { topicId } = useParams<{ topicId: string }>();
  const navigate = useNavigate();
  const { stats } = useAuthStore();
  const { setSession } = useSessionStore();

  const [moduleDetail, setModuleDetail] = useState<ModuleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [startingSession, setStartingSession] = useState(false);
  const [error, setError] = useState('');
  const [noLivesModal, setNoLivesModal] = useState(false);
  const [nextLifeAt, setNextLifeAt] = useState<number | null>(null);
  const [countdown, setCountdown] = useState('');

  useEffect(() => {
    if (!topicId) return;
    getModule(parseInt(topicId, 10))
      .then(setModuleDetail)
      .catch(() => setError('Failed to load module'))
      .finally(() => setLoading(false));
  }, [topicId]);

  useEffect(() => {
    if (!nextLifeAt) return;
    const update = () => {
      const remaining = nextLifeAt - Date.now();
      if (remaining <= 0) { setCountdown('now'); return; }
      const m = Math.floor(remaining / 60000);
      const s = Math.floor((remaining % 60000) / 1000);
      setCountdown(`${m}:${s.toString().padStart(2, '0')}`);
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [nextLifeAt]);

  const handleStart = async () => {
    if (!topicId) return;
    setStartingSession(true);
    setError('');
    try {
      const result = await startSession(parseInt(topicId, 10));
      setSession(result.sessionId, result.question, result.sessionState);
      navigate(`/session/${result.sessionId}`);
    } catch (err: unknown) {
      const data = (err as { response?: { data?: { error?: string; nextLifeAt?: number } } })?.response?.data;
      if (data?.error === 'NO_LIVES') {
        setNextLifeAt(data.nextLifeAt ?? null);
        setNoLivesModal(true);
      } else if (data?.error === 'MODULE_COMPLETE') {
        setError('You have completed all questions in this module. Check back when new questions are added!');
      } else {
        setError(data?.error ?? 'Failed to start session');
      }
    } finally {
      setStartingSession(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8 animate-pulse space-y-4">
        <div className="h-8 bg-gray-200 dark:bg-[#252D38] rounded w-1/3" />
        <div className="h-4 bg-gray-100 dark:bg-gray-600 rounded w-2/3" />
        <div className="bg-white dark:bg-dark-card rounded-2xl p-6 space-y-3">
          <div className="h-4 bg-gray-200 dark:bg-[#252D38] rounded w-1/2" />
          <div className="h-4 bg-gray-100 dark:bg-gray-600 rounded w-full" />
        </div>
      </div>
    );
  }

  if (error && !moduleDetail) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="bg-danger/10 border border-danger/20 rounded-xl p-4 text-danger">{error}</div>
      </div>
    );
  }

  if (!moduleDetail) return null;

  const { topic, progress, totalQuestions, difficultyBreakdown } = moduleDetail;
  const hasLives = (stats?.lives ?? 0) > 0;
  const isCompleted = progress?.completed === true;
  const accuracyPercent =
    progress && progress.questionsSeen > 0
      ? Math.round((progress.questionsCorrect / progress.questionsSeen) * 100)
      : null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <button
        onClick={() => navigate('/home')}
        className="flex items-center gap-2 text-gray-500 dark:text-gray-400 hover:text-text-main dark:hover:text-gray-100 mb-6 transition-colors text-sm font-medium"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to modules
      </button>

      <div className="flex items-start gap-4 mb-8">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 dark:bg-primary/20 flex items-center justify-center text-3xl shrink-0">
          {topic.iconKey}
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-text-main dark:text-gray-100">{topic.name}</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">{topic.description}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Questions', value: totalQuestions, color: 'text-text-main dark:text-gray-100' },
          { label: 'XP Earned', value: progress?.xpEarned ?? 0, color: 'text-primary' },
          { label: 'Accuracy', value: accuracyPercent !== null ? `${accuracyPercent}%` : '—', color: 'text-text-main dark:text-gray-100' },
          { label: 'Practiced', value: progress?.questionsSeen ?? 0, color: 'text-text-main dark:text-gray-100' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white dark:bg-dark-card rounded-2xl border border-gray-100 dark:border-dark-border p-4 text-center">
            <p className={`text-2xl font-extrabold ${color}`}>{value}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{label}</p>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-dark-card rounded-2xl border border-gray-100 dark:border-dark-border p-5 mb-6">
        <h3 className="font-bold text-sm text-text-main dark:text-gray-100 mb-3">Question Breakdown</h3>
        <div className="space-y-2">
          {Object.entries(difficultyBreakdown)
            .sort(([a], [b]) => parseInt(a) - parseInt(b))
            .map(([diff, count]) => {
              const d = parseInt(diff);
              const info = DIFFICULTY_LABELS[d] ?? { label: `Level ${d}`, color: 'bg-gray-100 text-gray-600 dark:bg-[#252D38] dark:text-gray-300' };
              return (
                <div key={diff} className="flex items-center gap-3">
                  <span className={`px-2 py-0.5 rounded-lg text-xs font-semibold ${info.color} w-20 text-center`}>
                    {info.label}
                  </span>
                  <div className="flex-1 bg-gray-100 dark:bg-[#252D38] rounded-full h-2">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${Math.min(100, (count / totalQuestions) * 100)}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 dark:text-gray-400 w-8 text-right">{count}</span>
                </div>
              );
            })}
        </div>
      </div>

      {progress && (
        <div className="bg-white dark:bg-dark-card rounded-2xl border border-gray-100 dark:border-dark-border p-5 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-text-main dark:text-gray-100">Your current difficulty</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Adapts based on your performance</p>
            </div>
            <span className={`px-3 py-1.5 rounded-xl text-sm font-bold ${DIFFICULTY_LABELS[progress.currentDifficulty]?.color ?? 'bg-gray-100 text-gray-600'}`}>
              {DIFFICULTY_LABELS[progress.currentDifficulty]?.label ?? `Level ${progress.currentDifficulty}`}
            </span>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-danger/10 border border-danger/20 rounded-xl p-3 mb-4 text-danger text-sm">{error}</div>
      )}

      {isCompleted ? (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-2xl p-5 text-center">
          <p className="text-2xl mb-2">🎉</p>
          <p className="font-bold text-green-700 dark:text-green-400">Module Complete!</p>
          <p className="text-sm text-green-600 dark:text-green-500 mt-1">
            You've answered all {totalQuestions} questions. Check back when new questions are added.
          </p>
        </div>
      ) : (
        <>
          <Button fullWidth size="lg" onClick={handleStart} isLoading={startingSession} disabled={!hasLives}>
            {hasLives ? (progress ? 'Continue Learning' : 'Start Module') : 'No lives — wait to recharge'}
          </Button>
          {!hasLives && stats && (
            <p className="text-center text-sm text-gray-400 dark:text-gray-500 mt-2">Lives recharge every 1 minute</p>
          )}
        </>
      )}

      <Modal isOpen={noLivesModal} onClose={() => setNoLivesModal(false)} title="Out of lives!">
        <div className="text-center py-4">
          <div className="text-5xl mb-4">💔</div>
          <p className="text-text-main dark:text-gray-100 font-semibold text-lg mb-2">You're out of lives</p>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">Your lives recharge 1 every minute. Come back soon!</p>
          {nextLifeAt && (
            <div className="bg-primary/10 rounded-xl p-3 mb-4">
              <p className="text-primary font-bold text-2xl">{countdown}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">until next life</p>
            </div>
          )}
          <Button variant="secondary" onClick={() => setNoLivesModal(false)} fullWidth>OK, I'll wait</Button>
        </div>
      </Modal>
    </div>
  );
}
