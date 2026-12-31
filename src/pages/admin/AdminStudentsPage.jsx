import React, { useState, useMemo, useEffect } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Search,
  Download,
  RefreshCw,
  RotateCcw,
  X,
  History,
  AlertTriangle,
  Users,
  UserCheck,
  Clock,
  ChevronDown,
} from 'lucide-react'
import { useDemo } from '../../context/DemoContext'
import StatusBadge from '../../components/StatusBadge'
import KpiSummaryBar from '../../components/KpiSummaryBar'
import Pagination from '../../components/Pagination'
import LoadingScreen, { InlineSpinner } from '../../components/LoadingScreen'
import { formatTimestampIST } from '../../utils/formatTimestamp'

const PAGE_SIZE = 8
const AUDIT_PAGE_SIZE = 5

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

  const outletCtx = useOutletContext() || {}
  const globalSearch = outletCtx.globalSearch || ''

  const [searchQuery, setSearchQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)
  const [auditPage, setAuditPage] = useState(1)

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
          selectedAtMs: 0,
          selectionStatus: 'Not Selected',
        })
      })

    // 2) Merge every selection record by Firebase Auth UID (`sel.studentId || sel.id`)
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

      const rawTs = sel.selectedAt ?? sel.createdAt
      const tsMs =
        typeof rawTs?.toMillis === 'function'
          ? rawTs.toMillis()
          : typeof rawTs?.seconds === 'number'
          ? rawTs.seconds * 1000
          : rawTs
          ? new Date(rawTs).getTime() || 0
          : 0

      map.set(uid, {
        ...existing,
        name: existing.name || sel.studentName || 'Student',
        email: existing.email || sel.studentEmail || '',
        selectedProblemId: sel.problemId || null,
        selectedProblemTitle: prob?.title || sel.problemTitle || 'Selected Problem',
        selectedAt: formatTimestampIST(rawTs),
        selectedAtMs: tsMs,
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

  const activeQuery = (searchQuery || globalSearch).trim().toLowerCase()

  const filtered = useMemo(() => {
    const rows = studentRows.filter((s) => {
      const matchesFilter =
        filter === 'All' ||
        (filter === 'Selected' && s.selectedProblemId) ||
        (filter === 'Not Selected' && !s.selectedProblemId)
      const matchesQuery =
        !activeQuery ||
        (s.name || '').toLowerCase().includes(activeQuery) ||
        (s.email || '').toLowerCase().includes(activeQuery) ||
        (s.selectedProblemTitle || '').toLowerCase().includes(activeQuery)
      return matchesFilter && matchesQuery
    })

    return [...rows].sort((a, b) => {
      if (sortBy === 'name') return (a.name || '').localeCompare(b.name || '')
      if (sortBy === 'status') {
        const aSel = a.selectedProblemId ? 1 : 0
        const bSel = b.selectedProblemId ? 1 : 0
        if (bSel !== aSel) return bSel - aSel
        return (a.name || '').localeCompare(b.name || '')
      }
      // Default: newest selections first, then alphabetical
      if (b.selectedAtMs !== a.selectedAtMs) return b.selectedAtMs - a.selectedAtMs
      return (a.name || '').localeCompare(b.name || '')
    })
  }, [studentRows, activeQuery, filter, sortBy])

  useEffect(() => {
    setPage(1)
  }, [activeQuery, filter, sortBy])

  const paginatedStudents = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const paginatedAudits = auditLogs.slice(
    (auditPage - 1) * AUDIT_PAGE_SIZE,
    auditPage * AUDIT_PAGE_SIZE
  )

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
    const headers = [
      'Student Name',
      'KLU Email ID',
      'Selection Status',
      'Selected Problem Statement',
      'Selection Date',
    ]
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
    <div className="space-y-7 animate-fade-in">
      {firestoreError && (
        <div className="rounded-[20px] p-4 bg-[#FFF0F0] border border-[#FFC5C5] text-xs text-[#DF0404] flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{firestoreError}</span>
        </div>
      )}

      {/* Unified 3-Metric Top KPI Bar */}
      <KpiSummaryBar
        items={[
          {
            label: 'Total Students',
            value: studentRows.length.toLocaleString(),
            icon: Users,
          },
          {
            label: 'Selected Students',
            value: selectedCountTotal.toLocaleString(),
            icon: UserCheck,
          },
          {
            label: 'Not Selected',
            value: notSelectedCountTotal.toLocaleString(),
            icon: Clock,
          },
        ]}
      />

      {/* Main White Data Table Card matching Reference ("All Customers") */}
      <div className="bg-white rounded-[30px] shadow-saas p-6 sm:p-8 space-y-6">
        {/* Table Header Bar */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-[22px] font-semibold text-black">All Students</h2>
            <p className="text-sm text-[#16C098] mt-0.5">Active Participants</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search input (#F9FBFF) */}
            <div className="relative flex-1 sm:flex-none sm:w-[216px]">
              <Search className="w-4 h-4 text-[#7E7E7E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search"
                className="search-soft w-full pl-9 pr-3 py-2"
              />
            </div>

            {/* Sort dropdown ("Sort by : Newest v") */}
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#7E7E7E]">
                Sort by :
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="search-soft appearance-none pl-[68px] pr-8 py-2 text-xs font-semibold text-[#3D3C42] cursor-pointer"
              >
                <option value="newest">Newest</option>
                <option value="name">Name (A–Z)</option>
                <option value="status">Status</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#3D3C42] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>

            {/* Status filter pills */}
            <div className="flex items-center gap-1 bg-[#F9FBFF] p-1 rounded-[10px]">
              {['All', 'Selected', 'Not Selected'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilter(st)}
                  className={`px-3 py-1.5 rounded-[8px] text-xs font-medium transition-all cursor-pointer ${
                    filter === st
                      ? 'bg-[#5932EA] text-white shadow-xs'
                      : 'text-[#9197B3] hover:text-black'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportCSV}
              className="btn-secondary text-xs py-2 px-3.5"
            >
              <Download className="w-3.5 h-3.5 text-[#5932EA]" />
              Export CSV
            </button>

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => setResetAllModalOpen(true)}
              className="btn-danger-soft text-xs py-2 px-3.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset All
            </button>
          </div>
        </div>

        {/* Minimalist Reference Data Table */}
        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EEEEEE] text-xs sm:text-[13px] font-medium text-[#B5B7C0]">
                <th className="pb-4 pr-4 font-medium whitespace-nowrap">Student Name</th>
                <th className="pb-4 px-4 font-medium whitespace-nowrap">College Email</th>
                <th className="pb-4 px-4 font-medium whitespace-nowrap">Selected Problem</th>
                <th className="pb-4 px-4 font-medium whitespace-nowrap">Selection Date</th>
                <th className="pb-4 px-4 font-medium whitespace-nowrap">Status</th>
                <th className="pb-4 pl-4 font-medium text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEEEEE] text-sm">
              {paginatedStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#9197B3]">
                    No students match the current search or filter.
                  </td>
                </tr>
              ) : (
                paginatedStudents.map((student) => (
                  <tr key={student.uid} className="hover:bg-[#FAFBFF] transition-colors">
                    <td className="py-4 sm:py-5 pr-4 font-medium text-[#292D32] whitespace-nowrap">
                      {student.name}
                    </td>
                    <td className="py-4 sm:py-5 px-4 text-xs sm:text-sm text-[#292D32] whitespace-nowrap">
                      {student.email}
                    </td>
                    <td className="py-4 sm:py-5 px-4 min-w-[200px]">
                      {student.selectedProblemTitle ? (
                        <p className="text-xs sm:text-sm font-medium text-[#292D32] line-clamp-1">
                          {student.selectedProblemTitle}
                        </p>
                      ) : (
                        <span className="text-xs text-[#B5B7C0]">Not Selected</span>
                      )}
                    </td>
                    <td className="py-4 sm:py-5 px-4 text-xs text-[#7E7E7E] whitespace-nowrap">
                      {student.selectedProblemId ? student.selectedAt : '—'}
                    </td>
                    <td className="py-4 sm:py-5 px-4 whitespace-nowrap">
                      <StatusBadge
                        status={student.selectionStatus}
                        label={student.selectionStatus}
                      />
                    </td>
                    <td className="py-4 sm:py-5 pl-4 text-right whitespace-nowrap">
                      {student.selectedProblemId ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openChangeModal(student)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#F9FBFF] hover:bg-[#EFEAFF] border border-[#E8ECF5] hover:border-[#5932EA]/35 text-xs font-medium text-[#292D32] hover:text-[#5932EA] transition-colors cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5 text-[#5932EA]" />
                            Change
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResetTarget(student)
                              setResetReason('')
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#FFF0F0] hover:bg-[#DF0404] border border-[#FFC5C5] text-xs font-medium text-[#DF0404] hover:text-white transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Reset
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-[#B5B7C0]">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Reference Pagination Bar */}
        <Pagination
          currentPage={page}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          itemLabel="entries"
        />
      </div>

      {/* ADMIN AUDIT LOG CARD */}
      <div className="bg-white rounded-[30px] shadow-saas p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-[20px] font-semibold text-black flex items-center gap-2">
              <History className="w-5 h-5 text-[#5932EA]" />
              Admin Selection Audit Log
            </h2>
            <p className="text-xs sm:text-sm text-[#16C098] mt-0.5">
              Permanent history of admin overrides and resets
            </p>
          </div>
        </div>

        {auditLogs.length === 0 ? (
          <div className="rounded-2xl bg-[#FAFBFF] border border-[#EEEEEE] p-8 text-center">
            <p className="text-xs text-[#9197B3]">
              No selection changes or resets have been performed yet. Every admin change or reset is logged here permanently.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EEEEEE] text-xs font-medium text-[#B5B7C0]">
                    <th className="pb-3.5 pr-4 font-medium whitespace-nowrap">Action</th>
                    <th className="pb-3.5 px-4 font-medium whitespace-nowrap">Student Email</th>
                    <th className="pb-3.5 px-4 font-medium whitespace-nowrap">Previous Problem</th>
                    <th className="pb-3.5 px-4 font-medium whitespace-nowrap">New Problem</th>
                    <th className="pb-3.5 px-4 font-medium whitespace-nowrap">Reason</th>
                    <th className="pb-3.5 pl-4 font-medium whitespace-nowrap">Date &amp; Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEEEEE] text-xs">
                  {paginatedAudits.map((log) => (
                    <tr key={log.id} className="hover:bg-[#FAFBFF] transition-colors">
                      <td className="py-3.5 pr-4 whitespace-nowrap">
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
                      <td className="py-3.5 px-4 font-mono text-[#292D32] whitespace-nowrap">
                        {log.studentEmail}
                      </td>
                      <td className="py-3.5 px-4 text-[#4F5665]">{log.previousProblemTitle}</td>
                      <td className="py-3.5 px-4 font-medium text-[#008767]">
                        {log.newProblemTitle || 'Cleared (Reset)'}
                      </td>
                      <td className="py-3.5 px-4 text-[#7E7E7E]">{log.reason || '—'}</td>
                      <td className="py-3.5 pl-4 text-[#9197B3] whitespace-nowrap">
                        {formatTimestampIST(log.createdAt ?? log.timestampText)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={auditPage}
              totalItems={auditLogs.length}
              pageSize={AUDIT_PAGE_SIZE}
              onPageChange={setAuditPage}
              itemLabel="audit entries"
            />
          </>
        )}
      </div>

      {/* Modal A: Change Problem Statement */}
      {changeTarget && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px] animate-fade-in"
          onClick={() => !isProcessing && setChangeTarget(null)}
        >
          <form
            onSubmit={handleConfirmChange}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-[24px] p-6 sm:p-7 border border-[#EEEEEE] shadow-2xl space-y-4 animate-scale-in"
          >
            <div className="flex items-center justify-between border-b border-[#EEEEEE] pb-3.5">
              <h3 className="text-lg font-semibold text-black">Change Student Problem Statement</h3>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setChangeTarget(null)}
                className="text-[#9197B3] hover:text-black cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl p-4 bg-[#F9FBFF] border border-[#E8ECF5] space-y-1 text-xs">
              <p className="text-[#7E7E7E]">
                Student: <strong className="text-black font-semibold">{changeTarget.name}</strong> ({changeTarget.email})
              </p>
              <p className="text-[#7E7E7E]">
                Current Selection:{' '}
                <strong className="text-[#5932EA] font-semibold">
                  {changeTarget.selectedProblemTitle}
                </strong>
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#292D32] mb-1.5">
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
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.availableSlots} slot{p.availableSlots === 1 ? '' : 's'} left)
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#292D32] mb-1.5">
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

            <div className="rounded-xl p-3.5 bg-[#FFF8E6] border border-[#F2D28B] text-xs text-[#855800] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-[#D99000] shrink-0 mt-0.5" />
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
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px] animate-fade-in"
          onClick={() => !isProcessing && setResetTarget(null)}
        >
          <form
            onSubmit={handleConfirmReset}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-[24px] p-6 sm:p-7 border border-[#EEEEEE] shadow-2xl space-y-4 animate-scale-in"
          >
            <div className="flex items-center justify-between border-b border-[#EEEEEE] pb-3.5">
              <h3 className="text-lg font-semibold text-black">Reset Student Selection?</h3>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setResetTarget(null)}
                className="text-[#9197B3] hover:text-black cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-[#666C7E] leading-relaxed">
              This will permanently remove{' '}
              <strong className="text-black font-semibold">{resetTarget.name}</strong>&apos;s selection (
              <strong className="text-[#DF0404] font-semibold">
                {resetTarget.selectedProblemTitle}
              </strong>
              ), release their reserved slot, and allow them to select another available problem statement.
            </p>

            <div>
              <label className="block text-xs font-medium text-[#292D32] mb-1.5">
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
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] bg-[#DF0404] hover:bg-[#B80303] text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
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
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px] animate-fade-in"
          onClick={() => !isProcessing && setResetAllModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-[24px] p-6 sm:p-7 border border-[#EEEEEE] shadow-2xl space-y-4 animate-scale-in"
          >
            <div className="flex items-center justify-between border-b border-[#EEEEEE] pb-3.5">
              <h3 className="text-lg font-semibold text-black flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-[#DF0404]" />
                Reset All Student Selections?
              </h3>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setResetAllModalOpen(false)}
                className="text-[#9197B3] hover:text-black cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-[#666C7E] leading-relaxed">
              This action will clear the current problem statement selections of all students. All registered students will be allowed to select a new problem statement.
            </p>

            <div className="rounded-2xl p-4 bg-[#F9FBFF] border border-[#E8ECF5] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#7E7E7E]">Total Registered Students</span>
                <span className="font-semibold text-black">{studentRows.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#7E7E7E]">Currently Selected Students</span>
                <span className="font-semibold text-[#008767]">{selectedCountTotal}</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#EEEEEE]">
                <span className="text-[#292D32] font-semibold">Students Affected</span>
                <span className="font-bold text-[#DF0404]">{selectedCountTotal}</span>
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
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] bg-[#DF0404] hover:bg-[#B80303] text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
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
