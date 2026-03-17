import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { LivesDisplay } from '../gamification/LivesDisplay';
import { XPBar } from '../gamification/XPBar';
import { StreakBadge } from '../gamification/StreakBadge';

function ThemeToggle() {
  const { theme, setTheme } = useThemeStore();

  const isDark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggle = () => setTheme(isDark ? 'light' : 'dark');

  return (
    <button
      onClick={toggle}
      className="p-2 rounded-lg text-gray-500 hover:text-text-main hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-400 dark:hover:text-gray-100 transition-colors"
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label="Toggle theme"
    >
      {isDark ? (
        /* Sun icon */
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M17.657 17.657l-.707-.707M6.343 6.343l-.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z"
          />
        </svg>
      ) : (
        /* Moon icon */
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
          />
        </svg>
      )}
    </button>
  );
}

export function Navbar() {
  const { user, stats, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path;
  const isAdminActive = location.pathname.startsWith('/admin');

  if (!user || !stats) return null;

  return (
    <nav className="bg-white dark:bg-dark-bg border-b border-gray-100 dark:border-dark-border sticky top-0 z-40 shadow-sm">
      <div className="max-w-6xl mx-auto px-2 sm:px-4 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Logo */}
        <Link to="/home" className="flex items-center gap-2 shrink-0">
          <span className="text-2xl">⚡</span>
          <span className="font-extrabold text-lg text-text-main dark:text-gray-100 tracking-tight hidden sm:block">
            DIP
          </span>
        </Link>

        {/* Nav links */}
        <div className="flex items-center gap-0.5 sm:gap-1">
          <Link
            to="/home"
            className={`px-1.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              isActive('/home')
                ? 'bg-primary/10 text-primary'
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
            }`}
          >
            Learn
          </Link>
          <Link
            to="/profile"
            className={`px-1.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              isActive('/profile')
                ? 'bg-primary/10 text-primary'
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
            }`}
          >
            Profile
          </Link>
          <Link
            to="/chatbot"
            className={`px-1.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              isActive('/chatbot')
                ? 'bg-primary/10 text-primary'
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
            }`}
          >
            <span className="sm:hidden">Chat</span>
            <span className="hidden sm:inline">Chatbot</span>
          </Link>
          {user.isAdmin && (
            <Link
              to="/admin"
              className={`px-1.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                isAdminActive
                  ? 'bg-orange-500/10 text-orange-600'
                  : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              Admin
            </Link>
          )}
        </div>

        {/* Stats + controls */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="hidden md:block w-40">
            <XPBar xp={stats.xp} level={stats.level} compact />
          </div>

          <div className="hidden sm:block">
            <StreakBadge streakDays={stats.streakDays} compact />
          </div>

          {/* Full lives on sm+, compact on mobile */}
          <div className="hidden sm:flex">
            <LivesDisplay lives={stats.lives} livesLastRechargedAt={stats.livesLastRechargedAt} />
          </div>
          <div className="sm:hidden">
            <LivesDisplay lives={stats.lives} livesLastRechargedAt={stats.livesLastRechargedAt} compact />
          </div>

          {/* Theme toggle */}
          <ThemeToggle />

          {/* User + logout */}
          <div className="flex items-center gap-1 sm:gap-2 pl-1 sm:pl-2 border-l border-gray-100 dark:border-gray-700">
            <span className="hidden sm:block text-sm font-semibold text-text-main dark:text-gray-100">
              {user.username}
            </span>
            <button
              onClick={handleLogout}
              className="text-gray-400 hover:text-danger transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-danger focus:ring-offset-2"
              aria-label="Sign out"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
