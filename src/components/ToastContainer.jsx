import React from 'react'
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react'
import { useDemo } from '../context/DemoContext'

const STYLES = {
  success: {
    border: 'border-[#00B087]/40',
    iconBg: 'bg-[#16C098]/15',
    icon: CheckCircle2,
    iconColor: 'text-[#008767]',
  },
  error: {
    border: 'border-[#DF0404]/35',
    iconBg: 'bg-[#FFC5C5]/60',
    icon: AlertCircle,
    iconColor: 'text-[#DF0404]',
  },
  warning: {
    border: 'border-[#E0A800]/40',
    iconBg: 'bg-[#FFF3CD]',
    icon: AlertTriangle,
    iconColor: 'text-[#9A6700]',
  },
  info: {
    border: 'border-[#5932EA]/25',
    iconBg: 'bg-[#EFEAFF]',
    icon: Info,
    iconColor: 'text-[#5932EA]',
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
            className={`pointer-events-auto animate-slide-in-right bg-white ${cfg.border} border rounded-2xl p-4 shadow-saas flex items-start gap-3`}
          >
            <div className={`w-8 h-8 rounded-xl ${cfg.iconBg} flex items-center justify-center shrink-0`}>
              <Icon className={`w-4 h-4 ${cfg.iconColor}`} />
            </div>
            <div className="flex-1 min-w-0">
              {toast.title && (
                <p className="text-sm font-semibold text-black leading-tight mb-0.5">{toast.title}</p>
              )}
              <p className="text-xs text-[#7E7E7E] leading-relaxed">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="text-[#B5B7C0] hover:text-black transition-colors cursor-pointer"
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
