import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserStats } from '../api/auth';

interface User {
  id: string;
  username: string;
  email: string;
  isAdmin?: boolean;
}

interface AuthState {
  token: string | null;
  user: User | null;
  stats: UserStats | null;
  isAuthenticated: boolean;

  setAuth: (token: string, user: User, stats: UserStats) => void;
  updateStats: (stats: UserStats) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      stats: null,
      isAuthenticated: false,

      setAuth: (token, user, stats) => {
        localStorage.setItem('dip_token', token);
        set({ token, user, stats, isAuthenticated: true });
      },

      updateStats: (stats) => {
        set({ stats });
      },

      logout: () => {
        localStorage.removeItem('dip_token');
        set({ token: null, user: null, stats: null, isAuthenticated: false });
      },
    }),
    {
      name: 'dip-auth',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        stats: state.stats,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
