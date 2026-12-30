import React from 'react'
import { AlertTriangle, CheckCircle2, X } from 'lucide-react'
import { InlineSpinner } from './LoadingScreen'

export default function SelectionConfirmModal({
  problem,
  isProcessing = false,
  onConfirm,
  onCancel,
}) {
  if (!problem) return null

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-[#02040a]/85 backdrop-blur-md animate-fade-in"
      onClick={() => !isProcessing && onCancel()}
    >
      <div
        className="w-full max-w-md card-surface rounded-2xl p-6 border border-[#38bdf8]/40 shadow-2xl animate-scale-in relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0085CA] via-[#38bdf8] to-[#0085CA]" />

        <div className="flex items-start justify-between gap-3 pt-1">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#0085CA]/15 border border-[#38bdf8]/35 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-[#38bdf8]" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#38bdf8]">
                Final Confirmation
              </p>
              <h3 className="font-display text-lg font-bold text-white">Confirm Selection?</h3>
            </div>
          </div>
          <button
            type="button"
            disabled={isProcessing}
            onClick={onCancel}
            className="text-slate-400 hover:text-white cursor-pointer disabled:opacity-50 p-1 rounded-lg hover:bg-white/5"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 rounded-xl p-4 bg-[#050912] border border-[#1b2a47] space-y-1.5">
          <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500">
            Selected problem statement
          </p>
          <p className="text-sm font-bold text-white leading-snug">{problem.title}</p>
          <p className="text-xs text-slate-400 pt-1 font-mono">
            Available slots:{' '}
            <span className="text-[#38bdf8] font-semibold">{problem.availableSlots}</span> / {problem.maxCapacity}
          </p>
        </div>

        <p className="mt-4 text-sm text-slate-300 leading-relaxed">
          Are you sure you really want to select this problem statement?{' '}
          <strong className="text-[#38bdf8]">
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
    </div>
  )
}
