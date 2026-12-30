import React from 'react'
import { Navigate } from 'react-router-dom'
import {
  CheckCircle2,
  Calendar,
  Lock,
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
        <span className="text-xs font-bold uppercase tracking-wider text-[#38bdf8]">
          ACM KARE HackPortal
        </span>
        <h1 className="text-3xl font-extrabold text-white mt-1">My Selection</h1>
      </div>

      {/* Exact required locked confirmation notice */}
      <div className="rounded-2xl p-4 bg-emerald-950/30 border border-emerald-500/40 flex items-start gap-3">
        <Lock className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <p className="text-sm text-emerald-100 font-medium leading-relaxed">
          Your problem statement has been successfully selected. Your selection is locked. Contact the administrator if you need to change it.
        </p>
      </div>

      <div className="card-surface rounded-2xl overflow-hidden border border-[#0085CA]/45 shadow-xl">
        <div className="h-1.5 bg-[#0085CA]" />

        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <StatusBadge status="Confirmed" label="Confirmed & Locked" />
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                {mySelectedProblem.title}
              </h2>
              <p className="text-xs text-slate-400 inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#38bdf8]" />
                Selected on {formatTimestampIST(mySelection.selectedAt ?? mySelection.createdAt)}
              </p>
            </div>
            <CheckCircle2 className="w-10 h-10 text-emerald-400 shrink-0 hidden sm:block" />
          </div>

          <section className="space-y-2">
            <h3 className="text-sm font-bold text-white">Problem Description</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              {mySelectedProblem.description || mySelectedProblem.shortDescription}
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
