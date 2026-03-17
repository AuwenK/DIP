import type { Question } from '../../api/sessions';
import { MathText } from '../ui/MathText';

interface MCQQuestionProps {
  question: Question;
  selectedAnswer: string | null;
  onSelect: (answer: string) => void;
  disabled?: boolean;
}

const OPTION_LABELS: Array<keyof NonNullable<Question['options']>> = ['A', 'B', 'C', 'D'];

export function MCQQuestion({ question, selectedAnswer, onSelect, disabled = false }: MCQQuestionProps) {
  const options = question.options;
  if (!options) return null;

  return (
    <div className="space-y-3">
      {OPTION_LABELS.map((label) => {
        const text = options[label];
        if (!text) return null;
        const isSelected = selectedAnswer === text;

        return (
          <button
            key={label}
            onClick={() => !disabled && onSelect(text)}
            disabled={disabled}
            aria-pressed={isSelected}
            className={`
              w-full text-left px-4 py-3 rounded-xl border-2 font-medium text-sm
              transition-all duration-150 flex items-start gap-3
              ${isSelected
                ? 'border-primary bg-primary/10 text-primary dark:bg-primary/20'
                : 'border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card text-text-main dark:text-gray-100 hover:border-primary/40 hover:bg-gray-50 dark:hover:bg-gray-700'
              }
              ${disabled && !isSelected ? 'opacity-70 cursor-not-allowed' : ''}
              ${disabled ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'}
            `}
          >
            <span
              className={`
                inline-flex items-center justify-center w-7 h-7 rounded-lg shrink-0 text-xs font-bold
                ${isSelected ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-[#252D38] text-gray-500 dark:text-gray-400'}
              `}
            >
              {label}
            </span>
            <MathText content={text} className="pt-0.5 leading-snug" />
          </button>
        );
      })}
    </div>
  );
}
