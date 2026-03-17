import { useEffect, useState } from 'react';
import { getAdminTopics, createTopic, updateTopic, type AdminTopic } from '../../api/admin';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

export function AdminTopics() {
  const [topics, setTopics] = useState<AdminTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: '', description: '', iconKey: '' });
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    getAdminTopics()
      .then(setTopics)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({ name: '', description: '', iconKey: '' });
    setShowModal(true);
  };

  const openEdit = (t: AdminTopic) => {
    setEditingId(t.id);
    setForm({ name: t.name, description: t.description, iconKey: t.iconKey });
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingId) {
        await updateTopic(editingId, form);
      } else {
        await createTopic(form);
      }
      setShowModal(false);
      load();
    } catch (err: any) {
      alert(err?.response?.data?.error ?? 'Failed to save');
    } finally {
      setSaving(false);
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
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-extrabold text-text-main">Manage Topics</h1>
        <Button size="sm" onClick={openCreate}>Add Topic</Button>
      </div>

      <div className="space-y-3">
        {topics.map((topic) => (
          <div
            key={topic.id}
            className="bg-white rounded-2xl border border-gray-100 p-5 flex items-center justify-between hover:shadow-sm transition-shadow"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center text-2xl">
                {topic.iconKey}
              </div>
              <div>
                <p className="font-bold text-text-main">{topic.name}</p>
                <p className="text-sm text-gray-500">{topic.description}</p>
                <p className="text-xs text-gray-400 mt-1">{topic.questionCount} questions</p>
              </div>
            </div>
            <button
              onClick={() => openEdit(topic)}
              className="text-sm px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors font-medium"
            >
              Edit
            </button>
          </div>
        ))}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingId ? 'Edit Topic' : 'New Topic'}>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Name</label>
            <input
              className="input !py-2 text-sm"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Description</label>
            <textarea
              className="input !py-2 text-sm resize-none h-20"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Icon (emoji)</label>
            <input
              className="input !py-2 text-sm !w-20"
              value={form.iconKey}
              onChange={(e) => setForm((p) => ({ ...p, iconKey: e.target.value }))}
            />
          </div>
        </div>
        <div className="flex gap-3 mt-4">
          <Button variant="secondary" onClick={() => setShowModal(false)} fullWidth>Cancel</Button>
          <Button onClick={handleSave} isLoading={saving} fullWidth>{editingId ? 'Save' : 'Create'}</Button>
        </div>
      </Modal>
    </div>
  );
}
