import React from 'react'
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react'
import { useDemo } from '../context/DemoContext'

const STYLES = {
  success: {
    border: 'border-emerald-500/40',
    bg: 'bg-[#071512]/95',
    icon: CheckCircle2,
    iconColor: 'text-emerald-400',
  },
  error: {
    border: 'border-red-500/45',
    bg: 'bg-[#190a0e]/95',
    icon: AlertCircle,
    iconColor: 'text-red-400',
  },
  warning: {
    border: 'border-amber-500/40',
    bg: 'bg-[#181207]/95',
    icon: AlertTriangle,
    iconColor: 'text-amber-400',
  },
  info: {
    border: 'border-[#1b2a47]',
    bg: 'bg-[#09101d]/95',
    icon: Info,
    iconColor: 'text-[#38bdf8]',
  },
}

export default function ToastContainer() {
  const { toasts, removeToast } = useDemo()

  if (!toasts.length) return null

  return (
    <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-3 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none">
      {toasts.map((toast) => {
        const cfg = STYLES[toast.type] || STYLES.info
        const Icon = cfg.icon

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto animate-slide-in-right ${cfg.bg} ${cfg.border} border rounded-2xl p-4 shadow-2xl backdrop-blur-xl flex items-start gap-3`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${cfg.iconColor}`} />
            <div className="flex-1 min-w-0">
              {toast.title && (
                <p className="text-sm font-semibold text-white leading-tight mb-0.5">{toast.title}</p>
              )}
              <p className="text-xs text-slate-300 leading-relaxed">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="text-slate-500 hover:text-white transition-colors cursor-pointer"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
