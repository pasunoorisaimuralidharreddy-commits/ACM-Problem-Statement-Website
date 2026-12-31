import React from 'react'
import { AlertTriangle, X } from 'lucide-react'

export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel,
}) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px] animate-fade-in">
      <div className="w-full max-w-md bg-white rounded-[24px] p-6 shadow-2xl border border-[#EEEEEE] animate-scale-in">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center border shrink-0 ${
                variant === 'danger'
                  ? 'bg-[#FFC5C5]/60 border-[#DF0404]/30 text-[#DF0404]'
                  : 'bg-[#FFF3CD] border-[#E0A800]/40 text-[#9A6700]'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-black">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-[#9197B3] hover:text-black transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-4 text-sm text-[#666C7E] leading-relaxed">{message}</p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button type="button" onClick={onCancel} className="btn-secondary text-sm py-2.5 px-4">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`text-sm py-2.5 px-5 rounded-[10px] font-medium transition-all cursor-pointer ${
              variant === 'danger'
                ? 'bg-[#DF0404] hover:bg-[#B80303] text-white'
                : 'bg-[#5932EA] hover:bg-[#4925D4] text-white'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
