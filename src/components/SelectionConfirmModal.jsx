import React from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, CheckCircle2, X } from 'lucide-react'
import { InlineSpinner } from './LoadingScreen'

export default function SelectionConfirmModal({
  problem,
  isProcessing = false,
  onConfirm,
  onCancel,
}) {
  if (!problem) return null

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px] animate-fade-in"
      onClick={() => !isProcessing && onCancel()}
    >
      <div
        className="w-full max-w-md bg-white rounded-[24px] p-6 sm:p-7 border border-[#EEEEEE] shadow-2xl animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#EFEAFF] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-[#5932EA]" />
            </div>
            <h3 className="text-lg font-semibold text-black">Confirm Selection?</h3>
          </div>
          <button
            type="button"
            disabled={isProcessing}
            onClick={onCancel}
            className="text-[#9197B3] hover:text-black cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 rounded-2xl p-4 bg-[#F9FBFF] border border-[#E8ECF5] space-y-1">
          <p className="text-xs text-[#9197B3]">Selected problem statement:</p>
          <p className="text-sm font-semibold text-black leading-snug">{problem.title}</p>
          <p className="text-xs text-[#7E7E7E] pt-1">
            Available slots:{' '}
            <span className="text-[#008767] font-semibold">{problem.availableSlots}</span> of{' '}
            {problem.maxCapacity}
          </p>
        </div>

        <p className="mt-4 text-sm text-[#666C7E] leading-relaxed">
          Are you sure you really want to select this problem statement?{' '}
          <strong className="text-[#5932EA] font-semibold">
            You cannot select another problem statement after confirming.
          </strong>
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={isProcessing}
            onClick={onCancel}
            className="btn-secondary text-sm py-2.5 px-4"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isProcessing}
            onClick={onConfirm}
            className="btn-primary text-sm py-2.5 px-5 min-w-[165px]"
          >
            {isProcessing ? (
              <>
                <InlineSpinner size="sm" />
                Confirming...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Confirm Selection
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
