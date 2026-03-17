import { apiClient } from './client';

// ─── Dashboard ───────────────────────────────────────────────────────────────
export interface AdminStats {
  totalUsers: number;
  totalQuestions: number;
  totalTopics: number;
  totalSessions: number;
  completedSessions: number;
  totalAnswers: number;
  correctAnswers: number;
  overallAccuracy: number;
}

export async function getAdminStats(): Promise<AdminStats> {
  const res = await apiClient.get<AdminStats>('/admin/stats');
  return res.data;
}

// ─── Users ───────────────────────────────────────────────────────────────────
export interface AdminUser {
  id: string;
  username: string;
  email: string;
  isAdmin: boolean;
  createdAt: number;
  xp: number | null;
  level: number | null;
  streakDays: number | null;
  lives: number | null;
  totalQuestionsAnswered: number | null;
  totalCorrect: number | null;
}

export async function getAdminUsers(): Promise<AdminUser[]> {
  const res = await apiClient.get<AdminUser[]>('/admin/users');
  return res.data;
}

export async function toggleUserAdmin(userId: string, isAdmin: boolean): Promise<void> {
  await apiClient.patch(`/admin/users/${userId}/admin`, { isAdmin });
}

export async function deleteUser(userId: string): Promise<void> {
  await apiClient.delete(`/admin/users/${userId}`);
}

export async function refillUserLives(userId: string): Promise<void> {
  await apiClient.patch(`/admin/users/${userId}/lives/refill`);
}

// ─── Questions ───────────────────────────────────────────────────────────────
export interface AdminQuestion {
  id: number;
  topicId: number;
  difficulty: number;
  type: string;
  prompt: string;
  optionA: string | null;
  optionB: string | null;
  optionC: string | null;
  optionD: string | null;
  answer: string;
  imageUrl: string | null;
  explanation: string | null;
}

export async function getAdminQuestions(topicId?: number): Promise<AdminQuestion[]> {
  const params = topicId ? { topicId: String(topicId) } : {};
  const res = await apiClient.get<AdminQuestion[]>('/admin/questions', { params });
  return res.data;
}

export async function createQuestion(data: Partial<AdminQuestion>): Promise<AdminQuestion> {
  const res = await apiClient.post<AdminQuestion>('/admin/questions', data);
  return res.data;
}

export async function updateQuestion(id: number, data: Partial<AdminQuestion>): Promise<AdminQuestion> {
  const res = await apiClient.put<AdminQuestion>(`/admin/questions/${id}`, data);
  return res.data;
}

export async function deleteQuestion(id: number): Promise<void> {
  await apiClient.delete(`/admin/questions/${id}`);
}

// ─── Topics ──────────────────────────────────────────────────────────────────
export interface AdminTopic {
  id: number;
  name: string;
  description: string;
  iconKey: string;
  orderIndex: number;
  questionCount: number;
}

export async function getAdminTopics(): Promise<AdminTopic[]> {
  const res = await apiClient.get<AdminTopic[]>('/admin/topics');
  return res.data;
}

export async function createTopic(data: { name: string; description: string; iconKey: string }): Promise<AdminTopic> {
  const res = await apiClient.post<AdminTopic>('/admin/topics', data);
  return res.data;
}

export async function updateTopic(id: number, data: Partial<AdminTopic>): Promise<AdminTopic> {
  const res = await apiClient.put<AdminTopic>(`/admin/topics/${id}`, data);
  return res.data;
}
