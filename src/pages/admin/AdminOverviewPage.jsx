import React, { useMemo, useState, useEffect } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  Users,
  FileCode2,
  MonitorCheck,
  Search,
  ChevronDown,
  ArrowRight,
} from 'lucide-react'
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
