import { useNavigate } from 'react-router-dom';
import type { Module } from '../../api/modules';
import { Button } from '../ui/Button';

interface ModuleCardProps {
  module: Module;
}

export function ModuleCard({ module }: ModuleCardProps) {
  const navigate = useNavigate();
  const { progress } = module;

  const accuracyPercent =
    progress && progress.questionsSeen > 0
      ? Math.round((progress.questionsCorrect / progress.questionsSeen) * 100)
      : null;

  const difficultyLabel = (d: number) =>
    ['', 'Beginner', 'Easy', 'Medium', 'Hard', 'Expert'][d] ?? 'Unknown';

  return (
    <div
      role="button"
      tabIndex={0}
      className="bg-white dark:bg-dark-card rounded-2xl border-2 border-gray-100 dark:border-dark-border p-5 hover:border-primary/30 hover:shadow-md transition-all duration-200 cursor-pointer group focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
      onClick={() => navigate(`/modules/${module.id}`)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(`/modules/${module.id}`); } }}
      aria-label={`${module.name} module`}
    >
      <div className="flex items-start gap-4">
        <div className="w-14 h-14 rounded-2xl bg-primary/10 dark:bg-primary/20 flex items-center justify-center text-3xl shrink-0 group-hover:bg-primary/20 dark:group-hover:bg-primary/30 transition-colors">
          {module.iconKey}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-base text-text-main dark:text-gray-100 group-hover:text-primary transition-colors">
            {module.name}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">{module.description}</p>

          <div className="flex items-center gap-3 mt-2 flex-wrap">
            <span className="text-xs text-gray-400 dark:text-gray-500">{module.totalQuestions} questions</span>

            {progress && (
              <>
                <span className="text-xs text-gray-300 dark:text-gray-600">•</span>
                <span className="text-xs font-medium text-primary">{progress.xpEarned} XP earned</span>

                {accuracyPercent !== null && (
                  <>
                    <span className="text-xs text-gray-300 dark:text-gray-600">•</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{accuracyPercent}% accuracy</span>
                  </>
                )}

                <span className="text-xs text-gray-300 dark:text-gray-600">•</span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {difficultyLabel(progress.currentDifficulty)} level
                </span>
              </>
            )}
          </div>

          {progress && progress.questionsSeen > 0 && (
            <div className="mt-3">
              <div
                role="progressbar"
                aria-valuenow={Math.min(100, Math.round((progress.questionsSeen / Math.max(module.totalQuestions, 1)) * 100))}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${module.name} progress`}
                className="w-full bg-gray-100 dark:bg-[#252D38] rounded-full h-2 overflow-hidden"
              >
                <div
                  className="h-full bg-primary rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, (progress.questionsSeen / Math.max(module.totalQuestions, 1)) * 100)}%` }}
                />
              </div>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{progress.questionsSeen} practiced</p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex justify-end">
        {progress?.completed ? (
          <span className="px-3 py-1.5 rounded-lg text-xs font-bold bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400">
            Completed
          </span>
        ) : (
          <Button size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/modules/${module.id}`); }}>
            {progress ? 'Continue' : 'Start'}
          </Button>
        )}
      </div>
    </div>
  );
}
