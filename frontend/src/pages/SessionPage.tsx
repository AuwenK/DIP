import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSessionCurrent, submitAnswer, abandonSession } from '../api/sessions';
import { getMe } from '../api/users';
import { useSessionStore } from '../store/sessionStore';
import { useAuthStore } from '../store/authStore';
import type { Question } from '../api/sessions';
import { MCQQuestion } from '../components/question/MCQQuestion';
import { AnswerFeedback } from '../components/question/AnswerFeedback';
import { LivesDisplay } from '../components/gamification/LivesDisplay';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { MathText } from '../components/ui/MathText';

export function SessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { updateStats } = useAuthStore();
  const {
    currentQuestion, sessionState, lastAnswerResult, showFeedback,
    setSession, setAnswerResult, setQuestion, resetSession, getTimeTaken,
  } = useSessionStore();

  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [abandonModal, setAbandonModal] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) return;
    const load = async () => {
      try {
        const data = await getSessionCurrent(sessionId);
        if (data.question && data.sessionState) {
          setSession(sessionId, data.question, data.sessionState);
        } else if (data.sessionState?.status === 'completed') {
          navigate(`/session/${sessionId}/result`, { replace: true });
        }
      } catch {
        navigate('/home', { replace: true });
      } finally {
        setLoading(false);
      }
    };
    if (!currentQuestion || useSessionStore.getState().sessionId !== sessionId) {
      load();
    } else {
      setLoading(false);
    }
  }, [sessionId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmitAnswer = async () => {
    if (!selectedAnswer || !currentQuestion || !sessionId || isSubmitting) return;
    setIsSubmitting(true);
    const timeTaken = getTimeTaken();
    try {
      const result = await submitAnswer(sessionId, currentQuestion.id, selectedAnswer, timeTaken);
      setAnswerResult(result);
      const meData = await getMe();
      updateStats(meData.stats);
    } catch {
      // ignore
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleContinue = useCallback(() => {
    if (!lastAnswerResult) return;
    if (lastAnswerResult.sessionState.status === 'completed' || !lastAnswerResult.nextQuestion) {
      resetSession();
      navigate(`/session/${sessionId}/result`);
      return;
    }
    setQuestion(lastAnswerResult.nextQuestion as Question);
    setSelectedAnswer(null);
  }, [lastAnswerResult, sessionId, navigate, resetSession, setQuestion]);

  const handleAbandon = async () => {
    if (!sessionId) return;
    try { await abandonSession(sessionId); } catch { /* ignore */ }
    resetSession();
    navigate('/home');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center dark:bg-dark-bg">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400 text-sm">Loading session...</p>
        </div>
      </div>
    );
  }

  if (!currentQuestion || !sessionState) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 dark:bg-dark-bg">
        <div className="text-center">
          <p className="text-gray-500 dark:text-gray-400 mb-4">Session not found</p>
          <Button onClick={() => navigate('/home')}>Go home</Button>
        </div>
      </div>
    );
  }

  const { questionsAnswered, totalQuestions, lives, xpEarned } = sessionState;
  const progressPercent = Math.round((questionsAnswered / totalQuestions) * 100);

  return (
    <div className="min-h-screen flex flex-col dark:bg-dark-bg">
      {/* Session header */}
      <div className="bg-white dark:bg-dark-card border-b border-gray-100 dark:border-dark-border sticky top-0 z-20">
        <div className="max-w-2xl mx-auto px-4 py-3">
          <div className="flex items-center gap-3 mb-2">
            <button
              onClick={() => setAbandonModal(true)}
              className="text-gray-400 hover:text-danger transition-colors shrink-0 focus:outline-none focus:ring-2 focus:ring-danger focus:ring-offset-2 rounded-lg p-1"
              aria-label="Quit session"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <div
              role="progressbar"
              aria-valuenow={questionsAnswered}
              aria-valuemin={0}
              aria-valuemax={totalQuestions}
              aria-label={`Question ${questionsAnswered} of ${totalQuestions}`}
              className="flex-1 bg-gray-200 dark:bg-[#252D38] rounded-full h-3 overflow-hidden"
            >
              <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }} />
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400 font-medium shrink-0">
              {questionsAnswered}/{totalQuestions}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <LivesDisplay lives={lives} livesLastRechargedAt={Date.now() - 1000} />
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-primary">+{xpEarned} XP</span>
              <span className="text-xs text-gray-400 dark:text-gray-500">Difficulty {currentQuestion.difficulty}/5</span>
            </div>
          </div>
        </div>
      </div>

      {/* Question content */}
      <div className="flex-1 max-w-2xl mx-auto w-full px-4 py-6 pb-32">
        {currentQuestion.imageUrl && (
          <div className="mb-5 rounded-2xl overflow-hidden border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card">
            <img
              src={currentQuestion.imageUrl}
              alt="Question diagram"
              className="w-full object-contain max-h-64"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
          </div>
        )}

        <div className="mb-6">
          <MathText content={currentQuestion.prompt} className="text-base font-semibold text-text-main dark:text-gray-100 leading-relaxed" />
        </div>

        {currentQuestion.type === 'mcq' && currentQuestion.options ? (
          <MCQQuestion
            question={currentQuestion}
            selectedAnswer={selectedAnswer}
            onSelect={setSelectedAnswer}
            disabled={showFeedback || isSubmitting}
          />
        ) : (
          <LongFormQuestion value={selectedAnswer ?? ''} onChange={setSelectedAnswer} disabled={showFeedback || isSubmitting} />
        )}

        {!showFeedback && (
          <div className="mt-6">
            <Button fullWidth size="lg" onClick={handleSubmitAnswer} disabled={!selectedAnswer || isSubmitting} isLoading={isSubmitting}>
              Check Answer
            </Button>
          </div>
        )}
      </div>

      {showFeedback && lastAnswerResult && (
        <AnswerFeedback
          isCorrect={lastAnswerResult.isCorrect}
          correctAnswer={lastAnswerResult.correctAnswer}
          explanation={lastAnswerResult.explanation}
          xpEarned={lastAnswerResult.xpEarned}
          onContinue={handleContinue}
          difficultyUnavailable={lastAnswerResult.difficultyUnavailable}
        />
      )}

      <Modal isOpen={abandonModal} onClose={() => setAbandonModal(false)} title="Quit session?">
        <div className="py-2">
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">
            Your progress in this session will be lost. Your overall stats and XP won't be saved.
          </p>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setAbandonModal(false)} fullWidth>Keep going</Button>
            <Button variant="danger" onClick={handleAbandon} fullWidth>Quit</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

interface LongFormQuestionProps {
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
}

function LongFormQuestion({ value, onChange, disabled }: LongFormQuestionProps) {
  return (
    <div>
      <label className="block text-sm font-semibold text-text-main dark:text-gray-200 mb-2">Your answer</label>
      <textarea
        className="input resize-none h-28"
        placeholder="Type your answer here..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      />
    </div>
  );
}
