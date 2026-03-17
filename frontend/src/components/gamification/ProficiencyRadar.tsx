import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import type { Module } from '../../api/modules';

interface ProficiencyRadarProps {
  modules: Module[];
}

function computeScore(mod: Module): number {
  if (!mod.progress || mod.progress.questionsSeen === 0) return 0;
  const accuracy = mod.progress.questionsCorrect / mod.progress.questionsSeen;
  // Weight by difficulty reached (1-5) so higher difficulty = higher proficiency
  return Math.round(accuracy * (mod.progress.currentDifficulty / 5) * 100);
}

export function ProficiencyRadar({ modules }: ProficiencyRadarProps) {
  const data = modules.map((mod) => ({
    topic: mod.name.length > 15 ? mod.name.slice(0, 13) + '...' : mod.name,
    fullName: mod.name,
    score: computeScore(mod),
    accuracy: mod.progress && mod.progress.questionsSeen > 0
      ? Math.round((mod.progress.questionsCorrect / mod.progress.questionsSeen) * 100)
      : 0,
    difficulty: mod.progress?.currentDifficulty ?? 0,
    attempted: mod.progress?.questionsSeen ?? 0,
  }));

  const hasAnyProgress = data.some((d) => d.score > 0);

  if (!hasAnyProgress) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-gray-400">
        <p className="text-lg font-semibold">No data yet</p>
        <p className="text-sm mt-1">Complete some modules to see your proficiency chart</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <ResponsiveContainer width="100%" height={320}>
        <RadarChart data={data} cx="50%" cy="50%" outerRadius="70%">
          <PolarGrid stroke="#e5e7eb" />
          <PolarAngleAxis
            dataKey="topic"
            tick={{ fontSize: 11, fill: '#6b7280', fontWeight: 500 }}
          />
          <PolarRadiusAxis
            angle={90}
            domain={[0, 100]}
            tick={{ fontSize: 10, fill: '#9ca3af' }}
            tickCount={5}
          />
          <Radar
            name="Proficiency"
            dataKey="score"
            stroke="#6366f1"
            fill="#6366f1"
            fillOpacity={0.25}
            strokeWidth={2}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload;
              return (
                <div className="bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-lg text-sm">
                  <p className="font-bold text-text-main mb-1">{d.fullName}</p>
                  <p className="text-gray-600">Score: <span className="font-semibold text-indigo-600">{d.score}%</span></p>
                  <p className="text-gray-600">Accuracy: {d.accuracy}%</p>
                  <p className="text-gray-600">Difficulty: {d.difficulty}/5</p>
                  <p className="text-gray-600">Attempted: {d.attempted} Qs</p>
                </div>
              );
            }}
          />
        </RadarChart>
      </ResponsiveContainer>
      <p className="text-xs text-gray-400 text-center mt-2">
        Score = Accuracy × (Difficulty Reached / 5)
      </p>
    </div>
  );
}
