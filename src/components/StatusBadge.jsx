import React from 'react'

const BADGE_MAP = {
  Available: {
    classes: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400',
  },
  'Closing Soon': {
    classes: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    dot: 'bg-amber-400 animate-pulse',
  },
  Closed: {
    classes: 'bg-red-500/15 text-red-300 border-red-500/35',
    dot: 'bg-red-400',
  },
  Enabled: {
    classes: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    dot: 'bg-emerald-400',
  },
  Disabled: {
    classes: 'bg-red-500/12 text-red-300 border-red-500/35',
    dot: 'bg-red-400',
  },
  Unpublished: {
    classes: 'bg-zinc-700/40 text-zinc-300 border-zinc-600/50',
    dot: 'bg-zinc-400',
  },
  Confirmed: {
    classes: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400',
  },
  Selected: {
    classes: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400',
  },
  'Not Selected': {
    classes: 'bg-zinc-700/40 text-zinc-300 border-zinc-600/50',
    dot: 'bg-zinc-400',
  },
  'Pending Selection': {
    classes: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    dot: 'bg-amber-400',
  },
  'Forming Team': {
    classes: 'bg-sky-500/12 text-sky-300 border-sky-500/30',
    dot: 'bg-sky-400',
  },
  urgent: {
    classes: 'bg-red-600/20 text-red-300 border-red-500/40',
    dot: 'bg-red-400 animate-pulse',
  },
  high: {
    classes: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    dot: 'bg-amber-400',
  },
  normal: {
    classes: 'bg-zinc-700/40 text-zinc-300 border-zinc-600/50',
    dot: 'bg-zinc-400',
  },
}

export default function StatusBadge({ status, label, className = '' }) {
  const cfg = BADGE_MAP[status] || BADGE_MAP.normal
  const text = label || (status === 'urgent' ? 'Urgent' : status === 'high' ? 'Important' : status === 'normal' ? 'Update' : status)

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap ${cfg.classes} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {text}
    </span>
  )
}
