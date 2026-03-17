import { apiClient } from './client';
import type { UserStats } from './auth';

export interface MeResponse {
  user: { id: string; username: string; email: string };
  stats: UserStats;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  xp: number;
  level: number;
  streakDays: number;
}

export async function getMe(): Promise<MeResponse> {
  const res = await apiClient.get<MeResponse>('/users/me');
  return res.data;
}

export async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  const res = await apiClient.get<LeaderboardEntry[]>('/users/leaderboard');
  return res.data;
}
