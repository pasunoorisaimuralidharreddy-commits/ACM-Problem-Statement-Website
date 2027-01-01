import React, { useState, useMemo } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { AlertTriangle, FileCode2 } from 'lucide-react'
import { useDemo } from '../context/DemoContext'
import ProblemCard from '../components/ProblemCard'
import ProblemDetailModal from '../components/ProblemDetailModal'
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

  const [detailProblemId, setDetailProblemId] = useState(null)
  const [confirmProblemId, setConfirmProblemId] = useState(null)

  const publishedProblems = useMemo(
    () => problemStatements.filter((p) => p.isPublished === true),
    [problemStatements]
  )

  // Strict permanent rule: once selected, students must NEVER see other problem statements.
  if (mySelection) {
    return <Navigate to="/my-selection" replace />
  }

  const detailProblem = publishedProblems.find((p) => p.id === detailProblemId) || null
  const confirmProblem = publishedProblems.find((p) => p.id === confirmProblemId) || null

  const handleRequestSelect = (problem) => {
    if (mySelection || problem.status === 'Closed' || problem.availableSlots === 0) return
    setDetailProblemId(null)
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
    <div className="space-y-7 animate-fade-in">
      {/* Notice shown when a student's previously selected problem was deleted by admin */}
      {currentUser?.selectionRemovedNotice && (
        <div className="rounded-[20px] p-4 bg-[#FFF8E6] border border-[#F2D28B] flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#D99000] shrink-0 mt-0.5" />
          <p className="text-sm text-[#855800] font-medium leading-relaxed">
            Your previously selected problem statement has been deleted by the administrator. You can now select another available problem statement.
          </p>
        </div>
      )}

      {/* Main White Card */}
      <div className="bg-white rounded-[30px] shadow-saas p-6 sm:p-8 space-y-6">
        <div>
          <h2 className="text-xl sm:text-[22px] font-semibold text-black">
            All Problem Statements
          </h2>
          <p className="text-sm text-[#16C098] mt-0.5">
            Choose one challenge — locks immediately upon confirmation
          </p>
        </div>

        {/* Published & Enabled Problem Cards */}
        {publishedProblems.length === 0 ? (
          <div className="rounded-[22px] p-12 text-center bg-[#FAFBFF] border border-[#EEEEEE] space-y-3">
            <FileCode2 className="w-10 h-10 text-[#B5B7C0] mx-auto" />
            <h3 className="text-lg font-semibold text-black">No Problem Statements Available</h3>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {publishedProblems.map((problem) => (
              <ProblemCard
                key={problem.id}
                problem={problem}
                isSelectedByMe={false}
                hasAnySelection={false}
                onDetailsClick={(p) => setDetailProblemId(p.id)}
                onSelectClick={handleRequestSelect}
              />
            ))}
          </div>
        )}
      </div>

      {/* Full Problem Statement Details Popup */}
      <ProblemDetailModal
        problem={detailProblem}
        isSelectedByMe={false}
        hasAnySelection={false}
        onClose={() => setDetailProblemId(null)}
        onSelectClick={handleRequestSelect}
      />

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
