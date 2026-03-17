import { apiClient } from './client';

export interface AuthResponse {
  token: string;
  user: { id: string; username: string; email: string; isAdmin?: boolean };
  stats: UserStats;
}

export interface UserStats {
  userId: string;
  xp: number;
  level: number;
  streakDays: number;
  lastActivityDate: string | null;
  lives: number;
  livesLastRechargedAt: number;
  totalQuestionsAnswered: number;
  totalCorrect: number;
}

export async function register(
  username: string,
  email: string,
  password: string
): Promise<AuthResponse> {
  const res = await apiClient.post<AuthResponse>('/auth/register', {
    username,
    email,
    password,
  });
  return res.data;
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const res = await apiClient.post<AuthResponse>('/auth/login', { email, password });
  return res.data;
}
