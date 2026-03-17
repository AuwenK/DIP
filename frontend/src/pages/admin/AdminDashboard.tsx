import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminStats, type AdminStats } from '../../api/admin';

export function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAdminStats()
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!stats) {
    return <p className="text-gray-500 text-center py-10">Failed to load stats.</p>;
  }

  const cards = [
    { label: 'Users', value: stats.totalUsers, link: '/admin/users', color: 'bg-blue-500' },
    { label: 'Questions', value: stats.totalQuestions, link: '/admin/questions', color: 'bg-green-500' },
    { label: 'Topics', value: stats.totalTopics, link: '/admin/topics', color: 'bg-purple-500' },
    { label: 'Sessions', value: stats.totalSessions, link: null, color: 'bg-orange-500' },
    { label: 'Completed', value: stats.completedSessions, link: null, color: 'bg-teal-500' },
    { label: 'Accuracy', value: `${stats.overallAccuracy}%`, link: null, color: 'bg-pink-500' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-text-main mb-6">Admin Dashboard</h1>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        {cards.map((card) => {
          const inner = (
            <div className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-shadow">
              <div className={`w-10 h-10 ${card.color} rounded-xl flex items-center justify-center mb-3`}>
                <span className="text-white text-lg font-bold">{String(card.value).charAt(0)}</span>
              </div>
              <p className="text-2xl font-extrabold text-text-main">{card.value}</p>
              <p className="text-sm text-gray-500 mt-1">{card.label}</p>
            </div>
          );

          return card.link ? (
            <Link key={card.label} to={card.link}>{inner}</Link>
          ) : (
            <div key={card.label}>{inner}</div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/admin/users"
          className="card hover:shadow-md transition-shadow text-center"
        >
          <p className="text-lg font-bold text-text-main">Manage Users</p>
          <p className="text-sm text-gray-400 mt-1">View, promote, or remove users</p>
        </Link>
        <Link
          to="/admin/questions"
          className="card hover:shadow-md transition-shadow text-center"
        >
          <p className="text-lg font-bold text-text-main">Manage Questions</p>
          <p className="text-sm text-gray-400 mt-1">Add, edit, or delete questions</p>
        </Link>
        <Link
          to="/admin/topics"
          className="card hover:shadow-md transition-shadow text-center"
        >
          <p className="text-lg font-bold text-text-main">Manage Topics</p>
          <p className="text-sm text-gray-400 mt-1">Add or edit topic modules</p>
        </Link>
      </div>
    </div>
  );
}
