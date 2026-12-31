import React, { useMemo, useState, useEffect } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  Users,
  FileCode2,
  MonitorCheck,
  Search,
  ChevronDown,
  ArrowRight,
  Lock,
  Unlock,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { useDemo } from '../../context/DemoContext'
import KpiSummaryBar from '../../components/KpiSummaryBar'
import StatusBadge from '../../components/StatusBadge'
import Pagination from '../../components/Pagination'

const PAGE_SIZE = 6

export default function AdminOverviewPage() {
  const { stats, problemStatements } = useDemo()
  const outletCtx = useOutletContext() || {}
  const globalSearch = outletCtx.globalSearch || ''

  const [localSearch, setLocalSearch] = useState('')
  const [sortBy, setSortBy] = useState('most-selected')
  const [page, setPage] = useState(1)

  const query = (localSearch || globalSearch).trim().toLowerCase()

  const filteredProblems = useMemo(() => {
    const list = problemStatements.filter((p) => {
      if (!query) return true
      return (
        (p.title || '').toLowerCase().includes(query) ||
        (p.description || '').toLowerCase().includes(query) ||
        (p.status || '').toLowerCase().includes(query)
      )
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '')
      if (sortBy === 'available') return (b.availableSlots || 0) - (a.availableSlots || 0)
      return (b.selectionCount || 0) - (a.selectionCount || 0)
    })
  }, [problemStatements, query, sortBy])

  useEffect(() => {
    setPage(1)
  }, [query, sortBy])

  const paginatedProblems = filteredProblems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const chartData = useMemo(() => {
    return problemStatements.slice(0, 8).map((p, idx) => ({
      name: p.title?.length > 14 ? `${p.title.slice(0, 14)}…` : p.title || `Track ${idx + 1}`,
      fullTitle: p.title,
      Selected: p.selectionCount || 0,
      Available: p.availableSlots || 0,
    }))
  }, [problemStatements])

  return (
    <div className="space-y-7 animate-fade-in">
      {/* Unified 3-Metric Top KPI Bar */}
      <KpiSummaryBar
        items={[
          {
            label: 'Total Students',
            value: stats.totalStudents.toLocaleString(),
            icon: Users,
            to: '/admin/students',
          },
          {
            label: 'Problem Statements',
            value: stats.totalProblemStatements.toLocaleString(),
            icon: FileCode2,
            to: '/admin/problems',
          },
          {
            label: 'Active Selections',
            value: stats.totalSelections.toLocaleString(),
            icon: MonitorCheck,
            to: '/admin/monitoring',
          },
        ]}
      />

      {/* Analytics + Quick Capacity Snapshot */}
      {chartData.length > 0 && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 bg-white rounded-[30px] shadow-saas p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="text-lg sm:text-[20px] font-semibold text-black">
                  Slot Utilization Overview
                </h2>
                <p className="text-xs sm:text-sm text-[#16C098] mt-0.5">
                  Selected vs remaining slots across top tracks
                </p>
              </div>
              <Link
                to="/admin/monitoring"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5932EA] hover:underline"
              >
                Full Monitoring
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0F2F8" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#9197B3', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#9197B3', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F9FBFF' }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #EEEEEE',
                      borderRadius: '14px',
                      boxShadow: '0px 10px 30px rgba(226, 236, 249, 0.7)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="Selected" fill="#5932EA" radius={[6, 6, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="Available" fill="#D3FFE7" radius={[6, 6, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Capacity Status Card */}
          <div className="bg-white rounded-[30px] shadow-saas p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div>
              <h2 className="text-lg sm:text-[20px] font-semibold text-black">
                Capacity Health
              </h2>
              <p className="text-xs sm:text-sm text-[#16C098] mt-0.5">
                Live hackathon slot summary
              </p>

              <div className="mt-6 space-y-4">
                <div className="rounded-2xl bg-[#F9FBFF] p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full kpi-icon-circle flex items-center justify-center">
                      <Unlock className="w-4 h-4 text-[#00AC4F]" />
                    </div>
                    <div>
                      <p className="text-xs text-[#ACACAC]">Available Problems</p>
                      <p className="text-lg font-semibold text-[#333333]">{stats.availableProblems}</p>
                    </div>
                  </div>
                  <StatusBadge status="Available" label="Open" />
                </div>

                <div className="rounded-2xl bg-[#F9FBFF] p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#FFC5C5]/50 flex items-center justify-center">
                      <Lock className="w-4 h-4 text-[#DF0404]" />
                    </div>
                    <div>
                      <p className="text-xs text-[#ACACAC]">Closed Problems</p>
                      <p className="text-lg font-semibold text-[#333333]">{stats.closedProblems}</p>
                    </div>
                  </div>
                  <StatusBadge status="Closed" label="Full" />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#EEEEEE] flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-[#ACACAC]">Total Open Seats</p>
                <p className="text-xl font-semibold text-[#5932EA]">
                  {stats.availableSlots} <span className="text-xs font-normal text-[#9197B3]">/ {stats.totalCapacity}</span>
                </p>
              </div>
              <Link to="/admin/problems" className="btn-primary text-xs py-2.5 px-4">
                Manage Tracks
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main White Table Card matching Reference */}
      <div className="bg-white rounded-[30px] shadow-saas p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-[22px] font-semibold text-black">
              Problem Statements Summary
            </h2>
            <p className="text-sm text-[#16C098] mt-0.5">
              Active Tracks &amp; Live Selections
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:flex-none sm:w-[216px]">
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
                Sort by :
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="search-soft appearance-none pl-[68px] pr-8 py-2 text-xs font-semibold text-[#3D3C42] cursor-pointer"
              >
                <option value="most-selected">Most Selected</option>
                <option value="available">Available Slots</option>
                <option value="title">Title (A–Z)</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#3D3C42] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>

            <Link to="/admin/problems" className="btn-primary text-xs py-2 px-4">
              Manage All
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {filteredProblems.length === 0 ? (
          <div className="rounded-2xl bg-[#FAFBFF] border border-[#EEEEEE] p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-black">No problem statements found</p>
            <p className="text-xs text-[#9197B3]">
              Import a CSV in Manage Problem Statements to populate your portal.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EEEEEE] text-xs sm:text-[13px] font-medium text-[#B5B7C0]">
                    <th className="pb-4 pr-4 font-medium">Problem Title</th>
                    <th className="pb-4 px-4 font-medium whitespace-nowrap">Max Capacity</th>
                    <th className="pb-4 px-4 font-medium whitespace-nowrap">Selected</th>
                    <th className="pb-4 px-4 font-medium whitespace-nowrap">Available</th>
                    <th className="pb-4 px-4 font-medium whitespace-nowrap">Visibility</th>
                    <th className="pb-4 pl-4 font-medium text-right whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEEEEE] text-sm">
                  {paginatedProblems.map((p) => (
                    <tr key={p.id} className="hover:bg-[#FAFBFF] transition-colors">
                      <td className="py-4 pr-4 min-w-[240px]">
                        <p className="font-medium text-[#292D32]">{p.title}</p>
                        {p.shortDescription && (
                          <p className="text-xs text-[#9197B3] line-clamp-1 mt-0.5">
                            {p.shortDescription}
                          </p>
                        )}
                      </td>
                      <td className="py-4 px-4 text-[#292D32] font-medium whitespace-nowrap">
                        {p.maxCapacity} Teams
                      </td>
                      <td className="py-4 px-4 text-[#292D32] font-medium whitespace-nowrap">
                        {p.selectionCount}
                      </td>
                      <td className="py-4 px-4 font-semibold whitespace-nowrap">
                        <span className={p.availableSlots === 0 ? 'text-[#DF0404]' : 'text-[#00AC4F]'}>
                          {p.availableSlots}
                        </span>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <StatusBadge
                          status={p.isPublished ? 'Enabled' : 'Disabled'}
                          label={p.isPublished ? 'Enabled' : 'Disabled'}
                        />
                      </td>
                      <td className="py-4 pl-4 text-right whitespace-nowrap">
                        <StatusBadge
                          status={p.status === 'Closed' ? 'Closed' : 'Available'}
                          label={p.status === 'Closed' ? 'Closed' : 'Available'}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={page}
              totalItems={filteredProblems.length}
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
