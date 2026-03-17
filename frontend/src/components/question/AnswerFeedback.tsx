
import { useEffect, useRef } from 'react';
import { Button } from '../ui/Button';
import { MathText } from '../ui/MathText';

interface AnswerFeedbackProps {
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string | null;
  xpEarned: number;
  onContinue: () => void;
  difficultyUnavailable?: boolean;
}

export function AnswerFeedback({
  isCorrect,
  correctAnswer,
  explanation,
  xpEarned,
  onContinue,
  difficultyUnavailable,
}: AnswerFeedbackProps) {
  const continueRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    continueRef.current?.focus();
  }, []);

  return (
    <div
      className={`
        fixed bottom-0 left-0 right-0 z-30 slide-up
        ${isCorrect ? 'bg-primary' : 'bg-danger'}
        rounded-t-3xl shadow-2xl
      `}
    >
      <div className="max-w-2xl mx-auto px-6 py-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-3">
          <span className="text-3xl">{isCorrect ? '🎉' : '❌'}</span>
          <div>
            <h3 className="text-white font-extrabold text-xl leading-tight">
              {isCorrect ? 'Correct!' : 'Incorrect'}
            </h3>
            {isCorrect && xpEarned > 0 && (
              <p className="text-white/80 text-sm font-medium">+{xpEarned} XP</p>
            )}
          </div>
        </div>

        {/* Wrong answer — show correct */}
        {!isCorrect && (
          <div className="bg-white/20 rounded-xl p-3 mb-3">
            <p className="text-white/80 text-xs font-semibold uppercase tracking-wider mb-1">
              Correct answer
            </p>
            <MathText content={correctAnswer} className="text-white font-semibold text-sm leading-snug" />
          </div>
        )}

        {/* Explanation */}
        {explanation && (
          <div className="bg-white/20 rounded-xl p-3 mb-4">
            <p className="text-white/80 text-xs font-semibold uppercase tracking-wider mb-1">
              Explanation
            </p>
            <MathText content={explanation} className="text-white text-sm leading-relaxed" />
          </div>
        )}

        {/* Difficulty unavailable notice */}
        {difficultyUnavailable && (
          <div className="bg-white/20 rounded-xl p-3 mb-4">
            <p className="text-white text-sm">
              No more questions at your difficulty level — here's one from a different level.
            </p>
          </div>
        )}

        {/* Continue button */}
        <Button
          ref={continueRef}
          variant="secondary"
          fullWidth
          onClick={onContinue}
          className="!bg-white !text-text-main font-bold hover:!bg-gray-50"
        >
          Continue
        </Button>
      </div>
    </div>
  );
}
