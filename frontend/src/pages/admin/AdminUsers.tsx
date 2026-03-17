import { useEffect, useState } from 'react';
import { getAdminUsers, toggleUserAdmin, deleteUser, refillUserLives, type AdminUser } from '../../api/admin';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

export function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);

  const load = () => {
    setLoading(true);
    getAdminUsers()
      .then(setUsers)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleToggleAdmin = async (user: AdminUser) => {
    try {
      await toggleUserAdmin(user.id, !user.isAdmin);
      load();
    } catch (err: any) {
      alert(err?.response?.data?.error ?? 'Failed to update user');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteUser(deleteTarget.id);
      setDeleteTarget(null);
      load();
    } catch (err: any) {
      alert(err?.response?.data?.error ?? 'Failed to delete user');
    }
  };

  const handleRefillLives = async (user: AdminUser) => {
    try {
      await refillUserLives(user.id);
      load();
    } catch (err: any) {
      alert(err?.response?.data?.error ?? 'Failed to refill hearts');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-text-main mb-6">Manage Users</h1>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 font-semibold text-gray-500">Username</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-500">Email</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-500">Level</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-500">XP</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-500">Hearts</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-500">Questions</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-500">Admin</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-text-main">{user.username}</td>
                  <td className="px-4 py-3 text-gray-500">{user.email}</td>
                  <td className="px-4 py-3 text-center">{user.level ?? '-'}</td>
                  <td className="px-4 py-3 text-center">{user.xp ?? '-'}</td>
                  <td className="px-4 py-3 text-center">{user.lives ?? '-'}</td>
                  <td className="px-4 py-3 text-center">{user.totalQuestionsAnswered ?? 0}</td>
                  <td className="px-4 py-3 text-center">
                    {user.isAdmin ? (
                      <span className="inline-block px-2 py-0.5 bg-primary/10 text-primary text-xs font-bold rounded-full">
                        Admin
                      </span>
                    ) : (
                      <span className="text-gray-400 text-xs">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => handleToggleAdmin(user)}
                        className="text-xs px-2 py-1 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors"
                      >
                        {user.isAdmin ? 'Remove admin' : 'Make admin'}
                      </button>
                      <button
                        onClick={() => handleRefillLives(user)}
                        className="text-xs px-2 py-1 rounded-lg border border-primary/30 text-primary hover:bg-primary/10 transition-colors"
                      >
                        Refill hearts
                      </button>
                      <button
                        onClick={() => setDeleteTarget(user)}
                        className="text-xs px-2 py-1 rounded-lg border border-danger/30 text-danger hover:bg-danger/10 transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete user?"
      >
        <div className="py-2">
          <p className="text-gray-500 text-sm mb-6">
            This will permanently delete <strong>{deleteTarget?.username}</strong> and all their data. This cannot be undone.
          </p>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)} fullWidth>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete} fullWidth>
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
