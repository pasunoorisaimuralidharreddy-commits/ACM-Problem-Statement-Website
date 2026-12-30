import React, { useState } from 'react'
import { Download, Users, ChevronDown, ChevronUp, Activity } from 'lucide-react'
import { useDemo } from '../../context/DemoContext'
import StatusBadge from '../../components/StatusBadge'
import { formatTimestampIST } from '../../utils/formatTimestamp'

export default function AdminMonitoringPage() {
  const { problemStatements, addToast } = useDemo()
  const [expandedId, setExpandedId] = useState(problemStatements[0]?.id || null)

  const handleExport = () => {
    const headers = [
      'Problem Title',
      'Max Capacity',
      'Current Selections',
      'Available Slots',
      'Status',
      'Selected Students',
    ]
    const rows = problemStatements.map((p) => [
      `"${p.title.replace(/"/g, '""')}"`,
      p.maxCapacity,
      p.selectionCount,
      p.availableSlots,
      p.status,
      `"${p.selectedStudents.map((s) => `${s.studentName} (${s.studentEmail})`).join('; ')}"`,
    ])
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'hackportal-selection-monitoring.csv'
    link.click()
    URL.revokeObjectURL(url)
    addToast('Downloaded selection monitoring report CSV.', 'success', 'Exported')
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#38bdf8]">
            <Activity className="w-3.5 h-3.5" />
            ACM KARE Live Tracking
          </span>
          <h1 className="font-display text-3xl font-bold text-white mt-1">Selection Monitoring</h1>
          <p className="text-sm text-slate-400 mt-1">
            Monitor slot capacity, available seats, automatic closing status, and selected KLU student details.
          </p>
        </div>

        <button type="button" onClick={handleExport} className="btn-secondary text-xs py-2.5 px-4 shrink-0">
          <Download className="w-4 h-4 text-[#38bdf8]" />
          Export Report CSV
        </button>
      </div>

      {/* Problem Monitoring Cards — NO Problem IDs; identified strictly by title */}
      <div className="space-y-3">
        {problemStatements.map((p) => {
          const isOpen = expandedId === p.id
          const fillPct = Math.min(100, (p.selectionCount / p.maxCapacity) * 100)
          const isClosed = p.status === 'Closed'

          return (
            <div
              key={p.id}
              className="card-surface rounded-2xl border border-[#1b2a47] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : p.id)}
                className="w-full p-5 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {p.category && (
                        <span className="text-xs text-slate-400">{p.category}</span>
                      )}
                      <StatusBadge
                        status={p.status}
                        label={isClosed ? 'Closed' : p.status}
                      />
                    </div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-white truncate">
                      {p.title}
                    </h3>
                  </div>

                  {/* Numeric summary */}
                  <div className="flex flex-wrap items-center gap-5 shrink-0">
                    <div className="text-center">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Max</p>
                      <p className="font-mono tabular-nums text-sm font-bold text-white">
                        {p.maxCapacity}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Selected</p>
                      <p className="font-mono tabular-nums text-sm font-bold text-white">
                        {p.selectionCount}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Available</p>
                      <p
                        className={`font-mono tabular-nums text-sm font-bold ${
                          isClosed ? 'text-red-400' : 'text-emerald-400'
                        }`}
                      >
                        {p.availableSlots}
                      </p>
                    </div>
                    <div className="w-24 hidden sm:block">
                      <div className="w-full h-2 rounded-full bg-[#060b14] border border-[#1b2a47] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isClosed
                              ? 'bg-red-500'
                              : 'bg-gradient-to-r from-[#0085CA] to-[#38bdf8]'
                          }`}
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-5 h-5 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                </div>
              </button>

              {/* Selected Student Details Drawer */}
              {isOpen && (
                <div className="px-5 pb-5 pt-3 border-t border-[#1b2a47] bg-[#050912]">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-3">
                    <Users className="w-3.5 h-3.5 text-[#38bdf8]" />
                    Selected Students ({p.selectedStudents.length})
                  </h4>

                  {p.selectedStudents.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">
                      No students have selected this problem statement yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {p.selectedStudents.map((sel) => (
                        <div
                          key={sel.id}
                          className="rounded-xl p-3.5 bg-[#09101d] border border-[#1b2a47] space-y-1"
                        >
                          <p className="text-sm font-semibold text-white">{sel.studentName}</p>
                          <p className="font-mono text-xs text-[#38bdf8] truncate">
                            {sel.studentEmail}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500">
                            Selected: {formatTimestampIST(sel.selectedAt ?? sel.createdAt)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
