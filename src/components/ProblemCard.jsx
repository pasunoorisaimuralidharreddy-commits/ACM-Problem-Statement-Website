import React from 'react'
import { CheckCircle2, Lock, Eye } from 'lucide-react'
import StatusBadge from './StatusBadge'

/**
 * Compact student problem card with:
 * 1. Problem statement title (clamped to 2 lines)
 * 2. Short preview of description (clamped to 3 lines)
 * 3. Maximum team capacity, Selected teams, Available slots
 * 4. Available or Closed status
 * 5. Details button (opens full problem statement modal) + Select Problem button
 */
export default function ProblemCard({
  problem,
  isSelectedByMe = false,
  hasAnySelection = false,
  onDetailsClick,
  onSelectClick,
}) {
  const isClosed = problem.status === 'Closed' || problem.availableSlots === 0
  const fillPercent = Math.min(100, (problem.selectionCount / problem.maxCapacity) * 100)
  const selectDisabled = isClosed || hasAnySelection
  const previewText = problem.shortDescription || problem.description || ''

  return (
    <div
      className={`bg-white rounded-[20px] p-5 flex flex-col h-full border transition-all ${
        isSelectedByMe
          ? 'border-[#00B087] shadow-saas-sm'
          : isClosed
          ? 'border-[#EEEEEE] opacity-80'
          : 'border-[#EEEEEE] card-hover hover:border-[#5932EA]/35'
      }`}
    >
      {/* Title + Available / Closed Status */}
      <div className="flex items-start justify-between gap-2.5 mb-2.5">
        <h3
          className="text-[15px] font-semibold text-black leading-snug line-clamp-2"
          title={problem.title}
        >
          {problem.title}
        </h3>
        <StatusBadge
          status={isClosed ? 'Closed' : 'Available'}
          label={isClosed ? 'Closed' : 'Available'}
          className="shrink-0"
        />
      </div>

      {/* Compact Clamped Description Preview */}
      <p className="text-xs text-[#7E7E7E] leading-relaxed mb-4 line-clamp-3 flex-1">
        {previewText}
      </p>

      {/* Maximum Capacity, Currently Selected Teams, Available Slots */}
      <div className="bg-[#F9FBFF] rounded-[12px] p-3 border border-[#EFF2F9] mb-4 space-y-2.5">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-[#B5B7C0]">
              Max Capacity
            </p>
            <p className="text-sm font-semibold text-[#333333] mt-0.5">{problem.maxCapacity}</p>
          </div>
          <div className="border-x border-[#EAEFF8]">
            <p className="text-[10px] font-medium uppercase tracking-wider text-[#B5B7C0]">
              Selected
            </p>
            <p className="text-sm font-semibold text-[#333333] mt-0.5">{problem.selectionCount}</p>
          </div>
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-[#B5B7C0]">
              Available
            </p>
            <p
              className={`text-sm font-semibold mt-0.5 ${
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

        <div className="w-full h-1.5 rounded-full bg-[#ECEFF7] overflow-hidden">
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

      {/* Action Buttons: Details + Select Problem */}
      <div className="flex items-center gap-2">
        {onDetailsClick && (
          <button
            type="button"
            onClick={() => onDetailsClick(problem)}
            className="inline-flex items-center justify-center gap-1.5 rounded-[10px] text-xs font-medium py-2.5 px-3 bg-[#F9FBFF] text-[#5932EA] border border-[#E4E0FF] hover:bg-[#EFEAFF] hover:border-[#5932EA]/40 transition-all cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            Details
          </button>
        )}

        {isSelectedByMe ? (
          <button
            type="button"
            disabled
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-[10px] text-xs font-medium py-2.5 px-3 bg-[#16C098]/25 text-[#008767] border border-[#00B087] cursor-default whitespace-nowrap"
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            Selected
          </button>
        ) : (
          <button
            type="button"
            disabled={selectDisabled}
            onClick={() => onSelectClick(problem)}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-[10px] text-xs font-medium py-2.5 px-3 transition-all whitespace-nowrap ${
              selectDisabled
                ? 'bg-[#F5F5F5] text-[#B5B7C0] border border-[#EEEEEE] cursor-not-allowed'
                : 'btn-primary'
            }`}
          >
            {isClosed ? (
              <>
                <Lock className="w-3.5 h-3.5 shrink-0" />
                Closed
              </>
            ) : hasAnySelection ? (
              <>
                <Lock className="w-3.5 h-3.5 shrink-0" />
                Locked
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                Select Problem
              </>
            )}
          </button>
        )}
      </div>
    </div>
  )
}
