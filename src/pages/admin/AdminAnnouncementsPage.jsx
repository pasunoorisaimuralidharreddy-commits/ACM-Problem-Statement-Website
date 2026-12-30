import React, { useState } from 'react'
import { Plus, Edit3, Trash2, Eye, EyeOff, X } from 'lucide-react'
import { useDemo } from '../../context/DemoContext'
import StatusBadge from '../../components/StatusBadge'
import ConfirmModal from '../../components/ConfirmModal'
import { formatTimestampIST } from '../../utils/formatTimestamp'

const EMPTY_ANN = {
  title: '',
  category: 'Update',
  priority: 'high',
  message: '',
  published: true,
}

export default function AdminAnnouncementsPage() {
  const {
    announcements,
    addAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    addToast,
  } = useDemo()

  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_ANN)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.message.trim()) {
      addToast('Title and announcement message are required.', 'warning', 'Missing Fields')
      return
    }
    if (editingId) {
      updateAnnouncement(editingId, form)
      setEditingId(null)
    } else {
      addAnnouncement(form)
    }
    setForm(EMPTY_ANN)
  }

  const startEdit = (ann) => {
    setEditingId(ann.id)
    setForm({
      title: ann.title,
      category: ann.category,
      priority: ann.priority,
      message: ann.message,
      published: ann.published,
    })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setForm(EMPTY_ANN)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-red-400">
          Student Updates
        </span>
        <h1 className="text-3xl font-extrabold text-white mt-1">Announcements</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Create, edit, delete, and publish or unpublish announcements shown to KLU students.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 card-surface rounded-2xl p-6 border border-zinc-800 space-y-4 h-fit"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">
              {editingId ? 'Edit Announcement' : 'Create Announcement'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="text-xs text-zinc-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Cancel
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Mentor Review Schedule"
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-field"
              >
                <option className="bg-zinc-900">Registration</option>
                <option className="bg-zinc-900">Deadline</option>
                <option className="bg-zinc-900">Schedule</option>
                <option className="bg-zinc-900">Update</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="input-field"
              >
                <option value="normal" className="bg-zinc-900">Normal</option>
                <option value="high" className="bg-zinc-900">Important</option>
                <option value="urgent" className="bg-zinc-900">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Message</label>
            <textarea
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Write your update for students..."
              className="input-field resize-none"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
              className="w-4 h-4 accent-red-600 rounded"
            />
            Published (visible to students)
          </label>

          <button type="submit" className="btn-primary w-full text-sm py-2.5">
            <Plus className="w-4 h-4" />
            {editingId ? 'Save Announcement Changes' : 'Create Announcement'}
          </button>
        </form>

        {/* List */}
        <div className="lg:col-span-7 space-y-3">
          {announcements.map((ann) => (
            <div
              key={ann.id}
              className={`card-surface rounded-2xl p-5 border space-y-2.5 ${
                ann.published ? 'border-zinc-800' : 'border-dashed border-zinc-700 opacity-85'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={ann.priority} />
                  <span className="text-[11px] px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300">
                    {ann.category}
                  </span>
                  {!ann.published && <StatusBadge status="Unpublished" label="Draft" />}
                </div>

                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateAnnouncement(ann.id, { published: !ann.published })}
                    title={ann.published ? 'Unpublish' : 'Publish'}
                    className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 cursor-pointer"
                  >
                    {ann.published ? <Eye className="w-3.5 h-3.5 text-emerald-400" /> : <EyeOff className="w-3.5 h-3.5 text-zinc-500" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(ann)}
                    title="Edit"
                    className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(ann)}
                    title="Delete"
                    className="p-2 rounded-lg bg-zinc-900 hover:bg-red-950 border border-zinc-800 text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <h3 className="text-base font-bold text-white">{ann.title}</h3>
              <p className="text-sm text-zinc-300 leading-relaxed">{ann.message}</p>
              <p className="text-[11px] text-zinc-500">
                {ann.published === false ? 'Draft' : formatTimestampIST(ann.createdAt ?? ann.date)}
              </p>
            </div>
          ))}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title="Delete Announcement?"
        message={`Are you sure you want to delete "${confirmDelete?.title}"?`}
        confirmLabel="Delete"
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) deleteAnnouncement(confirmDelete.id)
          setConfirmDelete(null)
        }}
      />
    </div>
  )
}
