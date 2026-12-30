import React from 'react'
import { Link } from 'react-router-dom'
import {
  FileCode2,
  Users,
  CheckCircle2,
  Unlock,
  Lock,
  ArrowRight,
} from 'lucide-react'
import { useDemo } from '../../context/DemoContext'

export default function AdminOverviewPage() {
  const { stats } = useDemo()

  const cards = [
    { label: 'Total Problem Statements', value: stats.totalProblemStatements, icon: FileCode2, color: 'text-white', link: '/admin/problems' },
    { label: 'Total Participating Students', value: stats.totalStudents, icon: Users, color: 'text-white', link: '/admin/students' },
    { label: 'Total Selections', value: stats.totalSelections, icon: CheckCircle2, color: 'text-[#38bdf8]', link: '/admin/monitoring' },
    { label: 'Available Problem Statements', value: stats.availableProblems, icon: Unlock, color: 'text-emerald-400', link: '/admin/monitoring' },
    { label: 'Closed Problem Statements', value: stats.closedProblems, icon: Lock, color: 'text-red-400', link: '/admin/monitoring' },
  ]

  return (
    <div className="space-y-7 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#38bdf8]">
            ACM KARE Admin Dashboard
          </span>
          <h1 className="text-3xl font-extrabold text-white mt-1">HackPortal Overview</h1>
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
              className="card-surface rounded-2xl p-5 hover:border-[#0085CA]/60 transition-colors flex flex-col justify-between min-w-0"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <p className="text-xs font-medium text-slate-400 leading-snug">{card.label}</p>
                <div className="w-8 h-8 rounded-lg bg-[#080e1a] border border-[#1e2d4a] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-[#38bdf8]" />
                </div>
              </div>
              <p className={`text-3xl font-extrabold ${card.color}`}>{card.value}</p>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
