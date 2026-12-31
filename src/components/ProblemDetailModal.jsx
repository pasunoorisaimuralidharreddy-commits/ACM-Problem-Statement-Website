import React from 'react'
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
  if (!problem) return null

  const isClosed = problem.status === 'Closed' || problem.availableSlots === 0
  const disableSelect = isClosed || hasAnySelection

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white rounded-[28px] border border-[#EEEEEE] shadow-2xl animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md px-6 sm:px-8 py-5 border-b border-[#EEEEEE] flex items-start justify-between gap-4">
          <div className="space-y-2">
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
            <h2 className="text-xl sm:text-2xl font-semibold text-black leading-tight">
              {problem.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#9197B3] hover:text-black hover:bg-[#F9FBFF] transition-colors cursor-pointer"
            aria-label="Close details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 space-y-6">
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

          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-black inline-flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#5932EA]" />
              Short Summary
            </h3>
            <p className="text-sm text-[#4F5665] leading-relaxed">{problem.shortDescription}</p>
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-black inline-flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#5932EA]" />
              Full Problem Description
            </h3>
            <p className="text-sm text-[#4F5665] leading-relaxed">{problem.fullDescription}</p>
          </section>

          {problem.expectedSolution && (
            <section className="space-y-2 bg-[#F9FBFF] border border-[#E8ECF5] rounded-2xl p-4">
              <h3 className="text-sm font-semibold text-[#5932EA] inline-flex items-center gap-2">
                <Target className="w-4 h-4 text-[#5932EA]" />
                Expected Solution
              </h3>
              <p className="text-sm text-[#292D32] leading-relaxed">{problem.expectedSolution}</p>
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
        <div className="sticky bottom-0 bg-white/95 backdrop-blur-md px-6 sm:px-8 py-4 border-t border-[#EEEEEE] flex flex-wrap items-center justify-between gap-3">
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
    </div>
  )
}
