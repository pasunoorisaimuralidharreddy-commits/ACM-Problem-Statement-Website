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
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto card-surface rounded-2xl border border-zinc-800 shadow-2xl animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-[#121216]/95 backdrop-blur-md px-6 py-5 border-b border-zinc-800 flex items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium px-2.5 py-1 rounded-lg bg-zinc-800 text-zinc-200">
                {problem.category}
              </span>
              <StatusBadge
                status={isClosed ? 'Closed' : 'Available'}
                label={isClosed ? 'CLOSED' : 'Available'}
              />
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white leading-tight">
              {problem.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="Close details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Capacity Grid */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-[#0d0d11] rounded-xl p-4 border border-zinc-800 text-center">
              <p className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold">
                Max Capacity
              </p>
              <p className="text-2xl font-extrabold text-white mt-1">{problem.maxCapacity}</p>
            </div>
            <div className="bg-[#0d0d11] rounded-xl p-4 border border-zinc-800 text-center">
              <p className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold">
                Already Selected
              </p>
              <p className="text-2xl font-extrabold text-white mt-1">{problem.selectionCount}</p>
            </div>
            <div className="bg-[#0d0d11] rounded-xl p-4 border border-zinc-800 text-center">
              <p className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold">
                Available Slots
              </p>
              <p
                className={`text-2xl font-extrabold mt-1 ${
                  isClosed ? 'text-red-400' : problem.availableSlots === 1 ? 'text-amber-400' : 'text-emerald-400'
                }`}
              >
                {problem.availableSlots}
              </p>
            </div>
          </div>

          <section className="space-y-2">
            <h3 className="text-sm font-bold text-white inline-flex items-center gap-2">
              <Layers className="w-4 h-4 text-red-500" />
              Short Summary
            </h3>
            <p className="text-sm text-zinc-300 leading-relaxed">{problem.shortDescription}</p>
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-bold text-white inline-flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-red-500" />
              Full Problem Description
            </h3>
            <p className="text-sm text-zinc-300 leading-relaxed">{problem.fullDescription}</p>
          </section>

          <section className="space-y-2 bg-red-950/15 border border-red-900/35 rounded-xl p-4">
            <h3 className="text-sm font-bold text-red-300 inline-flex items-center gap-2">
              <Target className="w-4 h-4 text-red-400" />
              Expected Solution
            </h3>
            <p className="text-sm text-zinc-200 leading-relaxed">{problem.expectedSolution}</p>
          </section>

          <section className="space-y-2.5">
            <h3 className="text-sm font-bold text-white inline-flex items-center gap-2">
              <Cpu className="w-4 h-4 text-red-500" />
              Suggested Technologies
            </h3>
            <div className="flex flex-wrap gap-2">
              {(problem.technologies || []).map((tech) => (
                <span
                  key={tech}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg bg-zinc-900 text-zinc-200 border border-zinc-700/80"
                >
                  {tech}
                </span>
              ))}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-[#121216]/95 backdrop-blur-md px-6 py-4 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={onClose} className="btn-secondary text-sm">
            Close
          </button>

          {isSelectedByMe ? (
            <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/40">
              <CheckCircle2 className="w-4 h-4" />
              Your Selected Problem
            </span>
          ) : (
            <button
              type="button"
              disabled={disableSelect}
              onClick={() => onSelectClick(problem)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold ${
                disableSelect
                  ? 'bg-zinc-900 text-zinc-500 border border-zinc-800 cursor-not-allowed'
                  : 'btn-primary'
              }`}
            >
              {isClosed ? (
                <>
                  <Lock className="w-4 h-4" />
                  CLOSED (Full)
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
