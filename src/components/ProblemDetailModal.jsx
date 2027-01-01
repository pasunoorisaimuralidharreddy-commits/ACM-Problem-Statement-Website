import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
  X,
  BookOpen,
  Target,
  Cpu,
  CheckCircle2,
  Lock,
  Layers,
} from 'lucide-react'
import StatusBadge from './StatusBadge'

export default function ProblemDetailModal({
  problem,
  isSelectedByMe = false,
  hasAnySelection = false,
  onClose,
  onSelectClick,
}) {
  useEffect(() => {
    if (!problem) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [problem, onClose])

  if (!problem) return null

  const isClosed = problem.status === 'Closed' || problem.availableSlots === 0
  const disableSelect = isClosed || hasAnySelection

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/45 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden bg-white rounded-[24px] sm:rounded-[28px] border border-[#EEEEEE] shadow-2xl animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 bg-white px-6 sm:px-8 py-5 border-b border-[#EEEEEE] flex items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {problem.category && (
                <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-[#F9FBFF] border border-[#E8ECF5] text-[#5932EA]">
                  {problem.category}
                </span>
              )}
              <StatusBadge
                status={isClosed ? 'Closed' : 'Available'}
                label={isClosed ? 'Closed' : 'Available'}
              />
            </div>
            <h2 className="text-lg sm:text-2xl font-semibold text-black leading-snug break-words">
              {problem.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#9197B3] hover:text-black hover:bg-[#F9FBFF] transition-colors cursor-pointer shrink-0"
            aria-label="Close details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-[#F9FBFF] rounded-2xl p-4 border border-[#EEEEEE] text-center">
              <p className="text-[11px] uppercase tracking-wider text-[#9197B3] font-medium">
                Max Capacity
              </p>
              <p className="text-2xl font-semibold text-[#333333] mt-1">{problem.maxCapacity}</p>
            </div>
            <div className="bg-[#F9FBFF] rounded-2xl p-4 border border-[#EEEEEE] text-center">
              <p className="text-[11px] uppercase tracking-wider text-[#9197B3] font-medium">
                Already Selected
              </p>
              <p className="text-2xl font-semibold text-[#333333] mt-1">{problem.selectionCount}</p>
            </div>
            <div className="bg-[#F9FBFF] rounded-2xl p-4 border border-[#EEEEEE] text-center">
              <p className="text-[11px] uppercase tracking-wider text-[#9197B3] font-medium">
                Available Slots
              </p>
              <p
                className={`text-2xl font-semibold mt-1 ${
                  isClosed
                    ? 'text-[#DF0404]'
                    : problem.availableSlots === 1
                    ? 'text-[#9A6700]'
                    : 'text-[#008767]'
                }`}
              >
                {problem.availableSlots}
              </p>
            </div>
          </div>

          {problem.shortDescription &&
            problem.fullDescription &&
            problem.shortDescription !== problem.fullDescription && (
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-black inline-flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#5932EA]" />
                  Short Summary
                </h3>
                <p className="text-sm text-[#4F5665] leading-relaxed whitespace-pre-line break-words">
                  {problem.shortDescription}
                </p>
              </section>
            )}

          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-black inline-flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#5932EA]" />
              Full Problem Description
            </h3>
            <p className="text-sm text-[#4F5665] leading-relaxed whitespace-pre-line break-words">
              {problem.fullDescription || problem.description || problem.shortDescription || 'No description provided.'}
            </p>
          </section>

          {problem.expectedSolution && (
            <section className="space-y-2 bg-[#F9FBFF] border border-[#E8ECF5] rounded-2xl p-4">
              <h3 className="text-sm font-semibold text-[#5932EA] inline-flex items-center gap-2">
                <Target className="w-4 h-4 text-[#5932EA]" />
                Expected Solution
              </h3>
              <p className="text-sm text-[#292D32] leading-relaxed whitespace-pre-line break-words">
                {problem.expectedSolution}
              </p>
            </section>
          )}

          {(problem.technologies || []).length > 0 && (
            <section className="space-y-2.5">
              <h3 className="text-sm font-semibold text-black inline-flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[#5932EA]" />
                Suggested Technologies
              </h3>
              <div className="flex flex-wrap gap-2">
                {(problem.technologies || []).map((tech) => (
                  <span
                    key={tech}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg bg-[#F9FBFF] text-[#292D32] border border-[#E8ECF5]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 bg-white px-6 sm:px-8 py-4 border-t border-[#EEEEEE] flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={onClose} className="btn-secondary text-sm">
            Close
          </button>

          {isSelectedByMe ? (
            <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] text-sm font-medium bg-[#16C098]/20 text-[#008767] border border-[#00B087]">
              <CheckCircle2 className="w-4 h-4" />
              Your Selected Problem
            </span>
          ) : (
            <button
              type="button"
              disabled={disableSelect}
              onClick={() => onSelectClick(problem)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] text-sm font-medium ${
                disableSelect
                  ? 'bg-[#F5F5F5] text-[#B5B7C0] border border-[#EEEEEE] cursor-not-allowed'
                  : 'btn-primary'
              }`}
            >
              {isClosed ? (
                <>
                  <Lock className="w-4 h-4" />
                  Closed (Full)
                </>
              ) : hasAnySelection ? (
                <>
                  <Lock className="w-4 h-4" />
                  Already Selected Another Problem
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Select Problem
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}
