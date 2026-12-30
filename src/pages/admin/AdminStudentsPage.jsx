import React, { useState, useMemo } from 'react'
import { Search, Download, RefreshCw, RotateCcw, X, History, AlertTriangle, Users, CheckCircle2, Clock } from 'lucide-react'
import { useDemo } from '../../context/DemoContext'
import StatusBadge from '../../components/StatusBadge'
import LoadingScreen, { InlineSpinner } from '../../components/LoadingScreen'
import { formatTimestampIST } from '../../utils/formatTimestamp'

export default function AdminStudentsPage() {
  const {
    users,
    selections,
    problemStatements,
    auditLogs,
    dataLoading,
    firestoreError,
    adminChangeSelection,
    adminResetSelection,
    adminResetAllSelections,
    isProcessing,
    addToast,
  } = useDemo()

  const [searchQuery, setSearchQuery] = useState('')
  const [filter, setFilter] = useState('All')

  // Admin Change Selection modal state
  const [changeTarget, setChangeTarget] = useState(null)
  const [newProblemId, setNewProblemId] = useState('')
  const [changeReason, setChangeReason] = useState('')

  // Admin Reset Selection modal state
  const [resetTarget, setResetTarget] = useState(null)
  const [resetReason, setResetReason] = useState('')

  // Admin Reset All Selections modal state
  const [resetAllModalOpen, setResetAllModalOpen] = useState(false)

  const studentRows = useMemo(() => {
    const map = new Map()

    // 1) Add all non-admin users keyed by Firebase Auth UID (`u.uid || u.id`)
    users
      .filter((u) => u.role !== 'admin')
      .forEach((u) => {
        const uid = u.uid || u.id
        if (!uid) return
        map.set(uid, {
          uid,
          name: u.name || (u.email ? u.email.split('@')[0] : 'Student'),
          email: u.email || '',
          status: u.isActive === false ? 'Disabled' : u.status || 'Active',
          selectedProblemId: null,
          selectedProblemTitle: null,
          selectedAt: null,
          selectionStatus: 'Not Selected',
        })
      })

    // 2) Merge every selection record by Firebase Auth UID (`sel.studentId || sel.id`)
    //    Ensures new selections always appear immediately even if user doc fields differ
    selections.forEach((sel) => {
      const uid = sel.studentId || sel.id
      if (!uid) return
      const prob = problemStatements.find((p) => p.id === sel.problemId)
      const existing = map.get(uid) || {
        uid,
        name: sel.studentName || (sel.studentEmail ? sel.studentEmail.split('@')[0] : 'Student'),
        email: sel.studentEmail || '',
        status: 'Active',
      }

      map.set(uid, {
        ...existing,
        name: existing.name || sel.studentName || 'Student',
        email: existing.email || sel.studentEmail || '',
        selectedProblemId: sel.problemId || null,
        selectedProblemTitle: prob?.title || sel.problemTitle || 'Selected Problem',
        selectedAt: formatTimestampIST(sel.selectedAt ?? sel.createdAt),
        selectionStatus: 'Selected',
      })
    })

    return Array.from(map.values())
  }, [users, selections, problemStatements])

  const selectedCountTotal = useMemo(
    () => studentRows.filter((s) => Boolean(s.selectedProblemId)).length,
    [studentRows]
  )
  const notSelectedCountTotal = studentRows.length - selectedCountTotal

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return studentRows.filter((s) => {
      const matchesFilter =
        filter === 'All' ||
        (filter === 'Selected' && s.selectedProblemId) ||
        (filter === 'Not Selected' && !s.selectedProblemId)
      const matchesQuery =
        !q ||
        (s.name || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        (s.selectedProblemTitle || '').toLowerCase().includes(q)
      return matchesFilter && matchesQuery
    })
  }, [studentRows, searchQuery, filter])

  // Available problems for Change Selection dropdown (excluding student's current problem, with slots > 0)
  const availableTargetProblems = useMemo(() => {
    if (!changeTarget) return []
    return problemStatements.filter(
      (p) => p.id !== changeTarget.selectedProblemId && p.availableSlots > 0
    )
  }, [problemStatements, changeTarget])

  const openChangeModal = (student) => {
    setChangeTarget(student)
    const firstAvailable = problemStatements.find(
      (p) => p.id !== student.selectedProblemId && p.availableSlots > 0
    )
    setNewProblemId(firstAvailable?.id || '')
    setChangeReason('')
  }

  const handleConfirmChange = async (e) => {
    e.preventDefault()
    if (!changeTarget || !newProblemId) {
      addToast('Please select a new problem statement.', 'warning', 'Select Problem')
      return
    }
    const res = await adminChangeSelection({
      studentUid: changeTarget.uid,
      newProblemId,
      reason: changeReason,
    })
    if (res?.success) {
      setChangeTarget(null)
    }
  }

  const handleConfirmReset = async (e) => {
    e.preventDefault()
    if (!resetTarget) return
    const res = await adminResetSelection({
      studentUid: resetTarget.uid,
      reason: resetReason,
    })
    if (res?.success) {
      setResetTarget(null)
      setResetReason('')
    }
  }

  const handleConfirmResetAll = async () => {
    const res = await adminResetAllSelections()
    if (res?.success) {
      setResetAllModalOpen(false)
    }
  }

  const handleExportCSV = () => {
    const headers = ['Student Name', 'KLU Email ID', 'Selection Status', 'Selected Problem Statement', 'Selection Date']
    const rows = studentRows.map((s) => [
      `"${s.name}"`,
      s.email,
      s.selectionStatus,
      `"${s.selectedProblemTitle || 'Not Selected'}"`,
      `"${s.selectedProblemId ? s.selectedAt : '-'}"`,
    ])
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'hackportal-klu-students.csv'
    link.click()
    URL.revokeObjectURL(url)
    addToast('Exported student selection list to CSV.', 'success', 'CSV Downloaded')
  }

  if (dataLoading) {
    return <LoadingScreen label="Loading live student records from Firestore..." />
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {firestoreError && (
        <div className="rounded-2xl p-4 bg-red-950/30 border border-red-500/40 text-xs text-red-200 flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{firestoreError}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#38bdf8]">
            ACM KARE Selection Management
          </span>
          <h1 className="font-display text-3xl font-bold text-white mt-1">Student List &amp; Selections</h1>
          <p className="text-sm text-slate-400 mt-1">
            Live Firestore view of student selections, with admin change and reset controls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => setResetAllModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-950/60 hover:bg-red-900/70 border border-red-500/50 text-xs font-semibold text-red-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-4 h-4 text-red-400" />
            Reset All Selections
          </button>
          <button type="button" onClick={handleExportCSV} className="btn-secondary text-xs py-2.5 px-4">
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Live Synchronized Student Counts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card-surface rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Total Registered Students</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-white mt-0.5">{studentRows.length}</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#050912] border border-[#1b2a47] flex items-center justify-center">
            <Users className="w-4 h-4 text-[#38bdf8]" />
          </div>
        </div>
        <div className="card-surface rounded-2xl p-4 border border-[#1b2a47] flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Selected a Problem</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-emerald-400 mt-0.5">{selectedCountTotal}</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
        </div>
        <div className="card-surface rounded-2xl p-4 border border-[#1b2a47] flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Not Selected</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-amber-400 mt-0.5">{notSelectedCountTotal}</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by student name, @klu.ac.in email, or problem title..."
            className="input-field pl-10"
          />
        </div>
        <div className="flex gap-2">
          {['All', 'Selected', 'Not Selected'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                filter === st
                  ? 'bg-[#0085CA]/20 border-[#0085CA]/60 text-white'
                  : 'bg-[#0b1220] border-[#1e2d4a] text-slate-400 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Student Selection Table */}
      <div className="card-surface rounded-2xl border border-[#1b2a47] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1b2a47] bg-[#050912] text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-4">Student Name</th>
                <th className="py-3.5 px-4">College Email</th>
                <th className="py-3.5 px-4">Selected Problem Statement</th>
                <th className="py-3.5 px-4">Selection Date &amp; Time</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1b2a47]/60 text-sm">
              {filtered.map((student) => (
                <tr key={student.uid} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-4 font-semibold text-white whitespace-nowrap">
                    {student.name}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-zinc-300 whitespace-nowrap">
                    {student.email}
                  </td>
                  <td className="py-3.5 px-4 min-w-[200px]">
                    {student.selectedProblemTitle ? (
                      <p className="text-xs font-medium text-white">
                        {student.selectedProblemTitle}
                      </p>
                    ) : (
                      <span className="text-xs text-zinc-500">Not Selected</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-zinc-400 whitespace-nowrap">
                    {student.selectedProblemId ? student.selectedAt : '—'}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <StatusBadge
                      status={student.selectionStatus}
                      label={student.selectionStatus}
                    />
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    {student.selectedProblemId ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openChangeModal(student)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
                          Change
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(student)
                            setResetReason('')
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-950/50 hover:bg-red-900/50 border border-red-500/40 text-xs font-semibold text-red-300 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Reset
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-zinc-600">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADMIN AUDIT LOG */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
          <History className="w-5 h-5 text-[#38bdf8]" />
          Admin Selection Audit Log
        </h2>
        <div className="card-surface rounded-2xl border border-[#1b2a47] overflow-hidden">
          {auditLogs.length === 0 ? (
            <p className="p-6 text-xs text-slate-500 text-center">
              No selection changes or resets have been performed yet. Every admin change or reset is logged here permanently.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1b2a47] bg-[#050912] text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Student Email</th>
                    <th className="py-3 px-4">Previous Problem</th>
                    <th className="py-3 px-4">New Problem</th>
                    <th className="py-3 px-4">Reason</th>
                    <th className="py-3 px-4">Date &amp; Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70 text-xs">
                  {auditLogs.slice(0, 5).map((log) => (
                    <tr key={log.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusBadge
                          status={
                            log.actionType === 'RESET' ||
                            log.actionType === 'RESET_PROBLEM' ||
                            log.actionType === 'RESET_ALL_SELECTIONS'
                              ? 'Closed'
                              : 'Closing Soon'
                          }
                          label={log.actionType}
                        />
                      </td>
                      <td className="py-3 px-4 font-mono text-zinc-200 whitespace-nowrap">
                        {log.studentEmail}
                      </td>
                      <td className="py-3 px-4 text-zinc-300">{log.previousProblemTitle}</td>
                      <td className="py-3 px-4 text-emerald-300">
                        {log.newProblemTitle || 'Cleared (Reset)'}
                      </td>
                      <td className="py-3 px-4 text-zinc-400">{log.reason || '—'}</td>
                      <td className="py-3 px-4 text-zinc-500 whitespace-nowrap">
                        {formatTimestampIST(log.createdAt ?? log.timestampText)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal A: Change Problem Statement */}
      {changeTarget && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in"
          onClick={() => !isProcessing && setChangeTarget(null)}
        >
          <form
            onSubmit={handleConfirmChange}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg card-surface rounded-2xl p-6 border border-zinc-800 space-y-4 animate-scale-in"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-lg font-bold text-white">Change Student Problem Statement</h3>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setChangeTarget(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl p-3.5 bg-[#0d0d11] border border-zinc-800 space-y-1 text-xs">
              <p className="text-zinc-400">
                Student: <strong className="text-white">{changeTarget.name}</strong> ({changeTarget.email})
              </p>
              <p className="text-zinc-400">
                Current Selection: <strong className="text-amber-300">{changeTarget.selectedProblemTitle}</strong>
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                New Problem Statement
              </label>
              <select
                value={newProblemId}
                onChange={(e) => setNewProblemId(e.target.value)}
                className="input-field"
              >
                {availableTargetProblems.length === 0 ? (
                  <option value="">No other problem statements have available slots</option>
                ) : (
                  availableTargetProblems.map((p) => (
                    <option key={p.id} value={p.id} className="bg-zinc-900">
                      {p.title} ({p.availableSlots} slot{p.availableSlots === 1 ? '' : 's'} left)
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Reason for Change (Audit Log)
              </label>
              <input
                type="text"
                value={changeReason}
                onChange={(e) => setChangeReason(e.target.value)}
                placeholder="e.g. Approved track transfer request"
                className="input-field"
              />
            </div>

            <div className="rounded-xl p-3 bg-amber-950/20 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                The previous selection will be replaced, its reserved slot will be released, and a slot will be reserved in the new problem.
              </span>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setChangeTarget(null)}
                className="btn-secondary text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isProcessing || !newProblemId}
                className="btn-primary text-sm"
              >
                {isProcessing ? <InlineSpinner size="sm" /> : <RefreshCw className="w-4 h-4" />}
                Confirm Change
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal B: Reset Student Selection */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in"
          onClick={() => !isProcessing && setResetTarget(null)}
        >
          <form
            onSubmit={handleConfirmReset}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md card-surface rounded-2xl p-6 border border-red-500/40 space-y-4 animate-scale-in"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-lg font-bold text-white">Reset Student Selection?</h3>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setResetTarget(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-zinc-300 leading-relaxed">
              This will permanently remove <strong className="text-white">{resetTarget.name}</strong>&apos;s selection (
              <strong className="text-red-300">{resetTarget.selectedProblemTitle}</strong>), release their reserved slot, and allow them to select another available problem statement.
            </p>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Reason for Reset (Audit Log)
              </label>
              <input
                type="text"
                value={resetReason}
                onChange={(e) => setResetReason(e.target.value)}
                placeholder="e.g. Student requested re-selection"
                className="input-field"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setResetTarget(null)}
                className="btn-secondary text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isProcessing}
                className="btn-primary text-sm"
              >
                {isProcessing ? <InlineSpinner size="sm" /> : <RotateCcw className="w-4 h-4" />}
                Confirm Reset
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Modal C: Reset All Student Selections */}
      {resetAllModalOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in"
          onClick={() => !isProcessing && setResetAllModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md card-surface rounded-2xl p-6 border border-red-500/40 space-y-4 animate-scale-in"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-red-400" />
                Reset All Student Selections?
              </h3>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setResetAllModalOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-zinc-300 leading-relaxed">
              This action will clear the current problem statement selections of all students. All registered students will be allowed to select a new problem statement.
            </p>

            <div className="rounded-xl p-4 bg-[#0d0d11] border border-zinc-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Total Registered Students</span>
                <span className="font-bold text-white">{studentRows.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Currently Selected Students</span>
                <span className="font-bold text-emerald-400">{selectedCountTotal}</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80">
                <span className="text-zinc-300 font-semibold">Students Affected</span>
                <span className="font-extrabold text-red-400">{selectedCountTotal}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setResetAllModalOpen(false)}
                className="btn-secondary text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleConfirmResetAll}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {isProcessing ? <InlineSpinner size="sm" /> : <RotateCcw className="w-4 h-4" />}
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
