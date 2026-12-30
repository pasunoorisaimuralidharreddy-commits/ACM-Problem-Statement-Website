import React from 'react'
import { ShieldCheck } from 'lucide-react'

export function InlineSpinner({ size = 'sm', className = '' }) {
  const dims = size === 'lg' ? 'w-7 h-7 border-[3px]' : size === 'md' ? 'w-5 h-5 border-2' : 'w-4 h-4 border-2'
  return (
    <span
      className={`inline-block ${dims} rounded-full border-white/25 border-t-[#38bdf8] animate-spin ${className}`}
      aria-hidden="true"
    />
  )
}

export default function LoadingScreen({ label = 'Loading ACM KARE HackPortal...' }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-5 animate-fade-in">
      <div className="relative">
        <div className="w-16 h-16 rounded-2xl bg-[#0085CA]/15 border border-[#38bdf8]/40 flex items-center justify-center shadow-[0_0_30px_-6px_rgba(0,133,202,0.5)]">
          <ShieldCheck className="w-7 h-7 text-[#38bdf8]" />
        </div>
        <span className="absolute -inset-2 rounded-3xl border-2 border-transparent border-t-[#38bdf8] animate-spin" />
      </div>
      <div className="text-center space-y-1">
        <p className="text-sm font-semibold text-white tracking-wide">{label}</p>
        <p className="text-xs font-mono text-slate-400">ACM KARE Student Chapter</p>
      </div>
    </div>
  )
}
