import React, { useState, useMemo, useEffect } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Download,
  Users,
  ChevronDown,
  ChevronUp,
  Search,
  Unlock,
  Lock,
  CheckCircle2,
} from 'lucide-react'
import { useDemo } from '../../context/DemoContext'
import StatusBadge from '../../components/StatusBadge'
import KpiSummaryBar from '../../components/KpiSummaryBar'
import Pagination from '../../components/Pagination'
import { formatTimestampIST } from '../../utils/formatTimestamp'

const PAGE_SIZE = 8

export default function AdminMonitoringPage() {
  const { problemStatements, stats, addToast } = useDemo()
  const outletCtx = useOutletContext() || {}
  const globalSearch = outletCtx.globalSearch || ''

  const [expandedId, setExpandedId] = useState(problemStatements[0]?.id || null)
  const [localSearch, setLocalSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(1)

  const query = (localSearch || globalSearch).trim().toLowerCase()

  const filtered = useMemo(() => {
    return problemStatements.filter((p) => {
      const isClosed = p.status === 'Closed' || p.availableSlots === 0
      const matchesStatus =
        statusFilter === 'All' ||
        (statusFilter === 'Available' && !isClosed) ||
        (statusFilter === 'Closed' && isClosed)

      const matchesQuery =
        !query ||
        (p.title || '').toLowerCase().includes(query) ||
        (p.category || '').toLowerCase().includes(query) ||
        (p.selectedStudents || []).some(
          (s) =>
            (s.studentName || '').toLowerCase().includes(query) ||
            (s.studentEmail || '').toLowerCase().includes(query)
        )

      return matchesStatus && matchesQuery
    })
  }, [problemStatements, statusFilter, query])

  useEffect(() => {
    setPage(1)
  }, [statusFilter, query])

  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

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
    <div className="space-y-7 animate-fade-in">
      {/* Unified KPI Bar */}
      <KpiSummaryBar
        items={[
          {
            label: 'Total Selections',
            value: stats.totalSelections.toLocaleString(),
            icon: CheckCircle2,
          },
          {
            label: 'Available Problems',
            value: stats.availableProblems.toLocaleString(),
            icon: Unlock,
          },
          {
            label: 'Closed Problems',
            value: stats.closedProblems.toLocaleString(),
            icon: Lock,
          },
        ]}
      />

      {/* Main White Monitoring Card */}
      <div className="bg-white rounded-[30px] shadow-saas p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-[22px] font-semibold text-black">
              Selection Monitoring
            </h2>
            <p className="text-sm text-[#16C098] mt-0.5">
              Live slot capacity &amp; assigned KLU students
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:flex-none sm:w-[210px]">
              <Search className="w-4 h-4 text-[#7E7E7E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search"
                className="search-soft w-full pl-9 pr-3 py-2"
              />
            </div>

            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#7E7E7E]">
                Status :
              </span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="search-soft appearance-none pl-[60px] pr-8 py-2 text-xs font-semibold text-[#3D3C42] cursor-pointer"
              >
                <option value="All">All</option>
                <option value="Available">Available</option>
                <option value="Closed">Closed</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#3D3C42] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>

            <button
              type="button"
              onClick={handleExport}
              className="btn-primary text-xs py-2 px-4 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Expandable Problem Monitoring Rows */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-[#FAFBFF] border border-[#EEEEEE] p-10 text-center">
            <p className="text-sm font-semibold text-black">No matching problem statements</p>
            <p className="text-xs text-[#9197B3] mt-1">
              Try adjusting your search query or status filter.
            </p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-[#EEEEEE] border-t border-[#EEEEEE]">
              {paginated.map((p) => {
                const isOpen = expandedId === p.id
                const fillPct = Math.min(100, (p.selectionCount / p.maxCapacity) * 100)
                const isClosed = p.status === 'Closed'

                return (
                  <div key={p.id} className="transition-colors">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : p.id)}
                      className="w-full py-5 px-2 text-left hover:bg-[#FAFBFF] rounded-xl transition-colors cursor-pointer"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {p.category && (
                              <span className="text-xs font-medium text-[#9197B3]">{p.category}</span>
                            )}
                            <StatusBadge
                              status={p.status}
                              label={isClosed ? 'Closed' : p.status}
                            />
                          </div>
                          <h3 className="text-sm sm:text-base font-semibold text-[#292D32] truncate">
                            {p.title}
                          </h3>
                        </div>

                        {/* Numeric summary */}
                        <div className="flex flex-wrap items-center gap-5 sm:gap-7 shrink-0">
                          <div className="text-center min-w-[42px]">
                            <p className="text-[11px] font-medium text-[#B5B7C0]">Max</p>
                            <p className="text-sm font-semibold text-[#333333]">{p.maxCapacity}</p>
                          </div>
                          <div className="text-center min-w-[54px]">
                            <p className="text-[11px] font-medium text-[#B5B7C0]">Selected</p>
                            <p className="text-sm font-semibold text-[#333333]">{p.selectionCount}</p>
                          </div>
                          <div className="text-center min-w-[58px]">
                            <p className="text-[11px] font-medium text-[#B5B7C0]">Available</p>
                            <p
                              className={`text-sm font-semibold ${
                                isClosed ? 'text-[#DF0404]' : 'text-[#00AC4F]'
                              }`}
                            >
                              {p.availableSlots}
                            </p>
                          </div>
                          <div className="w-24 hidden sm:block">
                            <div className="w-full h-2 rounded-full bg-[#ECEFF7] overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  isClosed ? 'bg-[#DF0404]' : 'bg-[#5932EA]'
                                }`}
                                style={{ width: `${fillPct}%` }}
                              />
                            </div>
                          </div>
                          <span className="w-8 h-8 rounded-lg bg-[#F9FBFF] border border-[#EEEEEE] flex items-center justify-center text-[#7E7E7E]">
                            {isOpen ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </span>
                        </div>
                      </div>
                    </button>

                    {/* Selected Student Details Drawer */}
                    {isOpen && (
                      <div className="mb-4 mx-1 p-5 rounded-2xl bg-[#F9FBFF] border border-[#EDF0F8] animate-fade-in">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#9197B3] flex items-center gap-1.5 mb-3">
                          <Users className="w-3.5 h-3.5 text-[#5932EA]" />
                          Selected Students ({p.selectedStudents.length})
                        </h4>

                        {p.selectedStudents.length === 0 ? (
                          <p className="text-xs text-[#9197B3] italic">
                            No students have selected this problem statement yet.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {p.selectedStudents.map((sel) => (
                              <div
                                key={sel.id}
                                className="rounded-xl p-3.5 bg-white border border-[#EEEEEE] space-y-1 shadow-xs"
                              >
                                <p className="text-sm font-semibold text-black">{sel.studentName}</p>
                                <p className="font-mono text-xs text-[#5932EA] truncate">
                                  {sel.studentEmail}
                                </p>
                                <p className="text-[11px] text-[#9197B3]">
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

            <Pagination
              currentPage={page}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
              itemLabel="problem statements"
            />
          </>
        )}
      </div>
    </div>
  )
}
