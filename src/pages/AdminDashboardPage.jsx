import React, { useState, useMemo } from 'react'
import {
  LayoutDashboard,
  FileCode2,
  Users,
  Megaphone,
  Settings,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Download,
  Search,
  BarChart3,
  CheckCircle2,
  X,
  ExternalLink,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts'
import { useDemo, getProblemStatus } from '../context/DemoContext'
import { REGISTRATION_TREND } from '../data/mockData'
import StatusBadge from '../components/StatusBadge'
import { formatTimestampIST } from '../utils/formatTimestamp'
import ConfirmModal from '../components/ConfirmModal'

const EMPTY_FORM = {
  id: '',
  title: '',
  category: 'AI & Healthcare',
  difficulty: 'Intermediate',
  description: '',
  background: '',
  expectedSolution: '',
  technologies: '',
  maxTeams: 3,
  published: true,
}

const CHART_COLORS = ['#10b981', '#f59e0b', '#dc2626']

export default function AdminDashboardPage() {
  const {
    problems,
    teams,
    announcements,
    config,
    stats,
    addProblem,
    updateProblem,
    deleteProblem,
    addAnnouncement,
    deleteAnnouncement,
    updateConfig,
    addToast,
  } = useDemo()

  const [activeTab, setActiveTab] = useState('overview')
  const [teamSearch, setTeamSearch] = useState('')
  const [teamFilter, setTeamFilter] = useState('All')

  // Problem CRUD modal state
  const [problemModalOpen, setProblemModalOpen] = useState(false)
  const [editingProblemId, setEditingProblemId] = useState(null)
  const [problemForm, setProblemForm] = useState(EMPTY_FORM)
  const [confirmDelete, setConfirmDelete] = useState(null)

  // Announcement form state
  const [annForm, setAnnForm] = useState({
    title: '',
    category: 'Update',
    priority: 'high',
    message: '',
  })

  // Settings form state
  const [submissionUrl, setSubmissionUrl] = useState(config.submissionPortalUrl)
  const [maxTeamSizeSetting, setMaxTeamSizeSetting] = useState(config.maxTeamSize)

  // Chart datasets
  const categoryChartData = useMemo(() => {
    const map = {}
    problems
      .filter((p) => p.published)
      .forEach((p) => {
        if (!map[p.category]) {
          map[p.category] = { category: p.category.split(' ')[0], filled: 0, capacity: 0 }
        }
        map[p.category].filled += p.registeredTeams
        map[p.category].capacity += p.maxTeams
      })
    return Object.values(map)
  }, [problems])

  const statusPieData = useMemo(() => {
    const counts = { Available: 0, 'Closing Soon': 0, Closed: 0 }
    problems
      .filter((p) => p.published)
      .forEach((p) => {
        const st = getProblemStatus(p)
        if (counts[st] !== undefined) counts[st] += 1
      })
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [problems])

  // Filtered teams
  const filteredTeams = useMemo(() => {
    const q = teamSearch.trim().toLowerCase()
    return teams.filter((t) => {
      const matchesStatus =
        teamFilter === 'All' ||
        (teamFilter === 'Confirmed' && t.selectedProblemId) ||
        (teamFilter === 'Pending' && !t.selectedProblemId)
      const matchesQuery =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.leaderName.toLowerCase().includes(q) ||
        t.inviteCode.toLowerCase().includes(q) ||
        (t.selectedProblemId || '').toLowerCase().includes(q)
      return matchesStatus && matchesQuery
    })
  }, [teams, teamSearch, teamFilter])

  // Export CSV (Module 5)
  const handleExportCSV = () => {
    const headers = [
      'Team ID',
      'Team Name',
      'Invite Code',
      'Leader Name',
      'Leader Email',
      'Members Count',
      'Selected Problem ID',
      'Status',
      'Selected At',
    ]
    const rows = teams.map((t) => [
      t.id,
      `"${t.name.replace(/"/g, '""')}"`,
      t.inviteCode,
      `"${t.leaderName.replace(/"/g, '""')}"`,
      t.leaderEmail,
      t.members.length,
      t.selectedProblemId || 'None',
      t.status,
      t.selectedAt || t.createdAt ? formatTimestampIST(t.selectedAt ?? t.createdAt) : '-',
    ])
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'hackportal-teams-export.csv'
    link.click()
    URL.revokeObjectURL(url)
    addToast('Downloaded hackportal-teams-export.csv!', 'success', 'CSV Exported')
  }

  // Open modal for Add / Edit problem
  const openAddProblem = () => {
    setEditingProblemId(null)
    setProblemForm(EMPTY_FORM)
    setProblemModalOpen(true)
  }

  const openEditProblem = (p) => {
    setEditingProblemId(p.id)
    setProblemForm({
      id: p.id,
      title: p.title,
      category: p.category,
      difficulty: p.difficulty || 'Intermediate',
      description: p.description,
      background: p.background,
      expectedSolution: p.expectedSolution,
      technologies: (p.technologies || []).join(', '),
      maxTeams: p.maxTeams,
      published: p.published,
    })
    setProblemModalOpen(true)
  }

  const handleSaveProblem = (e) => {
    e.preventDefault()
    if (!problemForm.title.trim() || !problemForm.description.trim()) {
      addToast('Title and description are required.', 'warning', 'Missing Fields')
      return
    }
    const techArray = problemForm.technologies
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const payload = {
      ...problemForm,
      technologies: techArray.length ? techArray : ['React', 'Firebase'],
      maxTeams: Number(problemForm.maxTeams) === 2 ? 2 : 3,
    }

    if (editingProblemId) {
      updateProblem(editingProblemId, payload)
    } else {
      addProblem(payload)
    }
    setProblemModalOpen(false)
  }

  const handlePublishAnnouncement = (e) => {
    e.preventDefault()
    if (!annForm.title.trim() || !annForm.message.trim()) {
      addToast('Please enter both announcement title and message.', 'warning', 'Incomplete')
      return
    }
    addAnnouncement(annForm)
    setAnnForm({ title: '', category: 'Update', priority: 'high', message: '' })
  }

  const handleSaveSettings = (e) => {
    e.preventDefault()
    updateConfig({
      submissionPortalUrl: submissionUrl.trim() || config.submissionPortalUrl,
      maxTeamSize: Number(maxTeamSizeSetting) === 2 ? 2 : 3,
    })
  }

  const tabs = [
    { id: 'overview', label: 'Overview & Charts', icon: LayoutDashboard },
    { id: 'problems', label: `Problems (${problems.length})`, icon: FileCode2 },
    { id: 'teams', label: `Teams (${teams.length})`, icon: Users },
    { id: 'announcements', label: 'Announcements', icon: Megaphone },
    { id: 'settings', label: 'Settings', icon: Settings },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-red-400">
            Admin Control Center
          </span>
          <h1 className="text-3xl font-extrabold text-white mt-1">HackPortal Dashboard</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Monitor live problem selections, manage challenges, publish updates, and export data.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button type="button" onClick={handleExportCSV} className="btn-secondary text-xs py-2.5 px-4">
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button type="button" onClick={openAddProblem} className="btn-primary text-xs py-2.5 px-4">
            <Plus className="w-4 h-4" />
            Add Problem Statement
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 border-b border-zinc-800">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-red-500 text-white bg-red-600/10'
                  : 'border-transparent text-zinc-400 hover:text-white hover:bg-zinc-900/60'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Stat cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Published Problems', value: stats.publishedCount, sub: `${stats.openProblems} open • ${stats.closedProblems} closed` },
              { label: 'Registered Teams', value: stats.totalTeams, sub: `${stats.selectedTeamsCount} locked a problem` },
              { label: 'Total Students', value: stats.totalStudents, sub: 'Unique participants' },
              { label: 'Slots Claimed', value: `${stats.filledSlots}/${stats.totalSlots}`, sub: `${stats.availableSlots} slots remaining` },
            ].map((card) => (
              <div key={card.label} className="card-surface rounded-2xl p-5 border border-zinc-800">
                <p className="text-xs font-medium text-zinc-400">{card.label}</p>
                <p className="text-3xl font-extrabold text-white mt-1.5">{card.value}</p>
                <p className="text-[11px] text-zinc-500 mt-1">{card.sub}</p>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Bar chart: Category capacity vs filled */}
            <div className="lg:col-span-7 card-surface rounded-2xl p-6 border border-zinc-800">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-red-500" />
                    Selections by Category
                  </h3>
                  <p className="text-xs text-zinc-500">Filled slots vs total capacity</p>
                </div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#26262e" />
                    <XAxis dataKey="category" stroke="#71717a" fontSize={12} />
                    <YAxis stroke="#71717a" fontSize={12} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#121216',
                        border: '1px solid #34343f',
                        borderRadius: '10px',
                        color: '#fff',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="capacity" name="Total Slots" fill="#2e2e38" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="filled" name="Filled Slots" fill="#dc2626" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Pie chart: Problem Status */}
            <div className="lg:col-span-5 card-surface rounded-2xl p-6 border border-zinc-800">
              <h3 className="text-base font-bold text-white">Problem Status Split</h3>
              <p className="text-xs text-zinc-500 mb-4">Published challenges availability</p>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusPieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={4}
                    >
                      {statusPieData.map((entry, idx) => (
                        <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#121216',
                        border: '1px solid #34343f',
                        borderRadius: '10px',
                        color: '#fff',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap justify-center gap-4 mt-2 text-xs">
                {statusPieData.map((entry, idx) => (
                  <span key={entry.name} className="inline-flex items-center gap-1.5 text-zinc-300">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: CHART_COLORS[idx] }}
                    />
                    {entry.name}: <strong className="text-white">{entry.value}</strong>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Trend chart */}
          <div className="card-surface rounded-2xl p-6 border border-zinc-800">
            <h3 className="text-base font-bold text-white">Team Registration &amp; Selection Trend</h3>
            <p className="text-xs text-zinc-500 mb-5">Sample daily momentum across registration week</p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={REGISTRATION_TREND}>
                  <defs>
                    <linearGradient id="redGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#dc2626" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#dc2626" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#26262e" />
                  <XAxis dataKey="day" stroke="#71717a" fontSize={12} />
                  <YAxis stroke="#71717a" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#121216',
                      border: '1px solid #34343f',
                      borderRadius: '10px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Area type="monotone" dataKey="teams" name="Registered Teams" stroke="#ef4444" fill="url(#redGrad)" strokeWidth={2.5} />
                  <Area type="monotone" dataKey="selections" name="Problems Selected" stroke="#10b981" fill="transparent" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB: PROBLEMS CRUD */}
      {activeTab === 'problems' && (
        <div className="card-surface rounded-2xl border border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 bg-[#0d0d11] text-[11px] uppercase tracking-wider text-zinc-400">
                  <th className="py-3.5 px-4">ID</th>
                  <th className="py-3.5 px-4">Problem Title</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Slots</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70 text-sm">
                {problems.map((p) => {
                  const status = getProblemStatus(p)
                  return (
                    <tr key={p.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 px-4 font-mono text-xs font-bold text-red-400 whitespace-nowrap">
                        {p.id}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-white">{p.title}</p>
                        <p className="text-[11px] text-zinc-500">
                          {p.selectedByTeams.length ? `Selected by: ${p.selectedByTeams.join(', ')}` : 'No teams yet'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-zinc-300 whitespace-nowrap">{p.category}</td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-white whitespace-nowrap">
                        {p.registeredTeams} / {p.maxTeams}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={status} />
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateProblem(p.id, { published: !p.published })}
                            title={p.published ? 'Unpublish' : 'Publish'}
                            className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 cursor-pointer"
                          >
                            {p.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-zinc-500" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => updateProblem(p.id, { isManuallyClosed: !p.isManuallyClosed })}
                            title={p.isManuallyClosed ? 'Reopen selections' : 'Close selections'}
                            className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 cursor-pointer"
                          >
                            {p.isManuallyClosed ? <Unlock className="w-3.5 h-3.5 text-emerald-400" /> : <Lock className="w-3.5 h-3.5 text-amber-400" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditProblem(p)}
                            title="Edit problem"
                            className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(p)}
                            title="Delete problem"
                            className="p-2 rounded-lg bg-zinc-900 hover:bg-red-950 border border-zinc-800 hover:border-red-500/40 text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: TEAMS */}
      {activeTab === 'teams' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={teamSearch}
                onChange={(e) => setTeamSearch(e.target.value)}
                placeholder="Search team name, leader, invite code, or problem ID..."
                className="input-field pl-10"
              />
            </div>
            <div className="flex gap-2">
              {['All', 'Confirmed', 'Pending'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setTeamFilter(st)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    teamFilter === st
                      ? 'bg-red-600/20 border-red-500/50 text-white'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="card-surface rounded-2xl border border-zinc-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-800 bg-[#0d0d11] text-[11px] uppercase tracking-wider text-zinc-400">
                    <th className="py-3.5 px-4">Team</th>
                    <th className="py-3.5 px-4">Invite Code</th>
                    <th className="py-3.5 px-4">Team Leader</th>
                    <th className="py-3.5 px-4">Members</th>
                    <th className="py-3.5 px-4">Selected Problem</th>
                    <th className="py-3.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70 text-sm">
                  {filteredTeams.map((t) => (
                    <tr key={t.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-white">{t.name}</p>
                        <p className="text-[11px] text-zinc-500 font-mono">{t.id}</p>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-red-400">{t.inviteCode}</td>
                      <td className="py-3.5 px-4">
                        <p className="text-xs font-medium text-white">{t.leaderName}</p>
                        <p className="text-[11px] text-zinc-500">{t.leaderEmail}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-zinc-300">{t.members.length} students</td>
                      <td className="py-3.5 px-4">
                        {t.selectedProblemId ? (
                          <span className="font-mono text-xs px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            {t.selectedProblemId}
                          </span>
                        ) : (
                          <span className="text-xs text-zinc-500">Not selected</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={t.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: ANNOUNCEMENTS */}
      {activeTab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handlePublishAnnouncement}
            className="lg:col-span-5 card-surface rounded-2xl p-6 border border-zinc-800 space-y-4 h-fit"
          >
            <h3 className="text-lg font-bold text-white">Publish Announcement</h3>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Title</label>
              <input
                type="text"
                value={annForm.title}
                onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                placeholder="e.g. Lunch Break & Mentor Check-in"
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Category</label>
                <select
                  value={annForm.category}
                  onChange={(e) => setAnnForm({ ...annForm, category: e.target.value })}
                  className="input-field"
                >
                  <option className="bg-zinc-900">Registration</option>
                  <option className="bg-zinc-900">Deadline</option>
                  <option className="bg-zinc-900">Schedule</option>
                  <option className="bg-zinc-900">Update</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Priority</label>
                <select
                  value={annForm.priority}
                  onChange={(e) => setAnnForm({ ...annForm, priority: e.target.value })}
                  className="input-field"
                >
                  <option value="normal" className="bg-zinc-900">Normal</option>
                  <option value="high" className="bg-zinc-900">Important</option>
                  <option value="urgent" className="bg-zinc-900">Urgent</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Message</label>
              <textarea
                rows={4}
                value={annForm.message}
                onChange={(e) => setAnnForm({ ...annForm, message: e.target.value })}
                placeholder="Write the update visible to all students..."
                className="input-field resize-none"
              />
            </div>
            <button type="submit" className="btn-primary w-full text-sm py-2.5">
              Publish Live Update
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {announcements.map((ann) => (
              <div
                key={ann.id}
                className="card-surface rounded-2xl p-5 border border-zinc-800 flex items-start justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={ann.priority} />
                    <span className="text-[11px] text-zinc-500">
                      {ann.published === false ? 'Draft' : formatTimestampIST(ann.createdAt ?? ann.date)}
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-white">{ann.title}</h4>
                  <p className="text-sm text-zinc-400 leading-relaxed">{ann.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteAnnouncement(ann.id)}
                  className="p-2 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-950/40 cursor-pointer"
                  title="Delete announcement"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: SETTINGS */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-2xl card-surface rounded-2xl p-6 border border-zinc-800 space-y-5"
        >
          <div>
            <h3 className="text-lg font-bold text-white">Portal Configuration</h3>
            <p className="text-xs text-zinc-400 mt-1">
              Update the external project submission portal URL and default team capacity.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              External Project Submission URL (Module 8)
            </label>
            <input
              type="url"
              value={submissionUrl}
              onChange={(e) => setSubmissionUrl(e.target.value)}
              placeholder="https://devpost.com"
              className="input-field"
            />
            <a
              href={submissionUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-red-400 hover:text-red-300 mt-1.5"
            >
              Test link in new tab <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Maximum Members Per Team
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[2, 3].map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setMaxTeamSizeSetting(size)}
                  className={`py-3 rounded-xl text-sm font-bold border transition-all cursor-pointer ${
                    maxTeamSizeSetting === size
                      ? 'bg-red-600/20 border-red-500 text-white'
                      : 'bg-[#0d0d11] border-zinc-800 text-zinc-400'
                  }`}
                >
                  {size} Members
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="btn-primary text-sm py-2.5 px-6">
            <CheckCircle2 className="w-4 h-4" />
            Save Settings
          </button>
        </form>
      )}

      {/* Add / Edit Problem Modal */}
      {problemModalOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setProblemModalOpen(false)}
        >
          <form
            onSubmit={handleSaveProblem}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto card-surface rounded-2xl p-6 border border-zinc-800 space-y-4 animate-scale-in"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-xl font-bold text-white">
                {editingProblemId ? `Edit Problem (${editingProblemId})` : 'Add New Problem Statement'}
              </h3>
              <button
                type="button"
                onClick={() => setProblemModalOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Problem ID</label>
                <input
                  type="text"
                  disabled={Boolean(editingProblemId)}
                  value={problemForm.id}
                  onChange={(e) => setProblemForm({ ...problemForm, id: e.target.value })}
                  placeholder="Auto (e.g. HP-09)"
                  className="input-field font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Category</label>
                <select
                  value={problemForm.category}
                  onChange={(e) => setProblemForm({ ...problemForm, category: e.target.value })}
                  className="input-field"
                >
                  {['AI & Healthcare', 'Smart Campus', 'FinTech & Security', 'GreenTech', 'EdTech', 'CivicTech'].map((c) => (
                    <option key={c} className="bg-zinc-900">{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Max Teams</label>
                <select
                  value={problemForm.maxTeams}
                  onChange={(e) => setProblemForm({ ...problemForm, maxTeams: Number(e.target.value) })}
                  className="input-field"
                >
                  <option value={2} className="bg-zinc-900">2 Teams</option>
                  <option value={3} className="bg-zinc-900">3 Teams</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Title</label>
              <input
                type="text"
                value={problemForm.title}
                onChange={(e) => setProblemForm({ ...problemForm, title: e.target.value })}
                placeholder="Enter problem statement title"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Description</label>
              <textarea
                rows={2}
                value={problemForm.description}
                onChange={(e) => setProblemForm({ ...problemForm, description: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Background</label>
              <textarea
                rows={2}
                value={problemForm.background}
                onChange={(e) => setProblemForm({ ...problemForm, background: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Expected Solution</label>
              <textarea
                rows={2}
                value={problemForm.expectedSolution}
                onChange={(e) => setProblemForm({ ...problemForm, expectedSolution: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Suggested Technologies (comma separated)
              </label>
              <input
                type="text"
                value={problemForm.technologies}
                onChange={(e) => setProblemForm({ ...problemForm, technologies: e.target.value })}
                placeholder="React, Python, Firebase, Tailwind CSS"
                className="input-field"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-zinc-800">
              <button type="button" onClick={() => setProblemModalOpen(false)} className="btn-secondary text-sm">
                Cancel
              </button>
              <button type="submit" className="btn-primary text-sm">
                {editingProblemId ? 'Save Changes' : 'Create Problem'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete safeguard confirmation */}
      <ConfirmModal
        open={Boolean(confirmDelete)}
        title="Delete Problem Statement?"
        message={
          confirmDelete?.registeredTeams > 0
            ? `"${confirmDelete?.title}" already has ${confirmDelete?.registeredTeams} registered team(s). Deletion is blocked to protect student selections — unpublish or close it instead.`
            : `Are you sure you want to permanently remove "${confirmDelete?.title}" (${confirmDelete?.id})?`
        }
        confirmLabel={confirmDelete?.registeredTeams > 0 ? 'Understood' : 'Delete Problem'}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete && confirmDelete.registeredTeams === 0) {
            deleteProblem(confirmDelete.id)
          }
          setConfirmDelete(null)
        }}
      />
    </div>
  )
}
