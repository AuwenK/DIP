import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSessionSummary } from '../api/sessions';
import { useAuthStore } from '../store/authStore';
import { getMe } from '../api/users';
import type { SessionSummary } from '../api/sessions';
import { Button } from '../components/ui/Button';
import { XPBar } from '../components/gamification/XPBar';
import { MathText } from '../components/ui/MathText';

export function ResultPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { stats, updateStats } = useAuthStore();

  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAnswers, setShowAnswers] = useState(false);

  useEffect(() => {
    if (!sessionId) return;
    const load = async () => {
      try {
        const [summaryData, meData] = await Promise.all([getSessionSummary(sessionId), getMe()]);
        setSummary(summaryData);
        updateStats(meData.stats);
      } catch {
        navigate('/home', { replace: true });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [sessionId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!summary) return null;

  const { accuracyPercent, xpEarned, livesLost, session } = summary;

  const grade =
    accuracyPercent >= 90 ? { emoji: '🏆', label: 'Excellent!', color: 'text-primary' }
    : accuracyPercent >= 70 ? { emoji: '🎯', label: 'Great job!', color: 'text-teal-500' }
    : accuracyPercent >= 50 ? { emoji: '👍', label: 'Good effort!', color: 'text-warning' }
    : { emoji: '💪', label: 'Keep practicing!', color: 'text-danger' };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="bg-white dark:bg-dark-card rounded-3xl border border-gray-100 dark:border-dark-border p-8 mb-6 text-center">
        <div className="text-6xl mb-3 bounce-in">{grade.emoji}</div>
        <h1 className={`text-3xl font-extrabold mb-2 ${grade.color}`}>{grade.label}</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm">Session complete</p>

        <div className="mt-6 mb-4">
          <span className="text-7xl font-extrabold text-text-main dark:text-gray-100">{accuracyPercent}</span>
          <span className="text-2xl font-bold text-gray-400 dark:text-gray-500">%</span>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">accuracy</p>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-4">
          <div className="bg-primary/10 rounded-2xl p-3">
            <p className="text-xl font-extrabold text-primary">+{xpEarned}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">XP earned</p>
          </div>
          <div className="bg-gray-50 dark:bg-[#252D38] rounded-2xl p-3">
            <p className="text-xl font-extrabold text-text-main dark:text-gray-100">
              {session.correctCount}/{session.questionsAnswered}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Correct</p>
          </div>
          <div className={`rounded-2xl p-3 ${livesLost > 0 ? 'bg-danger/10' : 'bg-gray-50 dark:bg-[#252D38]'}`}>
            <p className={`text-xl font-extrabold ${livesLost > 0 ? 'text-danger' : 'text-text-main dark:text-gray-100'}`}>
              {livesLost}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Lives lost</p>
          </div>
        </div>
      </div>

      {stats && (
        <div className="bg-white dark:bg-dark-card rounded-2xl border border-gray-100 dark:border-dark-border p-5 mb-6">
          <p className="text-sm font-semibold text-text-main dark:text-gray-100 mb-3">Your progress</p>
          <XPBar xp={stats.xp} level={stats.level} />
        </div>
      )}

      <div className="mb-6">
        <button
          onClick={() => setShowAnswers(!showAnswers)}
          className="w-full bg-white dark:bg-dark-card rounded-2xl border border-gray-100 dark:border-dark-border p-4 text-left font-semibold text-sm text-text-main dark:text-gray-100 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        >
          <span>Review answers ({summary.answers.length})</span>
          <svg className={`w-5 h-5 text-gray-400 transition-transform ${showAnswers ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {showAnswers && (
          <div className="mt-2 space-y-3">
            {summary.answers.map((a, i) => (
              <div key={i} className={`bg-white dark:bg-dark-card rounded-2xl border-2 p-4 ${a.isCorrect ? 'border-primary/20' : 'border-danger/20'}`}>
                <div className="flex items-start gap-3 mb-3">
                  <span className={`text-lg shrink-0 ${a.isCorrect ? 'text-primary' : 'text-danger'}`}>
                    {a.isCorrect ? '✓' : '✗'}
                  </span>
                  <MathText content={a.question.prompt} className="text-sm font-medium text-text-main dark:text-gray-100 leading-snug" />
                </div>

                {a.question.imageUrl && (
                  <img src={a.question.imageUrl} alt="Question"
                    className="w-full max-h-48 object-contain rounded-xl mb-3 border border-gray-100 dark:border-dark-border"
                    onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')} />
                )}

                <div className="space-y-1.5 text-xs">
                  <div className="flex gap-2">
                    <span className="text-gray-400 dark:text-gray-500 shrink-0">Your answer:</span>
                    <MathText content={a.userAnswer} className={a.isCorrect ? 'text-primary font-semibold' : 'text-danger font-semibold'} />
                  </div>
                  {!a.isCorrect && (
                    <div className="flex gap-2">
                      <span className="text-gray-400 dark:text-gray-500 shrink-0">Correct:</span>
                      <MathText content={a.correctAnswer} className="text-primary font-semibold" />
                    </div>
                  )}
                  {a.explanation && (
                    <div className="mt-2 bg-gray-50 dark:bg-[#252D38] rounded-lg p-2">
                      <MathText content={a.explanation} className="text-gray-600 dark:text-gray-300" />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <Button variant="secondary" onClick={() => navigate('/home')} fullWidth>Home</Button>
        <Button onClick={() => navigate(`/modules/${session.topicId}`)} fullWidth>Practice again</Button>
      </div>
    </div>
  );
}
