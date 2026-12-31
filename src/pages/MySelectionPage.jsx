import React from 'react'
import { Navigate } from 'react-router-dom'
import { CheckCircle2, Calendar, Lock, ShieldCheck, Layers } from 'lucide-react'
import { useDemo } from '../context/DemoContext'
import StatusBadge from '../components/StatusBadge'
import KpiSummaryBar from '../components/KpiSummaryBar'
import { formatTimestampIST } from '../utils/formatTimestamp'

export default function MySelectionPage() {
  const { mySelection, mySelectedProblem } = useDemo()

  // As soon as selection is reset or removed, return student to Problem Statements immediately
  if (!mySelection || !mySelectedProblem) {
    return <Navigate to="/problems" replace />
  }

  const selectedDateText = formatTimestampIST(mySelection.selectedAt ?? mySelection.createdAt)

  return (
    <div className="space-y-7 animate-fade-in">
      <KpiSummaryBar
        items={[
          {
            label: 'Selection Status',
            value: 'Locked',
            icon: ShieldCheck,
          },
          {
            label: 'Track Capacity',
            value: `${mySelectedProblem.selectionCount} / ${mySelectedProblem.maxCapacity}`,
            icon: Layers,
          },
          {
            label: 'Challenge Status',
            value: 'Active',
            icon: CheckCircle2,
          },
        ]}
      />

      {/* Exact required locked confirmation notice */}
      <div className="rounded-[20px] p-4 sm:p-5 bg-[#E6FAF5] border border-[#00B087]/40 flex items-start gap-3">
        <Lock className="w-5 h-5 text-[#008767] shrink-0 mt-0.5" />
        <p className="text-sm text-[#00664E] font-medium leading-relaxed">
          Your problem statement has been successfully selected. Your selection is locked. Contact the administrator if you need to change it.
        </p>
      </div>

      <div className="bg-white rounded-[30px] shadow-saas overflow-hidden">
        <div className="h-1.5 bg-[#5932EA]" />

        <div className="p-6 sm:p-9 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#EEEEEE]">
            <div className="space-y-2.5">
              <StatusBadge status="Confirmed" label="Confirmed & Locked" />
              <h2 className="text-2xl sm:text-[26px] font-semibold text-black leading-tight">
                {mySelectedProblem.title}
              </h2>
              <p className="text-xs text-[#9197B3] inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#5932EA]" />
                Selected on {selectedDateText}
              </p>
            </div>
            <div className="w-14 h-14 rounded-full kpi-icon-circle hidden sm:flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-7 h-7 text-[#00AC4F]" />
            </div>
          </div>

          <section className="space-y-2.5">
            <h3 className="text-sm font-semibold text-black">Problem Description</h3>
            <p className="text-sm text-[#4F5665] leading-relaxed whitespace-pre-wrap">
              {mySelectedProblem.description || mySelectedProblem.shortDescription}
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
