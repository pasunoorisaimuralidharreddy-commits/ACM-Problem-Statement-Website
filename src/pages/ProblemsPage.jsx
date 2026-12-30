import React, { useState, useMemo } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { AlertTriangle, FileCode2 } from 'lucide-react'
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

  const publishedProblems = useMemo(
    () => problemStatements.filter((p) => p.isPublished === true),
    [problemStatements]
  )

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fade-in space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#38bdf8]">
          ACM KARE HackPortal
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white mt-1">Problem Statements</h1>
        <p className="text-sm text-slate-400 mt-1.5 max-w-2xl">
          Choose one problem statement below. Once confirmed, your selection is permanently locked and cannot be changed without administrator approval.
        </p>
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

      {/* Published & Enabled Problem Cards */}
      {publishedProblems.length === 0 ? (
        <div className="card-surface rounded-2xl p-12 text-center border border-[#1e2d4a] space-y-3">
          <FileCode2 className="w-10 h-10 text-slate-600 mx-auto" />
          <h2 className="text-lg font-bold text-white">No Problem Statements Available</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            No problem statements are currently enabled by the administrator. Please check back shortly — new problem statements will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {publishedProblems.map((problem) => (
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
