import { useEffect, useState } from 'react';
import {
  getAdminQuestions,
  getAdminTopics,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  type AdminQuestion,
  type AdminTopic,
} from '../../api/admin';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

const EMPTY_FORM = {
  topicId: '',
  difficulty: '1',
  type: 'mcq',
  prompt: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  answer: '',
  imageUrl: '',
  explanation: '',
};

export function AdminQuestions() {
  const [questions, setQuestions] = useState<AdminQuestion[]>([]);
  const [topics, setTopics] = useState<AdminTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTopic, setFilterTopic] = useState<number | undefined>();
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminQuestion | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [q, t] = await Promise.all([getAdminQuestions(filterTopic), getAdminTopics()]);
      setQuestions(q);
      setTopics(t);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [filterTopic]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, topicId: String(filterTopic ?? topics[0]?.id ?? '') });
    setShowModal(true);
  };

  const openEdit = (q: AdminQuestion) => {
    setEditingId(q.id);
    setForm({
      topicId: String(q.topicId),
      difficulty: String(q.difficulty),
      type: q.type,
      prompt: q.prompt,
      optionA: q.optionA ?? '',
      optionB: q.optionB ?? '',
      optionC: q.optionC ?? '',
      optionD: q.optionD ?? '',
      answer: q.answer,
      imageUrl: q.imageUrl ?? '',
      explanation: q.explanation ?? '',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingId) {
        await updateQuestion(editingId, form as any);
      } else {
        await createQuestion(form as any);
      }
      setShowModal(false);
      load();
    } catch (err: any) {
      alert(err?.response?.data?.error ?? 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteQuestion(deleteTarget.id);
      setDeleteTarget(null);
      load();
    } catch (err: any) {
      alert(err?.response?.data?.error ?? 'Failed to delete');
    }
  };

  const updateField = (field: string, value: string) => setForm((prev) => ({ ...prev, [field]: value }));

  const topicName = (id: number) => topics.find((t) => t.id === id)?.name ?? `Topic ${id}`;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-extrabold text-text-main">Manage Questions</h1>
        <Button size="sm" onClick={openCreate}>Add Question</Button>
      </div>

      {/* Filter */}
      <div className="mb-4 flex items-center gap-3">
        <label className="text-sm font-semibold text-gray-500">Filter by topic:</label>
        <select
          className="input !w-auto !py-2 !px-3 text-sm"
          value={filterTopic ?? ''}
          onChange={(e) => setFilterTopic(e.target.value ? Number(e.target.value) : undefined)}
        >
          <option value="">All topics</option>
          {topics.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
        <span className="text-sm text-gray-400">{questions.length} questions</span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left px-4 py-3 font-semibold text-gray-500 w-12">ID</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-500">Topic</th>
                  <th className="text-center px-4 py-3 font-semibold text-gray-500 w-12">Diff</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-500">Prompt</th>
                  <th className="text-center px-4 py-3 font-semibold text-gray-500 w-16">Type</th>
                  <th className="text-center px-4 py-3 font-semibold text-gray-500 w-24">Actions</th>
                </tr>
              </thead>
              <tbody>
                {questions.map((q) => (
                  <tr key={q.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-400">{q.id}</td>
                    <td className="px-4 py-3 text-xs font-medium">{topicName(q.topicId)}</td>
                    <td className="px-4 py-3 text-center">{q.difficulty}</td>
                    <td className="px-4 py-3 text-text-main max-w-xs truncate">{q.prompt}</td>
                    <td className="px-4 py-3 text-center text-xs uppercase text-gray-400">{q.type}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openEdit(q)}
                          className="text-xs px-2 py-1 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => setDeleteTarget(q)}
                          className="text-xs px-2 py-1 rounded-lg border border-danger/30 text-danger hover:bg-danger/10 transition-colors"
                        >
                          Del
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingId ? 'Edit Question' : 'New Question'}>
        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">Topic</label>
              <select className="input !py-2 text-sm" value={form.topicId} onChange={(e) => updateField('topicId', e.target.value)}>
                <option value="">Select...</option>
                {topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">Difficulty</label>
              <select className="input !py-2 text-sm" value={form.difficulty} onChange={(e) => updateField('difficulty', e.target.value)}>
                {[1,2,3,4,5].map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">Type</label>
              <select className="input !py-2 text-sm" value={form.type} onChange={(e) => updateField('type', e.target.value)}>
                <option value="mcq">MCQ</option>
                <option value="long">Long</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Prompt</label>
            <textarea className="input !py-2 text-sm resize-none h-20" value={form.prompt} onChange={(e) => updateField('prompt', e.target.value)} />
          </div>

          {form.type === 'mcq' && (
            <div className="grid grid-cols-2 gap-3">
              {(['A', 'B', 'C', 'D'] as const).map((letter) => (
                <div key={letter}>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Option {letter}</label>
                  <input className="input !py-2 text-sm" value={(form as any)[`option${letter}`]} onChange={(e) => updateField(`option${letter}`, e.target.value)} />
                </div>
              ))}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Answer</label>
            <input className="input !py-2 text-sm" value={form.answer} onChange={(e) => updateField('answer', e.target.value)} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Image URL (optional)</label>
            <input className="input !py-2 text-sm" value={form.imageUrl} onChange={(e) => updateField('imageUrl', e.target.value)} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Explanation (optional)</label>
            <textarea className="input !py-2 text-sm resize-none h-16" value={form.explanation} onChange={(e) => updateField('explanation', e.target.value)} />
          </div>
        </div>

        <div className="flex gap-3 mt-4">
          <Button variant="secondary" onClick={() => setShowModal(false)} fullWidth>Cancel</Button>
          <Button onClick={handleSave} isLoading={saving} fullWidth>{editingId ? 'Save' : 'Create'}</Button>
        </div>
      </Modal>

      {/* Delete confirmation */}
      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete question?">
        <div className="py-2">
          <p className="text-gray-500 text-sm mb-6">
            Delete question #{deleteTarget?.id}? This cannot be undone.
          </p>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)} fullWidth>Cancel</Button>
            <Button variant="danger" onClick={handleDelete} fullWidth>Delete</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
