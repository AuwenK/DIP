import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../api/auth';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/ui/Button';

export function RegisterPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      const result = await register(username.trim(), email.trim(), password);
      setAuth(result.token, result.user, result.stats);
      navigate('/home', { replace: true });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
        'Registration failed. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-white dark:from-primary/10 dark:to-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary rounded-2xl mb-4 shadow-lg">
            <span className="text-3xl">⚡</span>
          </div>
          <h1 className="text-3xl font-extrabold text-text-main dark:text-gray-100">Create account</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2">Start mastering engineering circuits</p>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { emoji: '🎯', text: 'Adaptive difficulty' },
            { emoji: '❤️', text: '5 lives per day' },
            { emoji: '🔥', text: 'Streak bonuses' },
          ].map((f) => (
            <div key={f.text} className="bg-white dark:bg-dark-card rounded-xl p-3 text-center border border-gray-100 dark:border-dark-border">
              <div className="text-2xl mb-1">{f.emoji}</div>
              <p className="text-xs font-medium text-gray-600 dark:text-gray-300">{f.text}</p>
            </div>
          ))}
        </div>

        <div className="bg-white dark:bg-dark-card rounded-3xl shadow-sm border border-gray-100 dark:border-dark-border p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div role="alert" className="bg-danger/10 border border-danger/20 rounded-xl p-3 text-danger text-sm font-medium">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-text-main dark:text-gray-200 mb-2" htmlFor="username">
                Username
              </label>
              <input id="username" type="text" autoComplete="username" className="input"
                placeholder="your_name" value={username} onChange={(e) => setUsername(e.target.value)}
                required minLength={2} maxLength={30} />
            </div>

            <div>
              <label className="block text-sm font-semibold text-text-main dark:text-gray-200 mb-2" htmlFor="email">
                Email
              </label>
              <input id="email" type="email" autoComplete="email" className="input"
                placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>

            <div>
              <label className="block text-sm font-semibold text-text-main dark:text-gray-200 mb-2" htmlFor="password">
                Password
              </label>
              <input id="password" type="password" autoComplete="new-password" className="input"
                placeholder="Min. 6 characters" value={password} onChange={(e) => setPassword(e.target.value)}
                required minLength={6} />
            </div>

            <Button type="submit" fullWidth isLoading={loading} size="lg">
              Create account
            </Button>
          </form>

          <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-primary font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
