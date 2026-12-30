import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  FileCode2,
  Users,
  CheckCircle2,
  Unlock,
  Lock,
  ArrowRight,
  Activity,
} from 'lucide-react'
import { useDemo } from '../../context/DemoContext'

export default function AdminOverviewPage() {
  const { stats, problemStatements } = useDemo()

  const cards = [
    {
      label: 'Total Problem Statements',
      value: stats.totalProblemStatements,
      icon: FileCode2,
      color: 'text-white',
      iconBg: 'bg-[#0085CA]/15 border-[#38bdf8]/30 text-[#38bdf8]',
      link: '/admin/problems',
    },
    {
      label: 'Total Participating Students',
      value: stats.totalStudents,
      icon: Users,
      color: 'text-white',
      iconBg: 'bg-indigo-500/15 border-indigo-400/30 text-indigo-300',
      link: '/admin/students',
    },
    {
      label: 'Total Selections',
      value: stats.totalSelections,
      icon: CheckCircle2,
      color: 'text-[#38bdf8]',
      iconBg: 'bg-[#0085CA]/20 border-[#38bdf8]/40 text-[#38bdf8]',
      link: '/admin/monitoring',
    },
    {
      label: 'Available Problem Statements',
      value: stats.availableProblems,
      icon: Unlock,
      color: 'text-emerald-400',
      iconBg: 'bg-emerald-500/15 border-emerald-400/30 text-emerald-400',
      link: '/admin/monitoring',
    },
    {
      label: 'Closed Problem Statements',
      value: stats.closedProblems,
      icon: Lock,
      color: 'text-red-400',
      iconBg: 'bg-red-500/15 border-red-400/30 text-red-400',
      link: '/admin/monitoring',
    },
  ]

  const capacitySummary = useMemo(() => {
    const totalCapacity = problemStatements.reduce(
      (sum, p) => sum + Number(p.maxCapacity ?? p.maxTeams ?? 0),
      0
    )
    const filledSlots = problemStatements.reduce(
      (sum, p) => sum + Number(p.selectionCount ?? p.selectedTeams ?? 0),
      0
    )
    const enabledCount = problemStatements.filter((p) => Boolean(p.isPublished)).length
    const disabledCount = problemStatements.length - enabledCount
    const fillPct = totalCapacity > 0 ? Math.min(100, Math.round((filledSlots / totalCapacity) * 100)) : 0

    return { totalCapacity, filledSlots, enabledCount, disabledCount, fillPct }
  }, [problemStatements])

  return (
    <div className="space-y-7 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#38bdf8]">
            ACM KARE Admin Dashboard
          </span>
          <h1 className="font-display text-3xl font-bold text-white mt-1">HackPortal Overview</h1>
          <p className="text-sm text-slate-400 mt-1">
            Live summary of problem statements, KLU students, and selection capacity.
          </p>
        </div>

        <Link to="/admin/problems" className="btn-primary text-xs py-2.5 px-4 shrink-0">
          Manage Problem Statements
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* 5 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <Link
              key={card.label}
              to={card.link}
              className="card-surface card-hover rounded-2xl p-5 flex flex-col justify-between min-w-0"
            >
              <div className="flex items-start justify-between gap-2 mb-4">
                <p className="text-xs font-medium text-slate-400 leading-snug">{card.label}</p>
                <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${card.iconBg}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className={`font-mono tabular-nums text-3xl font-bold ${card.color}`}>
                {card.value}
              </p>
            </Link>
          )
        })}
      </div>

      {/* Live Capacity & Quick Navigation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 card-surface rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Overall Slot Utilization
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Aggregate capacity filled across all imported problem statements
              </p>
            </div>
            <span className="font-mono text-lg font-bold text-[#38bdf8]">
              {capacitySummary.fillPct}%
            </span>
          </div>

          <div className="w-full h-3 rounded-full bg-[#060b14] border border-[#1b2a47] overflow-hidden p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0085CA] via-[#38bdf8] to-emerald-400 transition-all duration-500"
              style={{ width: `${capacitySummary.fillPct}%` }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="rounded-xl bg-[#050912] border border-[#1b2a47] p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                Filled Slots
              </p>
              <p className="font-mono tabular-nums text-xl font-bold text-white mt-1">
                {capacitySummary.filledSlots}
              </p>
            </div>
            <div className="rounded-xl bg-[#050912] border border-[#1b2a47] p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                Total Capacity
              </p>
              <p className="font-mono tabular-nums text-xl font-bold text-slate-200 mt-1">
                {capacitySummary.totalCapacity}
              </p>
            </div>
            <div className="rounded-xl bg-[#050912] border border-[#1b2a47] p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                Enabled
              </p>
              <p className="font-mono tabular-nums text-xl font-bold text-emerald-400 mt-1">
                {capacitySummary.enabledCount}
              </p>
            </div>
            <div className="rounded-xl bg-[#050912] border border-[#1b2a47] p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                Disabled
              </p>
              <p className="font-mono tabular-nums text-xl font-bold text-slate-400 mt-1">
                {capacitySummary.disabledCount}
              </p>
            </div>
          </div>
        </div>

        <div className="card-surface rounded-2xl p-6 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">Quick Actions</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Jump directly to key administrative workflows
            </p>
          </div>

          <div className="space-y-2.5">
            <Link
              to="/admin/problems"
              className="flex items-center justify-between p-3.5 rounded-xl bg-[#050912] border border-[#1b2a47] hover:border-[#38bdf8]/50 transition-colors group"
            >
              <span className="flex items-center gap-2.5 text-sm font-medium text-slate-200 group-hover:text-white">
                <FileCode2 className="w-4 h-4 text-[#38bdf8]" />
                Import &amp; Toggle Problems
              </span>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#38bdf8] transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/admin/students"
              className="flex items-center justify-between p-3.5 rounded-xl bg-[#050912] border border-[#1b2a47] hover:border-[#38bdf8]/50 transition-colors group"
            >
              <span className="flex items-center gap-2.5 text-sm font-medium text-slate-200 group-hover:text-white">
                <Users className="w-4 h-4 text-indigo-400" />
                Manage Student Selections
              </span>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#38bdf8] transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/admin/monitoring"
              className="flex items-center justify-between p-3.5 rounded-xl bg-[#050912] border border-[#1b2a47] hover:border-[#38bdf8]/50 transition-colors group"
            >
              <span className="flex items-center gap-2.5 text-sm font-medium text-slate-200 group-hover:text-white">
                <Activity className="w-4 h-4 text-emerald-400" />
                Live Slot Monitoring
              </span>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#38bdf8] transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
