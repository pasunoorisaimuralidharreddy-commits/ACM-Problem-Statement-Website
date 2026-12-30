import React from 'react'
import { CheckCircle2, Lock, ArrowRight } from 'lucide-react'
import StatusBadge from './StatusBadge'

/**
 * Displays ONLY the 7 requested student fields:
 * 1. Problem statement title
 * 2. Problem description
 * 3. Maximum team capacity
 * 4. Currently selected teams
 * 5. Available slots
 * 6. Available or Closed status
 * 7. Select Problem button
 */
export default function ProblemCard({
  problem,
  isSelectedByMe = false,
  hasAnySelection = false,
  onSelectClick,
}) {
  const isClosed = problem.status === 'Closed' || problem.availableSlots === 0
  const fillPercent = Math.min(100, (problem.selectionCount / problem.maxCapacity) * 100)
  const selectDisabled = isClosed || hasAnySelection
  const isLastSlot = !isClosed && problem.availableSlots === 1

  return (
    <article
      className={`card-surface rounded-2xl p-6 flex flex-col h-full relative overflow-hidden ${
        isSelectedByMe
          ? 'border-emerald-500/60 shadow-[0_0_30px_-10px_rgba(16,185,129,0.3)]'
          : isClosed
          ? 'opacity-75 border-[#1b2a47]/70'
          : 'card-hover'
      }`}
    >
      {/* Top luminous accent bar */}
      <div
        className={`absolute inset-x-0 top-0 h-[3px] ${
          isSelectedByMe
            ? 'bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-400'
            : isClosed
            ? 'bg-slate-700'
            : isLastSlot
            ? 'bg-gradient-to-r from-amber-500 to-orange-400'
            : 'bg-gradient-to-r from-[#0085CA] via-[#38bdf8] to-[#0085CA]'
        }`}
      />

      {/* 1. Title + 6. Available / Closed Status */}
      <div className="flex items-start justify-between gap-3 mb-3 pt-1">
        <h3 className="font-display text-lg font-bold text-white leading-snug tracking-tight">
          {problem.title}
        </h3>
        <StatusBadge
          status={isClosed ? 'Closed' : 'Available'}
          label={isClosed ? 'Closed' : 'Available'}
          className="shrink-0"
        />
      </div>

      {/* 2. Description */}
      <p className="text-sm text-slate-400 leading-relaxed mb-6 flex-1">
        {problem.shortDescription}
      </p>

      {/* 3. Maximum Capacity, 4. Currently Selected Teams, 5. Available Slots */}
      <div className="bg-[#050912]/90 rounded-xl p-4 border border-[#1b2a47] mb-5 space-y-3.5">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Max Capacity
            </p>
            <p className="font-mono tabular-nums text-base font-bold text-slate-100 mt-1">
              {problem.maxCapacity}
            </p>
          </div>
          <div className="border-x border-[#1b2a47]">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Selected
            </p>
            <p className="font-mono tabular-nums text-base font-bold text-slate-100 mt-1">
              {problem.selectionCount}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Available
            </p>
            <p
              className={`font-mono tabular-nums text-base font-bold mt-1 ${
                isClosed
                  ? 'text-red-400'
                  : isLastSlot
                  ? 'text-amber-400'
                  : 'text-[#38bdf8]'
              }`}
            >
              {problem.availableSlots}
            </p>
          </div>
        </div>

        <div className="w-full h-2 rounded-full bg-[#101a2e] overflow-hidden p-[1px]">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isClosed
                ? 'bg-red-500/80'
                : isLastSlot
                ? 'bg-gradient-to-r from-amber-500 to-amber-300'
                : 'bg-gradient-to-r from-[#0085CA] to-[#38bdf8]'
            }`}
            style={{ width: `${fillPercent}%` }}
          />
        </div>
      </div>

      {/* 7. Select Problem Button */}
      {isSelectedByMe ? (
        <button
          type="button"
          disabled
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold py-2.5 px-4 bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 cursor-default"
        >
          <CheckCircle2 className="w-4 h-4" />
          Selected
        </button>
      ) : (
        <button
          type="button"
          disabled={selectDisabled}
          onClick={() => onSelectClick(problem)}
          className={`w-full inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold py-2.5 px-4 transition-all ${
            selectDisabled
              ? 'bg-[#080e1a] text-slate-500 border border-[#1b2a47] cursor-not-allowed'
              : 'btn-primary group'
          }`}
        >
          {isClosed ? (
            <>
              <Lock className="w-4 h-4" />
              Closed
            </>
          ) : hasAnySelection ? (
            <>
              <Lock className="w-4 h-4" />
              Selection Locked
            </>
          ) : (
            <>
              Select Problem
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </button>
      )}
    </article>
  )
}
