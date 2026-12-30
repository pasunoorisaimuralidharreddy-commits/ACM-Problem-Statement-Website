import React, { useState, useMemo } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { AlertTriangle, FileCode2, Search, Sparkles } from 'lucide-react'
import { useDemo } from '../context/DemoContext'
import ProblemCard from '../components/ProblemCard'
import SelectionConfirmModal from '../components/SelectionConfirmModal'

export default function ProblemsPage() {
  const {
    currentUser,
    problemStatements,
    mySelection,
    selectProblemStatement,
    isProcessing,
  } = useDemo()
  const navigate = useNavigate()

  const [confirmProblemId, setConfirmProblemId] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const publishedProblems = useMemo(
    () => problemStatements.filter((p) => p.isPublished === true),
    [problemStatements]
  )

  const openCount = useMemo(
    () => publishedProblems.filter((p) => p.status !== 'Closed' && p.availableSlots > 0).length,
    [publishedProblems]
  )

  const filteredProblems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return publishedProblems.filter((p) => {
      const isClosed = p.status === 'Closed' || p.availableSlots === 0
      const matchesStatus =
        statusFilter === 'All' ||
        (statusFilter === 'Available' && !isClosed) ||
        (statusFilter === 'Closed' && isClosed)
      const matchesSearch =
        !q ||
        (p.title || '').toLowerCase().includes(q) ||
        (p.shortDescription || '').toLowerCase().includes(q)
      return matchesStatus && matchesSearch
    })
  }, [publishedProblems, searchQuery, statusFilter])

  // Strict permanent rule: once selected, students must NEVER see other problem statements.
  if (mySelection) {
    return <Navigate to="/my-selection" replace />
  }

  const confirmProblem = publishedProblems.find((p) => p.id === confirmProblemId) || null

  const handleRequestSelect = (problem) => {
    if (mySelection || problem.status === 'Closed' || problem.availableSlots === 0) return
    setConfirmProblemId(problem.id)
  }

  const handleConfirmSelection = async () => {
    if (!confirmProblem) return
    const res = await selectProblemStatement(confirmProblem.id)
    if (res?.success) {
      setConfirmProblemId(null)
      navigate('/my-selection', { replace: true })
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fade-in space-y-7">
      {/* Header + Live Availability Pill */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#38bdf8]">
            <Sparkles className="w-3.5 h-3.5" />
            ACM KARE HackPortal
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
            Problem Statements
          </h1>
          <p className="text-sm text-slate-400 mt-1.5 max-w-2xl">
            Choose one problem statement below. Once confirmed, your selection is permanently locked and cannot be changed without administrator approval.
          </p>
        </div>

        {publishedProblems.length > 0 && (
          <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#09101d] border border-[#1b2a47] shrink-0">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-mono font-bold text-white">{openCount}</span>
              <span className="text-slate-400">Open</span>
            </div>
            <div className="w-px h-4 bg-[#1b2a47]" />
            <div className="text-xs text-slate-400">
              <span className="font-mono font-bold text-slate-200">{publishedProblems.length}</span> Total
            </div>
          </div>
        )}
      </div>

      {/* Notice shown when a student's previously selected problem was deleted by admin */}
      {currentUser?.selectionRemovedNotice && (
        <div className="rounded-2xl p-4 bg-amber-950/30 border border-amber-500/40 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <p className="text-sm text-amber-100 font-medium leading-relaxed">
            Your previously selected problem statement has been deleted by the administrator. You can now select another available problem statement.
          </p>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      {publishedProblems.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search problem statements by title or description..."
              className="input-field pl-10"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {['All', 'Available', 'Closed'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#0085CA]/20 border-[#38bdf8]/60 text-white shadow-sm'
                    : 'bg-[#09101d] border-[#1b2a47] text-slate-400 hover:text-white hover:border-[#2a3f66]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Published & Enabled Problem Cards */}
      {publishedProblems.length === 0 ? (
        <div className="card-surface rounded-2xl p-12 text-center space-y-3">
          <FileCode2 className="w-10 h-10 text-slate-600 mx-auto" />
          <h2 className="font-display text-lg font-bold text-white">No Problem Statements Available</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            No problem statements are currently enabled by the administrator. Please check back shortly — new problem statements will appear here automatically.
          </p>
        </div>
      ) : filteredProblems.length === 0 ? (
        <div className="card-surface rounded-2xl p-10 text-center space-y-3">
          <Search className="w-9 h-9 text-slate-600 mx-auto" />
          <h2 className="font-display text-lg font-bold text-white">No Matching Problem Statements</h2>
          <p className="text-sm text-slate-400">
            Try clearing your search query or switching the status filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProblems.map((problem) => (
            <ProblemCard
              key={problem.id}
              problem={problem}
              isSelectedByMe={false}
              hasAnySelection={false}
              onSelectClick={handleRequestSelect}
            />
          ))}
        </div>
      )}

      {/* Confirmation Popup */}
      <SelectionConfirmModal
        problem={confirmProblem}
        isProcessing={isProcessing}
        onCancel={() => setConfirmProblemId(null)}
        onConfirm={handleConfirmSelection}
      />
    </div>
  )
}
