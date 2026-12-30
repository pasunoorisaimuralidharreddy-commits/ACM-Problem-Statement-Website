import React from 'react'
import { CheckCircle2, Lock } from 'lucide-react'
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

  return (
    <div
      className={`card-surface rounded-2xl p-6 flex flex-col h-full relative overflow-hidden ${
        isSelectedByMe
          ? 'border-emerald-500/60 shadow-lg shadow-emerald-950/30'
          : isClosed
          ? 'opacity-80 border-[#1e2d4a]'
          : 'card-hover'
      }`}
    >
      {/* Top accent bar */}
      <div
        className={`absolute inset-x-0 top-0 h-1 ${
          isSelectedByMe
            ? 'bg-emerald-500'
            : isClosed
            ? 'bg-slate-600'
            : 'bg-[#0085CA]'
        }`}
      />

      {/* 1. Title + 6. Available / Closed Status */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className="text-lg font-bold text-white leading-snug">{problem.title}</h3>
        <StatusBadge
          status={isClosed ? 'Closed' : 'Available'}
          label={isClosed ? 'Closed' : 'Available'}
        />
      </div>

      {/* 2. Description */}
      <p className="text-sm text-slate-400 leading-relaxed mb-5 flex-1">
        {problem.shortDescription}
      </p>

      {/* 3. Maximum Capacity, 4. Currently Selected Teams, 5. Available Slots */}
      <div className="bg-[#080e1a] rounded-xl p-4 border border-[#1e2d4a] mb-5 space-y-3">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Max Capacity</p>
            <p className="text-base font-extrabold text-white mt-0.5">{problem.maxCapacity}</p>
          </div>
          <div className="border-x border-[#1e2d4a]">
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Selected</p>
            <p className="text-base font-extrabold text-white mt-0.5">{problem.selectionCount}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Available</p>
            <p
              className={`text-base font-extrabold mt-0.5 ${
                isClosed
                  ? 'text-red-400'
                  : problem.availableSlots === 1
                  ? 'text-amber-400'
                  : 'text-[#38bdf8]'
              }`}
            >
              {problem.availableSlots}
            </p>
          </div>
        </div>

        <div className="w-full h-2 rounded-full bg-[#131e33] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isClosed
                ? 'bg-red-500'
                : problem.availableSlots === 1
                ? 'bg-amber-400'
                : 'bg-[#0085CA]'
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
              ? 'bg-[#0b1220] text-slate-500 border border-[#1e2d4a] cursor-not-allowed'
              : 'btn-primary'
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
              <CheckCircle2 className="w-4 h-4" />
              Select Problem
            </>
          )}
        </button>
      )}
    </div>
  )
}
