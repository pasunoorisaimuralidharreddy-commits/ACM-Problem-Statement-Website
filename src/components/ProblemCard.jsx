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
      className={`bg-white rounded-[22px] p-6 flex flex-col h-full border transition-all ${
        isSelectedByMe
          ? 'border-[#00B087] shadow-saas-sm'
          : isClosed
          ? 'border-[#EEEEEE] opacity-80'
          : 'border-[#EEEEEE] card-hover hover:border-[#5932EA]/35'
      }`}
    >
      {/* 1. Title + 6. Available / Closed Status */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className="text-base font-semibold text-black leading-snug">{problem.title}</h3>
        <StatusBadge
          status={isClosed ? 'Closed' : 'Available'}
          label={isClosed ? 'Closed' : 'Available'}
          className="shrink-0"
        />
      </div>

      {/* 2. Description */}
      <p className="text-xs sm:text-sm text-[#7E7E7E] leading-relaxed mb-5 flex-1">
        {problem.shortDescription}
      </p>

      {/* 3. Maximum Capacity, 4. Currently Selected Teams, 5. Available Slots */}
      <div className="bg-[#F9FBFF] rounded-[14px] p-4 border border-[#EFF2F9] mb-5 space-y-3">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-[#B5B7C0]">
              Max Capacity
            </p>
            <p className="text-base font-semibold text-[#333333] mt-0.5">{problem.maxCapacity}</p>
          </div>
          <div className="border-x border-[#EAEFF8]">
            <p className="text-[10px] font-medium uppercase tracking-wider text-[#B5B7C0]">
              Selected
            </p>
            <p className="text-base font-semibold text-[#333333] mt-0.5">{problem.selectionCount}</p>
          </div>
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-[#B5B7C0]">
              Available
            </p>
            <p
              className={`text-base font-semibold mt-0.5 ${
                isClosed
                  ? 'text-[#DF0404]'
                  : problem.availableSlots === 1
                  ? 'text-[#9A6700]'
                  : 'text-[#00AC4F]'
              }`}
            >
              {problem.availableSlots}
            </p>
          </div>
        </div>

        <div className="w-full h-2 rounded-full bg-[#ECEFF7] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isClosed
                ? 'bg-[#DF0404]'
                : problem.availableSlots === 1
                ? 'bg-[#E0A800]'
                : 'bg-[#5932EA]'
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
          className="w-full inline-flex items-center justify-center gap-2 rounded-[10px] text-sm font-medium py-2.5 px-4 bg-[#16C098]/25 text-[#008767] border border-[#00B087] cursor-default"
        >
          <CheckCircle2 className="w-4 h-4" />
          Selected
        </button>
      ) : (
        <button
          type="button"
          disabled={selectDisabled}
          onClick={() => onSelectClick(problem)}
          className={`w-full inline-flex items-center justify-center gap-2 rounded-[10px] text-sm font-medium py-2.5 px-4 transition-all ${
            selectDisabled
              ? 'bg-[#F5F5F5] text-[#B5B7C0] border border-[#EEEEEE] cursor-not-allowed'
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
