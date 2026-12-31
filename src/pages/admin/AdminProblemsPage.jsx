import React, { useMemo, useState, useEffect } from 'react'
import { useOutletContext } from 'react-router-dom'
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
  Search,
  ChevronDown,
  Layers,
} from 'lucide-react'
import { useDemo } from '../../context/DemoContext'
import StatusBadge from '../../components/StatusBadge'
import ConfirmModal from '../../components/ConfirmModal'
import CsvImportPanel from '../../components/CsvImportPanel'
import KpiSummaryBar from '../../components/KpiSummaryBar'
import Pagination from '../../components/Pagination'
import { InlineSpinner } from '../../components/LoadingScreen'
import { formatTimestampIST } from '../../utils/formatTimestamp'

const EMPTY_FORM = {
  title: '',
  description: '',
  fullDescription: '',
  expectedSolution: '',
  maxTeams: 4,
}

const PAGE_SIZE = 8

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

  const outletCtx = useOutletContext() || {}
  const globalSearch = outletCtx.globalSearch || ''

  const [localSearch, setLocalSearch] = useState('')
  const [visibilityFilter, setVisibilityFilter] = useState('All')
  const [page, setPage] = useState(1)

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

  const totalAffectedStudents = useMemo(() => selections.length, [selections])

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

  const query = (localSearch || globalSearch).trim().toLowerCase()

  const filteredProblems = useMemo(() => {
    return problemStatements.filter((p) => {
      const isEnabled = Boolean(p.isPublished)
      const matchesFilter =
        visibilityFilter === 'All' ||
        (visibilityFilter === 'Enabled' && isEnabled) ||
        (visibilityFilter === 'Disabled' && !isEnabled)

      if (!matchesFilter) return false
      if (!query) return true

      const inCore =
        (p.title || '').toLowerCase().includes(query) ||
        (p.description || '').toLowerCase().includes(query)
      if (inCore) return true

      if (p.csvData && typeof p.csvData === 'object') {
        return Object.values(p.csvData).some((val) =>
          String(val ?? '').toLowerCase().includes(query)
        )
      }
      return false
    })
  }, [problemStatements, visibilityFilter, query])

  useEffect(() => {
    setPage(1)
  }, [visibilityFilter, query])

  const paginatedProblems = filteredProblems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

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
    <div className="space-y-7 animate-fade-in">
      {/* Unified KPI Bar */}
      <KpiSummaryBar
        items={[
          {
            label: 'Total Problems',
            value: problemStatements.length.toLocaleString(),
            icon: FileCode2,
          },
          {
            label: 'Enabled Tracks',
            value: enabledCount.toLocaleString(),
            icon: CheckCircle2,
          },
          {
            label: 'Disabled / Draft',
            value: disabledCount.toLocaleString(),
            icon: Layers,
          },
        ]}
      />

      {/* CSV Upload & Preview Interface */}
      <CsvImportPanel />

      {/* Main White Table Card */}
      <div className="bg-white rounded-[30px] shadow-saas p-6 sm:p-8 space-y-6">
        <div className="flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-[22px] font-semibold text-black">
              All Problem Statements
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Soft Search */}
            <div className="relative flex-1 sm:flex-none sm:w-[200px]">
              <Search className="w-4 h-4 text-[#7E7E7E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search"
                className="search-soft w-full pl-9 pr-3 py-2"
              />
            </div>

            {/* Visibility dropdown */}
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#7E7E7E]">
                Show :
              </span>
              <select
                value={visibilityFilter}
                onChange={(e) => setVisibilityFilter(e.target.value)}
                className="search-soft appearance-none pl-[56px] pr-8 py-2 text-xs font-semibold text-[#3D3C42] cursor-pointer"
              >
                <option value="All">All</option>
                <option value="Enabled">Enabled</option>
                <option value="Disabled">Disabled</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#3D3C42] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>

            <button
              type="button"
              disabled={problemStatements.length === 0 || disabledCount === 0 || isProcessing}
              onClick={() => setConfirmBulkAction('enable')}
              className="btn-success-soft text-xs py-2 px-3.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Enable All
            </button>

            <button
              type="button"
              disabled={problemStatements.length === 0 || enabledCount === 0 || isProcessing}
              onClick={() => setConfirmBulkAction('disable')}
              className="btn-danger-soft text-xs py-2 px-3.5"
            >
              <Ban className="w-3.5 h-3.5" />
              Disable All
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedCsvBatch(null)
                setConfirmCsvDelete(false)
                setRemoveCsvOpen(true)
              }}
              className="btn-secondary text-xs py-2 px-3.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#5932EA]" />
              Remove CSV
            </button>

            <button
              type="button"
              disabled={problemStatements.length === 0 || isProcessing}
              onClick={() => {
                setDeleteAllText('')
                setDeleteAllOpen(true)
              }}
              className="btn-danger-soft text-xs py-2 px-3.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete All
            </button>
          </div>
        </div>

        {/* Empty state */}
        {problemStatements.length === 0 ? (
          <div className="rounded-[22px] p-12 text-center bg-[#FAFBFF] border border-[#EEEEEE] space-y-3">
            <FileCode2 className="w-10 h-10 text-[#B5B7C0] mx-auto" />
            <h3 className="text-lg font-semibold text-black">
              No problem statements imported yet
            </h3>
          </div>
        ) : filteredProblems.length === 0 ? (
          <div className="rounded-[22px] p-10 text-center bg-[#FAFBFF] border border-[#EEEEEE] space-y-2">
            <p className="text-sm font-semibold text-black">No matching problem statements</p>
            <p className="text-xs text-[#9197B3]">Try adjusting your search or filter.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EEEEEE] text-xs sm:text-[13px] font-medium text-[#B5B7C0]">
                    <th className="pb-4 pr-4 font-medium whitespace-nowrap">
                      Problem Statement Title
                    </th>
                    <th className="pb-4 px-4 font-medium whitespace-nowrap">Max Capacity</th>
                    <th className="pb-4 px-4 font-medium whitespace-nowrap">Selected</th>
                    <th className="pb-4 px-4 font-medium whitespace-nowrap">Visibility</th>
                    <th className="pb-4 px-4 font-medium whitespace-nowrap">Toggle</th>
                    {dynamicCsvHeaders.map((header) => (
                      <th
                        key={header}
                        className="pb-4 px-4 font-medium whitespace-nowrap text-[#5932EA]"
                      >
                        {header}
                      </th>
                    ))}
                    <th className="pb-4 pl-4 font-medium text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEEEEE] text-sm">
                  {paginatedProblems.map((p) => {
                    const isEnabled = Boolean(p.isPublished)
                    return (
                      <tr key={p.id} className="hover:bg-[#FAFBFF] transition-colors">
                        <td className="py-4 pr-4 min-w-[240px]">
                          <p className="font-medium text-[#292D32]">{p.title}</p>
                          <p className="text-xs text-[#9197B3] line-clamp-1 mt-0.5">
                            {p.description}
                          </p>
                        </td>
                        <td className="py-4 px-4 text-xs sm:text-sm text-[#292D32] whitespace-nowrap">
                          {p.maxTeams} Teams
                        </td>
                        <td className="py-4 px-4 text-xs sm:text-sm font-semibold text-[#333333] whitespace-nowrap">
                          {p.selectedTeams} / {p.maxTeams}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <StatusBadge
                            status={isEnabled ? 'Enabled' : 'Disabled'}
                            label={isEnabled ? 'Enabled' : 'Disabled'}
                          />
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            disabled={togglingId === p.id || isProcessing}
                            onClick={() => handleSingleToggle(p)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-xs font-medium border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                              isEnabled
                                ? 'bg-[#FFF0F0] border-[#FFC5C5] text-[#DF0404] hover:bg-[#DF0404] hover:text-white'
                                : 'bg-[#16C098]/20 border-[#00B087] text-[#008767] hover:bg-[#00B087] hover:text-white'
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
                              className="py-4 px-4 text-xs text-[#4F5665] min-w-[160px] max-w-[260px] align-top"
                            >
                              {cellVal !== undefined && cellVal !== '' ? (
                                <p className="line-clamp-2 whitespace-pre-wrap break-words">
                                  {String(cellVal)}
                                </p>
                              ) : (
                                <span className="text-[#B5B7C0] italic">—</span>
                              )}
                            </td>
                          )
                        })}
                        <td className="py-4 pl-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDetailProblem(p)}
                              title="View complete imported record"
                              className="p-2 rounded-lg bg-[#F9FBFF] hover:bg-[#EFEAFF] border border-[#E8ECF5] hover:border-[#5932EA]/40 text-[#5932EA] transition-colors cursor-pointer"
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
                              className="p-2 rounded-lg bg-[#F9FBFF] hover:bg-[#F1F4FC] border border-[#E8ECF5] transition-colors cursor-pointer"
                            >
                              {p.isManuallyClosed ? (
                                <Unlock className="w-3.5 h-3.5 text-[#00AC4F]" />
                              ) : (
                                <Lock className="w-3.5 h-3.5 text-[#D99000]" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmReset(p)}
                              title="Reset all selections for this problem"
                              className="p-2 rounded-lg bg-[#F9FBFF] hover:bg-[#FFF8E6] border border-[#E8ECF5] hover:border-[#F2D28B] text-[#D99000] transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(p)}
                              title="Edit problem statement"
                              className="p-2 rounded-lg bg-[#F9FBFF] hover:bg-[#F1F4FC] border border-[#E8ECF5] text-[#292D32] transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(p)}
                              title="Delete problem statement"
                              className="p-2 rounded-lg bg-[#FFF0F0] hover:bg-[#DF0404] border border-[#FFC5C5] text-[#DF0404] hover:text-white transition-colors cursor-pointer"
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

            <Pagination
              currentPage={page}
              totalItems={filteredProblems.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
              itemLabel="entries"
            />
          </>
        )}
      </div>

      {/* Edit Problem Statement Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px] animate-fade-in"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-[24px] p-6 sm:p-7 border border-[#EEEEEE] shadow-2xl space-y-4 animate-scale-in"
          >
            <div className="flex items-center justify-between border-b border-[#EEEEEE] pb-3.5">
              <h2 className="text-xl font-semibold text-black">Edit Problem Statement</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#9197B3] hover:text-black cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#292D32] mb-1.5">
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
              <label className="block text-xs font-medium text-[#292D32] mb-1.5">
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
              <label className="block text-xs font-medium text-[#292D32] mb-1.5">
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
              <label className="block text-xs font-medium text-[#292D32] mb-1.5">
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
              <label className="block text-xs font-medium text-[#292D32] mb-1.5">
                Maximum Team Capacity
              </label>
              <select
                value={form.maxTeams}
                onChange={(e) => setForm({ ...form, maxTeams: Number(e.target.value) })}
                className="input-field"
              >
                <option value={2}>2 Teams</option>
                <option value={3}>3 Teams</option>
                <option value={4}>4 Teams</option>
              </select>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-[#EEEEEE]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn-secondary text-sm"
              >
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
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px] animate-fade-in"
          onClick={() => !isProcessing && setConfirmBulkAction(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-[24px] p-6 sm:p-7 shadow-2xl border border-[#EEEEEE] space-y-4 animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                    confirmBulkAction === 'enable'
                      ? 'kpi-icon-circle text-[#00AC4F]'
                      : 'bg-[#FFC5C5]/60 text-[#DF0404]'
                  }`}
                >
                  {confirmBulkAction === 'enable' ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Ban className="w-5 h-5" />
                  )}
                </div>
                <h3 className="text-lg font-semibold text-black">
                  {confirmBulkAction === 'enable'
                    ? 'Enable All Problem Statements?'
                    : 'Disable All Problem Statements?'}
                </h3>
              </div>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setConfirmBulkAction(null)}
                className="text-[#9197B3] hover:text-black cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl p-3.5 bg-[#F9FBFF] border border-[#E8ECF5]">
                <p className="text-[11px] font-medium text-[#9197B3]">Affected Problems</p>
                <p
                  className={`text-xl font-semibold mt-0.5 ${
                    confirmBulkAction === 'enable' ? 'text-[#008767]' : 'text-[#DF0404]'
                  }`}
                >
                  {confirmBulkAction === 'enable' ? disabledCount : enabledCount}
                </p>
              </div>
              <div className="rounded-2xl p-3.5 bg-[#F9FBFF] border border-[#E8ECF5]">
                <p className="text-[11px] font-medium text-[#9197B3]">Total Problems</p>
                <p className="text-xl font-semibold text-[#333333] mt-0.5">
                  {problemStatements.length}
                </p>
              </div>
            </div>

            <p className="text-sm text-[#666C7E] leading-relaxed">
              {confirmBulkAction === 'enable'
                ? `This will enable ${disabledCount} disabled problem statement(s) (out of ${problemStatements.length} total) and make all problem statements visible in the Student Portal.`
                : `This will disable ${enabledCount} enabled problem statement(s) (out of ${problemStatements.length} total) and hide all problem statements from the Student Portal. Existing student selections and selection counts will NOT be affected.`}
            </p>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setConfirmBulkAction(null)}
                className="btn-secondary text-sm py-2.5 px-4"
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
                className={`inline-flex items-center gap-2 text-sm py-2.5 px-5 rounded-[10px] font-medium text-white cursor-pointer disabled:opacity-50 ${
                  confirmBulkAction === 'enable'
                    ? 'bg-[#00B087] hover:bg-[#009472]'
                    : 'bg-[#DF0404] hover:bg-[#B80303]'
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
          className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px] animate-fade-in"
          onClick={() => setDetailProblem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white rounded-[28px] p-6 sm:p-8 border border-[#EEEEEE] shadow-2xl space-y-5 animate-scale-in"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#EEEEEE] pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#5932EA]">
                  <FileSpreadsheet className="w-4 h-4" />
                  Complete Problem Statement Record
                </div>
                <h2 className="text-xl font-semibold text-black mt-1">{detailProblem.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailProblem(null)}
                className="text-[#9197B3] hover:text-black cursor-pointer"
                aria-label="Close details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* System-Managed Fields */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-[#F9FBFF] border border-[#E8ECF5] p-3.5">
                <p className="text-[11px] text-[#9197B3]">Visibility</p>
                <div className="mt-1.5">
                  <StatusBadge
                    status={detailProblem.isPublished ? 'Enabled' : 'Disabled'}
                    label={detailProblem.isPublished ? 'Enabled' : 'Disabled'}
                  />
                </div>
              </div>
              <div className="rounded-2xl bg-[#F9FBFF] border border-[#E8ECF5] p-3.5">
                <p className="text-[11px] text-[#9197B3]">Max Capacity</p>
                <p className="text-base font-semibold text-[#333333] mt-1">
                  {detailProblem.maxTeams} Teams
                </p>
              </div>
              <div className="rounded-2xl bg-[#F9FBFF] border border-[#E8ECF5] p-3.5">
                <p className="text-[11px] text-[#9197B3]">Selected</p>
                <p className="text-base font-semibold text-[#333333] mt-1">
                  {detailProblem.selectedTeams} / {detailProblem.maxTeams}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F9FBFF] border border-[#E8ECF5] p-3.5">
                <p className="text-[11px] text-[#9197B3]">Slot Status</p>
                <p className="text-base font-semibold text-[#333333] mt-1 capitalize">
                  {detailProblem.status}
                </p>
              </div>
            </div>

            {/* Imported CSV Fields */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9197B3]">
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
                      className="rounded-2xl bg-[#F9FBFF] border border-[#E8ECF5] p-4 space-y-1"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5932EA]">
                        {header}
                      </p>
                      <p className="text-sm text-[#292D32] whitespace-pre-wrap break-words leading-relaxed">
                        {detailProblem.csvData[header] !== undefined &&
                        detailProblem.csvData[header] !== ''
                          ? String(detailProblem.csvData[header])
                          : '—'}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl bg-[#F9FBFF] border border-[#E8ECF5] p-4 space-y-2 text-sm text-[#4F5665]">
                  <p className="font-semibold text-black">{detailProblem.title}</p>
                  <p className="whitespace-pre-wrap break-words">
                    {detailProblem.fullDescription || detailProblem.description || '—'}
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-[#EEEEEE]">
              <button
                type="button"
                onClick={() => setDetailProblem(null)}
                className="btn-secondary text-sm py-2 px-5"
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
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px] animate-fade-in"
          onClick={() => !isProcessing && setDeleteAllOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-[24px] p-6 sm:p-7 shadow-2xl border border-[#EEEEEE] space-y-4 animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center bg-[#FFC5C5]/60 text-[#DF0404] shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold text-black">Delete All Problem Statements</h3>
              </div>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setDeleteAllOpen(false)}
                className="text-[#9197B3] hover:text-black cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl p-3.5 bg-[#F9FBFF] border border-[#E8ECF5]">
                <p className="text-[11px] font-medium text-[#9197B3]">Problem Statements</p>
                <p className="text-xl font-semibold text-[#333333] mt-0.5">
                  {problemStatements.length}
                </p>
              </div>
              <div className="rounded-2xl p-3.5 bg-[#F9FBFF] border border-[#E8ECF5]">
                <p className="text-[11px] font-medium text-[#9197B3]">Selections Reset</p>
                <p className="text-xl font-semibold text-[#DF0404] mt-0.5">
                  {totalAffectedStudents} student{totalAffectedStudents === 1 ? '' : 's'}
                </p>
              </div>
            </div>

            <p className="text-sm text-[#B80303] leading-relaxed bg-[#FFF0F0] border border-[#FFC5C5] rounded-2xl p-4">
              Are you sure you want to delete ALL problem statements? This will permanently remove every problem statement and reset the selections of affected students. This action cannot be undone.
            </p>

            <div>
              <label className="block text-xs font-medium text-[#292D32] mb-1.5">
                Type <span className="font-mono text-[#DF0404] font-semibold">DELETE ALL</span> to confirm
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
                className="btn-secondary text-sm py-2.5 px-4"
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
                className="inline-flex items-center gap-2 text-sm py-2.5 px-5 rounded-[10px] font-medium bg-[#DF0404] hover:bg-[#B80303] text-white cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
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
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px] animate-fade-in"
          onClick={() => !isProcessing && setRemoveCsvOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-[28px] p-6 sm:p-8 shadow-2xl border border-[#EEEEEE] space-y-5 animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#EEEEEE] pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#5932EA]">
                  <FileSpreadsheet className="w-4 h-4" />
                  CSV Import Batches
                </div>
                <h3 className="text-xl font-semibold text-black mt-1">Remove Imported CSV</h3>
                <p className="text-xs text-[#9197B3] mt-0.5">
                  Select a previously imported CSV file to remove all problem statements from that upload and reset affected student selections.
                </p>
              </div>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setRemoveCsvOpen(false)}
                className="text-[#9197B3] hover:text-black cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeCsvImports.length === 0 ? (
              <div className="rounded-2xl bg-[#FAFBFF] border border-[#EEEEEE] p-8 text-center space-y-2">
                <FileSpreadsheet className="w-8 h-8 text-[#B5B7C0] mx-auto" />
                <p className="text-sm font-semibold text-black">No active CSV imports found</p>
                <p className="text-xs text-[#9197B3]">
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
                      className={`w-full text-left rounded-2xl p-4 border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#EFEAFF]/45 border-[#5932EA]'
                          : 'bg-[#F9FBFF] border-[#E8ECF5] hover:border-[#5932EA]/40'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-black break-all">
                            {imp.fileName}
                          </p>
                          <p className="text-xs text-[#9197B3] mt-0.5">
                            Uploaded: {formatTimestampIST(imp.importedAt)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
                          <span className="px-2.5 py-1 rounded-md bg-white border border-[#E8ECF5] text-[#292D32] font-medium">
                            {imp.recordCount ?? liveStats.problemCount} imported
                          </span>
                          <StatusBadge status="Enabled" label={imp.status || 'Imported'} />
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            {selectedCsvBatch && (
              <div className="rounded-2xl bg-[#FFF0F0] border border-[#FFC5C5] p-4 space-y-3 animate-fade-in">
                {(() => {
                  const batchId = selectedCsvBatch.importBatchId || selectedCsvBatch.id
                  const stats = batchStatsMap.get(batchId) || {
                    problemCount: 0,
                    affectedStudents: 0,
                  }
                  return (
                    <>
                      <div className="flex items-start gap-2.5 text-xs text-[#B80303]">
                        <AlertTriangle className="w-4 h-4 text-[#DF0404] shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-black">
                            Selected: {selectedCsvBatch.fileName}
                          </p>
                          <p className="mt-1 leading-relaxed">
                            This will permanently delete{' '}
                            <strong className="text-black">{stats.problemCount}</strong> problem statement(s) from this CSV import and reset{' '}
                            <strong className="text-[#DF0404]">{stats.affectedStudents}</strong> active student selection(s). Unrelated problem statements and CSV imports will not be affected.
                          </p>
                        </div>
                      </div>

                      {confirmCsvDelete ? (
                        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                          <span className="text-xs text-[#DF0404] mr-auto font-medium">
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
                            className="inline-flex items-center gap-1.5 text-xs py-2 px-4 rounded-[10px] font-medium bg-[#DF0404] hover:bg-[#B80303] text-white cursor-pointer disabled:opacity-50"
                          >
                            {isProcessing ? (
                              <InlineSpinner size="sm" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                            Confirm Delete Import
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => setConfirmCsvDelete(true)}
                            className="inline-flex items-center gap-1.5 text-xs py-2 px-4 rounded-[10px] font-medium bg-[#DF0404] hover:bg-[#B80303] text-white cursor-pointer"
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

            <div className="flex justify-end pt-3 border-t border-[#EEEEEE]">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setRemoveCsvOpen(false)}
                className="btn-secondary text-sm py-2 px-5"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Problem Confirmation Modal */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px] animate-fade-in"
          onClick={() => !isProcessing && setConfirmDelete(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-[24px] p-6 sm:p-7 shadow-2xl border border-[#EEEEEE] space-y-4 animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center bg-[#FFC5C5]/60 text-[#DF0404] shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold text-black">Delete Problem Statement?</h3>
              </div>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setConfirmDelete(null)}
                className="text-[#9197B3] hover:text-black cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl p-4 bg-[#F9FBFF] border border-[#E8ECF5] space-y-1 text-xs">
              <p className="text-[#7E7E7E]">
                Problem Title:{' '}
                <strong className="text-black font-semibold">{confirmDelete.title}</strong>
              </p>
              <p className="text-[#7E7E7E]">
                Selected By:{' '}
                <strong
                  className={
                    confirmDelete.selectedTeams > 0
                      ? 'text-[#DF0404] font-semibold'
                      : 'text-[#008767] font-semibold'
                  }
                >
                  {confirmDelete.selectedTeams} student
                  {confirmDelete.selectedTeams === 1 ? '' : 's'}
                </strong>
              </p>
            </div>

            {confirmDelete.selectedTeams > 0 && (
              <div className="rounded-xl p-3.5 bg-[#FFF8E6] border border-[#F2D28B] text-xs text-[#855800] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#D99000] shrink-0 mt-0.5" />
                <span>
                  Warning: {confirmDelete.selectedTeams} student(s) currently have this problem selected. Their active selection will be removed so they can pick another problem statement.
                </span>
              </div>
            )}

            <p className="text-sm text-[#666C7E] leading-relaxed">
              Are you sure you want to permanently delete this problem statement? Existing student selections will also be affected. This action cannot be undone.
            </p>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setConfirmDelete(null)}
                className="btn-secondary text-sm py-2.5 px-4"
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
                className="inline-flex items-center gap-2 text-sm py-2.5 px-5 rounded-[10px] font-medium bg-[#DF0404] hover:bg-[#B80303] text-white cursor-pointer disabled:opacity-50"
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
