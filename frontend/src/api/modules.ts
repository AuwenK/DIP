import { apiClient } from './client';

export interface ModuleProgress {
  questionsSeen: number;
  questionsCorrect: number;
  currentDifficulty: number;
  xpEarned: number;
  completed: boolean;
  lastAttemptedAt: number | null;
}

export interface Module {
  id: number;
  name: string;
  description: string;
  iconKey: string;
  totalQuestions: number;
  progress: ModuleProgress | null;
}

export interface ModuleDetail {
  topic: { id: number; name: string; description: string; iconKey: string; orderIndex: number };
  progress: ModuleProgress | null;
  totalQuestions: number;
  difficultyBreakdown: Record<string, number>;
}

export async function getModules(): Promise<Module[]> {
  const res = await apiClient.get<Module[]>('/modules');
  return res.data;
}

export async function getModule(topicId: number): Promise<ModuleDetail> {
  const res = await apiClient.get<ModuleDetail>(`/modules/${topicId}`);
  return res.data;
}
