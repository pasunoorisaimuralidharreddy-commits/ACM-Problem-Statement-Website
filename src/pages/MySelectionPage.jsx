import React from 'react'
import { Navigate } from 'react-router-dom'
import {
  CheckCircle2,
  Calendar,
  Lock,
  Sparkles,
} from 'lucide-react'
import { useDemo } from '../context/DemoContext'
import StatusBadge from '../components/StatusBadge'
import { formatTimestampIST } from '../utils/formatTimestamp'

export default function MySelectionPage() {
  const { mySelection, mySelectedProblem } = useDemo()

  // As soon as selection is reset or removed, return student to Problem Statements immediately
  if (!mySelection || !mySelectedProblem) {
    return <Navigate to="/problems" replace />
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fade-in space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#38bdf8]">
          <Sparkles className="w-3.5 h-3.5" />
          ACM KARE HackPortal
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
          My Selection
        </h1>
      </div>

      {/* Exact required locked confirmation notice */}
      <div className="rounded-2xl p-4 bg-emerald-950/30 border border-emerald-500/40 flex items-start gap-3 shadow-[0_0_24px_-8px_rgba(16,185,129,0.25)]">
        <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center shrink-0 mt-0.5">
          <Lock className="w-4 h-4 text-emerald-400" />
        </div>
        <p className="text-sm text-emerald-100 font-medium leading-relaxed pt-1">
          Your problem statement has been successfully selected. Your selection is locked. Contact the administrator if you need to change it.
        </p>
      </div>

      <div className="card-surface rounded-2xl overflow-hidden border border-[#38bdf8]/40 shadow-2xl">
        <div className="h-1.5 bg-gradient-to-r from-[#0085CA] via-[#38bdf8] to-emerald-400" />

        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#1b2a47]">
            <div className="space-y-2.5">
              <StatusBadge status="Confirmed" label="Confirmed & Locked" />
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
                {mySelectedProblem.title}
              </h2>
              <p className="text-xs font-mono text-slate-400 inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#38bdf8]" />
                Selected on {formatTimestampIST(mySelection.selectedAt ?? mySelection.createdAt)}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center shrink-0 hidden sm:flex">
              <CheckCircle2 className="w-6 h-6 text-emerald-400" />
            </div>
          </div>

          <section className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#38bdf8]">
              Problem Description
            </h3>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed whitespace-pre-wrap">
              {mySelectedProblem.description || mySelectedProblem.shortDescription}
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
