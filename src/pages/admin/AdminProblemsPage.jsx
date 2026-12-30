import React, { useMemo, useState } from 'react'
import {
  Edit3,
  Trash2,
  Power,
  Lock,
  Unlock,
  RotateCcw,
  X,
  FileCode2,
  AlertTriangle,
  Eye,
  FileSpreadsheet,
  CheckCircle2,
  Ban,
} from 'lucide-react'
import { useDemo } from '../../context/DemoContext'
import StatusBadge from '../../components/StatusBadge'
import ConfirmModal from '../../components/ConfirmModal'
import CsvImportPanel from '../../components/CsvImportPanel'
import { InlineSpinner } from '../../components/LoadingScreen'
import { formatTimestampIST } from '../../utils/formatTimestamp'

const EMPTY_FORM = {
  title: '',
  description: '',
  fullDescription: '',
  expectedSolution: '',
  maxTeams: 4,
}

export default function AdminProblemsPage() {
  const {
    problemStatements,
    selections,
    csvImports,
    updateProblemStatement,
    toggleProblemVisibility,
    bulkSetProblemVisibility,
    resetProblemStatement,
    deleteProblemStatement,
    deleteAllProblemStatements,
    deleteCsvImportBatch,
    isProcessing,
    addToast,
  } = useDemo()

  const [modalOpen, setModalOpen] = useState(false)
  const [editingDocId, setEditingDocId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [confirmReset, setConfirmReset] = useState(null)
  const [togglingId, setTogglingId] = useState(null)
  const [confirmBulkAction, setConfirmBulkAction] = useState(null)
  const [detailProblem, setDetailProblem] = useState(null)

  // Delete All Problem Statements modal state
  const [deleteAllOpen, setDeleteAllOpen] = useState(false)
  const [deleteAllText, setDeleteAllText] = useState('')

  // Remove Imported CSV modal state
  const [removeCsvOpen, setRemoveCsvOpen] = useState(false)
  const [selectedCsvBatch, setSelectedCsvBatch] = useState(null)
  const [confirmCsvDelete, setConfirmCsvDelete] = useState(false)

  const activeCsvImports = useMemo(
    () => (csvImports || []).filter((imp) => imp.status !== 'Deleted'),
    [csvImports]
  )

  const batchStatsMap = useMemo(() => {
    const map = new Map()
    problemStatements.forEach((p) => {
      if (!p.importBatchId) return
      const existing = map.get(p.importBatchId) || { problemCount: 0, affectedStudents: 0 }
      existing.problemCount += 1
      existing.affectedStudents += Number(p.selectedTeams ?? p.selectionCount ?? 0)
      map.set(p.importBatchId, existing)
    })
    return map
  }, [problemStatements])

  const totalAffectedStudents = useMemo(
    () => selections.length,
    [selections]
  )

  const enabledCount = useMemo(
    () => problemStatements.filter((p) => Boolean(p.isPublished)).length,
    [problemStatements]
  )

  const disabledCount = useMemo(
    () => problemStatements.length - enabledCount,
    [problemStatements.length, enabledCount]
  )

  const handleSingleToggle = async (problem) => {
    if (togglingId || isProcessing) return
    setTogglingId(problem.id)
    try {
      await toggleProblemVisibility(problem.id, !problem.isPublished)
    } finally {
      setTogglingId(null)
    }
  }

  // Dynamically collect all unique CSV column headers across all imported problem statements
  const dynamicCsvHeaders = useMemo(() => {
    const seen = new Set()
    const ordered = []
    problemStatements.forEach((p) => {
      const headers = Array.isArray(p.csvHeaders)
        ? p.csvHeaders
        : p.csvData && typeof p.csvData === 'object'
        ? Object.keys(p.csvData)
        : []
      headers.forEach((h) => {
        if (h && !seen.has(h)) {
          seen.add(h)
          ordered.push(h)
        }
      })
    })
    return ordered
  }, [problemStatements])

  const openEdit = (p) => {
    setEditingDocId(p.id)
    setForm({
      title: p.title || '',
      description: p.description || p.shortDescription || '',
      fullDescription: p.fullDescription || '',
      expectedSolution: p.expectedSolution || '',
      maxTeams: Number(p.maxTeams ?? p.maxCapacity ?? 4),
    })
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!editingDocId) return
    if (!form.title.trim() || !form.description.trim()) {
      addToast('Problem title and description are required.', 'warning', 'Missing Fields')
      return
    }

    const cap = [2, 3, 4].includes(Number(form.maxTeams)) ? Number(form.maxTeams) : 4
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      fullDescription: form.fullDescription.trim() || form.description.trim(),
      expectedSolution: form.expectedSolution.trim(),
      capacity: cap,
      maxTeams: cap,
    }

    const res = await updateProblemStatement(editingDocId, payload)
    if (res?.success) {
      setModalOpen(false)
    }
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col 2xl:flex-row 2xl:items-end justify-between gap-4">
        <div className="w-full min-w-0 2xl:flex-1">
          <span className="text-xs font-bold uppercase tracking-wider text-[#38bdf8]">
            ACM KARE Management
          </span>
          <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-white mt-1 whitespace-nowrap">
            Manage Problem Statements
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Import problem statements via CSV (disabled by default) and enable them when ready for students.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 2xl:shrink-0">
          <button
            type="button"
            disabled={problemStatements.length === 0 || disabledCount === 0 || isProcessing}
            onClick={() => setConfirmBulkAction('enable')}
            className="inline-flex items-center gap-2 text-xs sm:text-sm py-2.5 px-4 rounded-xl font-semibold bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <CheckCircle2 className="w-4 h-4" />
            ENABLE ALL
          </button>

          <button
            type="button"
            disabled={problemStatements.length === 0 || enabledCount === 0 || isProcessing}
            onClick={() => setConfirmBulkAction('disable')}
            className="inline-flex items-center gap-2 text-xs sm:text-sm py-2.5 px-4 rounded-xl font-semibold bg-red-600/15 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/40 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Ban className="w-4 h-4" />
            DISABLE ALL
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedCsvBatch(null)
              setConfirmCsvDelete(false)
              setRemoveCsvOpen(true)
            }}
            className="btn-secondary text-xs sm:text-sm py-2.5 px-4"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#38bdf8]" />
            Remove Imported CSV
          </button>

          <button
            type="button"
            disabled={problemStatements.length === 0 || isProcessing}
            onClick={() => {
              setDeleteAllText('')
              setDeleteAllOpen(true)
            }}
            className="inline-flex items-center gap-2 text-xs sm:text-sm py-2.5 px-4 rounded-xl font-semibold bg-red-600/15 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/40 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Trash2 className="w-4 h-4" />
            Delete All Problem Statements
          </button>
        </div>
      </div>

      {/* CSV Upload & Preview Interface */}
      <CsvImportPanel />

      {/* Empty state */}
      {problemStatements.length === 0 ? (
        <div className="card-surface rounded-2xl p-12 text-center border border-[#1b2a47] space-y-3">
          <FileCode2 className="w-10 h-10 text-slate-600 mx-auto" />
          <h2 className="font-display text-lg font-bold text-white">No problem statements imported yet</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Use the <strong>Import Problem Statements</strong> CSV uploader above to add your challenges.
          </p>
        </div>
      ) : (
        <div className="card-surface rounded-2xl border-[#1b2a47] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1b2a47] bg-[#050912] text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-4 whitespace-nowrap">Problem Statement Title</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Max Capacity</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Selected</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Visibility</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Enable / Disable</th>
                  {dynamicCsvHeaders.map((header) => (
                    <th key={header} className="py-3.5 px-4 whitespace-nowrap text-[#38bdf8]">
                      {header}
                    </th>
                  ))}
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1b2a47]/60 text-sm">
                {problemStatements.map((p) => {
                  const isEnabled = Boolean(p.isPublished)
                  return (
                    <tr key={p.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 px-4 min-w-[240px]">
                        <p className="font-semibold text-white">{p.title}</p>
                        <p className="text-[11px] text-zinc-500 line-clamp-1">{p.description}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-zinc-300 whitespace-nowrap">
                        {p.maxTeams} Teams
                      </td>
                      <td className="py-3.5 px-4 text-xs font-bold text-white whitespace-nowrap">
                        {p.selectedTeams} / {p.maxTeams}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge
                          status={isEnabled ? 'Enabled' : 'Disabled'}
                          label={isEnabled ? 'ENABLED' : 'DISABLED'}
                        />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={togglingId === p.id || isProcessing}
                          onClick={() => handleSingleToggle(p)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            isEnabled
                              ? 'bg-red-500/15 border-red-500/40 text-red-300 hover:bg-red-600 hover:text-white'
                              : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-600 hover:text-white'
                          }`}
                        >
                          {togglingId === p.id ? (
                            <InlineSpinner size="sm" />
                          ) : (
                            <Power className="w-3.5 h-3.5" />
                          )}
                          {isEnabled ? 'Disable' : 'Enable'}
                        </button>
                      </td>
                      {dynamicCsvHeaders.map((header) => {
                        const cellVal = p.csvData?.[header]
                        return (
                          <td
                            key={`${p.id}-${header}`}
                            className="py-3.5 px-4 text-xs text-slate-300 min-w-[160px] max-w-[260px] align-top"
                          >
                            {cellVal !== undefined && cellVal !== '' ? (
                              <p className="line-clamp-2 whitespace-pre-wrap break-words">
                                {String(cellVal)}
                              </p>
                            ) : (
                              <span className="text-slate-600 italic">—</span>
                            )}
                          </td>
                        )
                      })}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailProblem(p)}
                            title="View complete imported record"
                            className="p-2 rounded-lg bg-zinc-900 hover:bg-[#0085CA]/20 border border-zinc-800 hover:border-[#0085CA]/50 text-[#38bdf8] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateProblemStatement(p.id, {
                                isManuallyClosed: !p.isManuallyClosed,
                                status: p.isManuallyClosed ? 'available' : 'closed',
                              })
                            }
                            title={p.isManuallyClosed ? 'Reopen slots' : 'Manually close slots'}
                            className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 cursor-pointer"
                          >
                            {p.isManuallyClosed ? (
                              <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-amber-400" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmReset(p)}
                            title="Reset all selections for this problem"
                            className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-amber-300 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            title="Edit problem statement"
                            className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(p)}
                            title="Delete problem statement"
                            className="p-2 rounded-lg bg-zinc-900 hover:bg-red-950 border border-zinc-800 hover:border-red-500/40 text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Problem Statement Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto card-surface rounded-2xl p-6 border border-zinc-800 space-y-4 animate-scale-in"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h2 className="text-xl font-bold text-white">Edit Problem Statement</h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Problem Statement Title
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Enter problem statement title"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Short Description
              </label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Brief summary shown on student cards..."
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Complete Problem Description
              </label>
              <textarea
                rows={3}
                value={form.fullDescription}
                onChange={(e) => setForm({ ...form, fullDescription: e.target.value })}
                placeholder="Full background, context, and challenge details..."
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Expected Solution
              </label>
              <textarea
                rows={2}
                value={form.expectedSolution}
                onChange={(e) => setForm({ ...form, expectedSolution: e.target.value })}
                placeholder="What teams are expected to build and deliver..."
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Maximum Team Capacity
              </label>
              <select
                value={form.maxTeams}
                onChange={(e) => setForm({ ...form, maxTeams: Number(e.target.value) })}
                className="input-field"
              >
                <option value={2} className="bg-zinc-900">2 Teams</option>
                <option value={3} className="bg-zinc-900">3 Teams</option>
                <option value={4} className="bg-zinc-900">4 Teams</option>
              </select>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-zinc-800">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary text-sm">
                Cancel
              </button>
              <button type="submit" className="btn-primary text-sm">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk Enable All / Disable All Confirmation Modal */}
      {confirmBulkAction && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
          onClick={() => !isProcessing && setConfirmBulkAction(null)}
        >
          <div
            className={`w-full max-w-md card-surface rounded-2xl p-6 shadow-2xl border space-y-4 animate-scale-in ${
              confirmBulkAction === 'enable' ? 'border-emerald-500/40' : 'border-red-500/40'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${
                    confirmBulkAction === 'enable'
                      ? 'bg-emerald-600/15 border-emerald-500/35 text-emerald-400'
                      : 'bg-red-600/15 border-red-500/35 text-red-400'
                  }`}
                >
                  {confirmBulkAction === 'enable' ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Ban className="w-5 h-5" />
                  )}
                </div>
                <h3 className="text-lg font-bold text-white">
                  {confirmBulkAction === 'enable'
                    ? 'Enable All Problem Statements?'
                    : 'Disable All Problem Statements?'}
                </h3>
              </div>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setConfirmBulkAction(null)}
                className="text-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl p-3.5 bg-[#080e1a] border border-[#1e2d4a]">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                  Affected Problems
                </p>
                <p
                  className={`text-xl font-extrabold mt-0.5 ${
                    confirmBulkAction === 'enable' ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {confirmBulkAction === 'enable' ? disabledCount : enabledCount}
                </p>
              </div>
              <div className="rounded-xl p-3.5 bg-[#080e1a] border border-[#1e2d4a]">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                  Total Problems
                </p>
                <p className="text-xl font-extrabold text-white mt-0.5">
                  {problemStatements.length}
                </p>
              </div>
            </div>

            <p className="text-sm text-zinc-300 leading-relaxed">
              {confirmBulkAction === 'enable'
                ? `This will enable ${disabledCount} disabled problem statement(s) (out of ${problemStatements.length} total) and make all problem statements visible in the Student Portal.`
                : `This will disable ${enabledCount} enabled problem statement(s) (out of ${problemStatements.length} total) and hide all problem statements from the Student Portal. Existing student selections and selection counts will NOT be affected.`}
            </p>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setConfirmBulkAction(null)}
                className="btn-secondary text-sm py-2 px-4"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={async () => {
                  const res = await bulkSetProblemVisibility(confirmBulkAction === 'enable')
                  if (res?.success) {
                    setConfirmBulkAction(null)
                  }
                }}
                className={`inline-flex items-center gap-2 text-sm py-2 px-4 rounded-xl font-semibold text-white border cursor-pointer disabled:opacity-50 ${
                  confirmBulkAction === 'enable'
                    ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400/30'
                    : 'bg-red-600 hover:bg-red-500 border-red-400/30'
                }`}
              >
                {isProcessing ? (
                  <InlineSpinner size="sm" />
                ) : confirmBulkAction === 'enable' ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Ban className="w-4 h-4" />
                )}
                {confirmBulkAction === 'enable' ? 'Confirm Enable All' : 'Confirm Disable All'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Problem Statement Confirmation Modal */}
      <ConfirmModal
        open={Boolean(confirmReset)}
        variant="warning"
        title="Reset Problem Statement Selections?"
        message={
          confirmReset
            ? `Are you sure you want to reset "${confirmReset.title}"? This will remove all ${confirmReset.selectedTeams} active student selection(s) for this problem, set Selected to 0, and restore Available slots to ${confirmReset.maxTeams}. Affected students will become "Not Selected" and can choose another problem.`
            : ''
        }
        confirmLabel="Yes, Reset Problem"
        onCancel={() => setConfirmReset(null)}
        onConfirm={async () => {
          if (confirmReset) {
            await resetProblemStatement(confirmReset.id)
          }
          setConfirmReset(null)
        }}
      />

      {/* Complete Record Detail Modal */}
      {detailProblem && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
          onClick={() => setDetailProblem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto card-surface rounded-2xl p-6 border border-[#1e2d4a] space-y-5 animate-scale-in"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#1e2d4a] pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#38bdf8]">
                  <FileSpreadsheet className="w-4 h-4" />
                  Complete Problem Statement Record
                </div>
                <h2 className="text-xl font-bold text-white mt-1">{detailProblem.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailProblem(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* System-Managed Fields */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-[#080e1a] border border-[#1e2d4a] p-3">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">Visibility</p>
                <div className="mt-1">
                  <StatusBadge
                    status={detailProblem.isPublished ? 'Enabled' : 'Disabled'}
                    label={detailProblem.isPublished ? 'ENABLED' : 'DISABLED'}
                  />
                </div>
              </div>
              <div className="rounded-xl bg-[#080e1a] border border-[#1e2d4a] p-3">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">Max Capacity</p>
                <p className="text-sm font-bold text-white mt-1">{detailProblem.maxTeams} Teams</p>
              </div>
              <div className="rounded-xl bg-[#080e1a] border border-[#1e2d4a] p-3">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">Selected</p>
                <p className="text-sm font-bold text-white mt-1">
                  {detailProblem.selectedTeams} / {detailProblem.maxTeams}
                </p>
              </div>
              <div className="rounded-xl bg-[#080e1a] border border-[#1e2d4a] p-3">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">Slot Status</p>
                <p className="text-sm font-bold text-white mt-1 capitalize">{detailProblem.status}</p>
              </div>
            </div>

            {/* Imported CSV Fields */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Imported CSV Fields
              </h3>

              {detailProblem.csvData && Object.keys(detailProblem.csvData).length > 0 ? (
                <div className="space-y-2.5">
                  {(Array.isArray(detailProblem.csvHeaders)
                    ? detailProblem.csvHeaders
                    : Object.keys(detailProblem.csvData)
                  ).map((header) => (
                    <div
                      key={header}
                      className="rounded-xl bg-[#080e1a] border border-[#1e2d4a] p-3.5 space-y-1"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                        {header}
                      </p>
                      <p className="text-sm text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
                        {detailProblem.csvData[header] !== undefined &&
                        detailProblem.csvData[header] !== ''
                          ? String(detailProblem.csvData[header])
                          : '—'}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl bg-[#080e1a] border border-[#1e2d4a] p-4 space-y-2 text-sm text-slate-300">
                  <p className="font-semibold text-white">{detailProblem.title}</p>
                  <p className="whitespace-pre-wrap break-words">
                    {detailProblem.fullDescription || detailProblem.description || '—'}
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-[#1e2d4a]">
              <button
                type="button"
                onClick={() => setDetailProblem(null)}
                className="btn-secondary text-sm py-2 px-4"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete All Problem Statements Modal */}
      {deleteAllOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
          onClick={() => !isProcessing && setDeleteAllOpen(false)}
        >
          <div
            className="w-full max-w-lg card-surface rounded-2xl p-6 shadow-2xl border border-red-500/40 space-y-4 animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center border bg-red-600/15 border-red-500/35 text-red-400 shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-white">Delete All Problem Statements</h3>
              </div>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setDeleteAllOpen(false)}
                className="text-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl p-3.5 bg-[#080e1a] border border-[#1e2d4a]">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                  Problem Statements
                </p>
                <p className="text-xl font-extrabold text-white mt-0.5">
                  {problemStatements.length}
                </p>
              </div>
              <div className="rounded-xl p-3.5 bg-[#080e1a] border border-[#1e2d4a]">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                  Selections Reset
                </p>
                <p className="text-xl font-extrabold text-amber-400 mt-0.5">
                  {totalAffectedStudents} student{totalAffectedStudents === 1 ? '' : 's'}
                </p>
              </div>
            </div>

            <p className="text-sm text-zinc-200 leading-relaxed bg-red-950/20 border border-red-500/30 rounded-xl p-3.5">
              Are you sure you want to delete ALL problem statements? This will permanently remove every problem statement and reset the selections of affected students. This action cannot be undone.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Type <span className="font-mono text-red-400 font-bold">DELETE ALL</span> to confirm
              </label>
              <input
                type="text"
                value={deleteAllText}
                onChange={(e) => setDeleteAllText(e.target.value)}
                placeholder="DELETE ALL"
                disabled={isProcessing}
                className="input-field font-mono"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setDeleteAllOpen(false)}
                className="btn-secondary text-sm py-2 px-4"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isProcessing || deleteAllText.trim() !== 'DELETE ALL'}
                onClick={async () => {
                  const res = await deleteAllProblemStatements()
                  if (res?.success) {
                    setDeleteAllOpen(false)
                    setDeleteAllText('')
                  }
                }}
                className="inline-flex items-center gap-2 text-sm py-2 px-4 rounded-xl font-semibold bg-red-600 hover:bg-red-500 text-white border border-red-400/30 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isProcessing ? <InlineSpinner size="sm" /> : <Trash2 className="w-4 h-4" />}
                Delete All Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remove Imported CSV Modal */}
      {removeCsvOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
          onClick={() => !isProcessing && setRemoveCsvOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto card-surface rounded-2xl p-6 shadow-2xl border border-[#1e2d4a] space-y-5 animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#1e2d4a] pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#38bdf8]">
                  <FileSpreadsheet className="w-4 h-4" />
                  CSV Import Batches
                </div>
                <h3 className="text-xl font-bold text-white mt-1">Remove Imported CSV</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Select a previously imported CSV file to remove all problem statements from that upload and reset affected student selections.
                </p>
              </div>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setRemoveCsvOpen(false)}
                className="text-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeCsvImports.length === 0 ? (
              <div className="rounded-xl bg-[#080e1a] border border-[#1e2d4a] p-8 text-center space-y-2">
                <FileSpreadsheet className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-sm font-semibold text-white">No active CSV imports found</p>
                <p className="text-xs text-slate-400">
                  Import a CSV file first to track and manage individual upload batches.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {activeCsvImports.map((imp) => {
                  const batchId = imp.importBatchId || imp.id
                  const liveStats = batchStatsMap.get(batchId) || {
                    problemCount: 0,
                    affectedStudents: 0,
                  }
                  const isSelected =
                    (selectedCsvBatch?.importBatchId || selectedCsvBatch?.id) === batchId

                  return (
                    <button
                      key={batchId}
                      type="button"
                      disabled={isProcessing}
                      onClick={() => {
                        setSelectedCsvBatch(imp)
                        setConfirmCsvDelete(false)
                      }}
                      className={`w-full text-left rounded-xl p-4 border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#0085CA]/15 border-[#38bdf8] shadow-md shadow-[#0085CA]/10'
                          : 'bg-[#080e1a] border-[#1e2d4a] hover:border-[#0085CA]/50'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-white break-all">{imp.fileName}</p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            Uploaded: {formatTimestampIST(imp.importedAt)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
                          <span className="px-2.5 py-1 rounded-lg bg-[#10192b] border border-[#1e2d4a] text-slate-200 font-semibold">
                            {imp.recordCount ?? liveStats.problemCount} imported
                          </span>
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-semibold">
                            {imp.status || 'Imported'}
                          </span>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            {selectedCsvBatch && (
              <div className="rounded-xl bg-red-950/20 border border-red-500/35 p-4 space-y-3 animate-fade-in">
                {(() => {
                  const batchId = selectedCsvBatch.importBatchId || selectedCsvBatch.id
                  const stats = batchStatsMap.get(batchId) || {
                    problemCount: 0,
                    affectedStudents: 0,
                  }
                  return (
                    <>
                      <div className="flex items-start gap-2.5 text-xs text-red-200">
                        <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold text-white">
                            Selected: {selectedCsvBatch.fileName}
                          </p>
                          <p className="mt-1">
                            This will permanently delete{' '}
                            <strong className="text-white">{stats.problemCount}</strong> problem statement(s) from this CSV import and reset{' '}
                            <strong className="text-amber-300">{stats.affectedStudents}</strong> active student selection(s). Unrelated problem statements and CSV imports will not be affected.
                          </p>
                        </div>
                      </div>

                      {confirmCsvDelete ? (
                        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                          <span className="text-xs text-red-300 mr-auto font-medium">
                            Confirm permanent deletion of this CSV import?
                          </span>
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => setConfirmCsvDelete(false)}
                            className="btn-secondary text-xs py-2 px-3"
                          >
                            Back
                          </button>
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={async () => {
                              const res = await deleteCsvImportBatch(batchId)
                              if (res?.success) {
                                setSelectedCsvBatch(null)
                                setConfirmCsvDelete(false)
                                setRemoveCsvOpen(false)
                              }
                            }}
                            className="inline-flex items-center gap-1.5 text-xs py-2 px-4 rounded-xl font-semibold bg-red-600 hover:bg-red-500 text-white border border-red-400/30 cursor-pointer disabled:opacity-50"
                          >
                            {isProcessing ? <InlineSpinner size="sm" /> : <Trash2 className="w-3.5 h-3.5" />}
                            Confirm Delete Import
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => setConfirmCsvDelete(true)}
                            className="inline-flex items-center gap-1.5 text-xs py-2 px-4 rounded-xl font-semibold bg-red-600 hover:bg-red-500 text-white border border-red-400/30 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete Import
                          </button>
                        </div>
                      )}
                    </>
                  )
                })()}
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-[#1e2d4a]">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setRemoveCsvOpen(false)}
                className="btn-secondary text-sm py-2 px-4"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Problem Confirmation Modal (Never blocks deletion; warns about affected students) */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
          onClick={() => !isProcessing && setConfirmDelete(null)}
        >
          <div
            className="w-full max-w-md card-surface rounded-2xl p-6 shadow-2xl border border-red-500/40 space-y-4 animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center border bg-red-600/15 border-red-500/35 text-red-400 shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-white">Delete Problem Statement?</h3>
              </div>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setConfirmDelete(null)}
                className="text-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl p-3.5 bg-[#0d0d11] border border-zinc-800 space-y-1 text-xs">
              <p className="text-zinc-400">
                Problem Title: <strong className="text-white">{confirmDelete.title}</strong>
              </p>
              <p className="text-zinc-400">
                Selected By:{' '}
                <strong className={confirmDelete.selectedTeams > 0 ? 'text-red-400' : 'text-emerald-400'}>
                  {confirmDelete.selectedTeams} student{confirmDelete.selectedTeams === 1 ? '' : 's'}
                </strong>
              </p>
            </div>

            {confirmDelete.selectedTeams > 0 && (
              <div className="rounded-xl p-3 bg-amber-950/25 border border-amber-500/35 text-xs text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Warning: {confirmDelete.selectedTeams} student(s) currently have this problem selected. Their active selection will be removed so they can pick another problem statement.
                </span>
              </div>
            )}

            <p className="text-sm text-zinc-300 leading-relaxed">
              Are you sure you want to permanently delete this problem statement? Existing student selections will also be affected. This action cannot be undone.
            </p>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setConfirmDelete(null)}
                className="btn-secondary text-sm py-2 px-4"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={async () => {
                  await deleteProblemStatement(confirmDelete.id)
                  setConfirmDelete(null)
                }}
                className="inline-flex items-center gap-2 text-sm py-2 px-4 rounded-xl font-semibold bg-red-600 hover:bg-red-500 text-white border border-red-400/30 cursor-pointer disabled:opacity-50"
              >
                {isProcessing ? <InlineSpinner size="sm" /> : <Trash2 className="w-4 h-4" />}
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
