import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  Crown,
  Copy,
  Check,
  Plus,
  KeyRound,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Megaphone,
  AlertTriangle,
  Sparkles,
  FileCode2,
  MailCheck,
} from 'lucide-react'
import { useDemo } from '../context/DemoContext'
import StatusBadge from '../components/StatusBadge'
import { formatTimestampIST } from '../utils/formatTimestamp'

export default function StudentDashboardPage() {
  const {
    currentUser,
    currentTeam,
    selectedProblem,
    announcements,
    config,
    createTeam,
    joinTeamByCode,
    verifyDemoEmail,
    addToast,
  } = useDemo()

  const [newTeamName, setNewTeamName] = useState('')
  const [inviteCodeInput, setInviteCodeInput] = useState('')
  const [copiedCode, setCopiedCode] = useState(false)

  const isLeader = currentTeam && currentUser && currentTeam.leaderId === currentUser.id

  const handleCreateTeam = (e) => {
    e.preventDefault()
    const res = createTeam(newTeamName)
    if (res?.success) setNewTeamName('')
  }

  const handleJoinTeam = (e) => {
    e.preventDefault()
    const res = joinTeamByCode(inviteCodeInput)
    if (res?.success) setInviteCodeInput('')
  }

  const handleCopyCode = () => {
    if (!currentTeam?.inviteCode) return
    navigator.clipboard?.writeText(currentTeam.inviteCode)
    setCopiedCode(true)
    addToast(`Copied invitation code ${currentTeam.inviteCode}!`, 'success', 'Copied')
    setTimeout(() => setCopiedCode(false), 2000)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-fade-in">
      {/* Header Welcome */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-red-400">
            Student Workspace
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white mt-1">
            Welcome, {currentUser?.name}
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            {currentUser?.email} • Department of {currentUser?.department || 'CSE'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {currentUser?.emailVerified ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/12 border border-emerald-500/35 text-emerald-300">
              <MailCheck className="w-3.5 h-3.5" />
              Email Verified
            </span>
          ) : (
            <button
              type="button"
              onClick={verifyDemoEmail}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-500/15 border border-amber-500/35 text-amber-300 hover:bg-amber-500/25 cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Click to Simulate Email Verification
            </button>
          )}
          <Link to="/problems" className="btn-primary text-sm py-2 px-4">
            Browse Problems
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Unverified email warning */}
      {!currentUser?.emailVerified && (
        <div className="rounded-2xl p-4 bg-amber-950/20 border border-amber-500/35 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-200">Email verification pending</p>
              <p className="text-xs text-zinc-300 mt-0.5">
                In Stage 4, you will click a real Firebase link sent to your email. For this
                preview, click the button to mark your email verified.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={verifyDemoEmail}
            className="btn-secondary text-xs py-2 px-4 border-amber-500/40"
          >
            Verify Now (Preview)
          </button>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Selected Problem + Team Management */}
        <div className="lg:col-span-8 space-y-6">
          {/* Selected Problem Card (Module 6 & 8) */}
          <div className="card-surface rounded-2xl p-6 border border-zinc-800 relative overflow-hidden">
            {selectedProblem ? (
              <>
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400 uppercase tracking-wider">
                        <CheckCircle2 className="w-4 h-4" />
                        Problem Locked &amp; Confirmed
                      </span>
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300">
                        {selectedProblem.id}
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                      {selectedProblem.title}
                    </h2>
                    <p className="text-xs text-zinc-400">
                      Category: <span className="text-zinc-200">{selectedProblem.category}</span> •
                      Selected on <span className="text-zinc-200">{formatTimestampIST(currentTeam?.selectedAt ?? currentTeam?.createdAt)}</span>
                    </p>
                  </div>
                  <StatusBadge status="Confirmed" />
                </div>

                <p className="mt-4 text-sm text-zinc-300 leading-relaxed">
                  {selectedProblem.description}
                </p>

                <div className="mt-5 pt-5 border-t border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-zinc-200">Ready to submit your build?</p>
                    <p className="text-[11px] text-zinc-500">
                      Opens the official external submission website configured by the admin.
                    </p>
                  </div>
                  <a
                    href={config.submissionPortalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary text-sm py-3 px-6 shrink-0"
                  >
                    Submit Your Project
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-red-600/15 border border-red-500/35 flex items-center justify-center shrink-0">
                    <FileCode2 className="w-6 h-6 text-red-400" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">
                      No Problem Statement Selected Yet
                    </h2>
                    <p className="text-sm text-zinc-400 mt-1 max-w-md">
                      {currentTeam
                        ? isLeader
                          ? 'As team leader, browse available problem statements and lock one in before slots fill up!'
                          : `Wait for your team leader (${currentTeam.leaderName}) to select your team's challenge.`
                        : 'Create or join a team below first, then pick your challenge together.'}
                    </p>
                  </div>
                </div>
                <Link to="/problems" className="btn-primary text-sm shrink-0">
                  Choose a Problem
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </div>

          {/* TEAM MANAGEMENT (Module 3) */}
          {currentTeam ? (
            <div className="card-surface rounded-2xl p-6 border border-zinc-800 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Your Team
                    </span>
                    <StatusBadge status={currentTeam.status} />
                  </div>
                  <h2 className="text-2xl font-extrabold text-white mt-1">{currentTeam.name}</h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {currentTeam.members.length} / {config.maxTeamSize} members • Min{' '}
                    {config.minTeamSize} required
                  </p>
                </div>

                {/* Invite Code Box */}
                <div className="bg-[#0d0d11] rounded-xl p-3 border border-zinc-800 flex items-center gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                      Invitation Code
                    </p>
                    <p className="font-mono text-base font-bold text-red-400 tracking-wider">
                      {currentTeam.inviteCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 cursor-pointer"
                    title="Copy invitation code"
                  >
                    {copiedCode ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Members list */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-red-500" />
                  Team Members
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentTeam.members.map((member) => (
                    <div
                      key={member.id}
                      className="rounded-xl p-3.5 bg-[#0d0d11] border border-zinc-800 flex items-center gap-3"
                    >
                      <div className="w-10 h-10 rounded-full bg-red-600/20 border border-red-500/35 flex items-center justify-center font-bold text-red-300 shrink-0">
                        {member.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-semibold text-white truncate">{member.name}</p>
                          {member.role === 'Leader' && (
                            <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-zinc-500 truncate">{member.email}</p>
                        <p className="text-[10px] text-zinc-400 mt-0.5">
                          {member.role} • {member.department || 'CSE'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {currentTeam.members.length < config.maxTeamSize && (
                <div className="rounded-xl p-3.5 bg-zinc-900/70 border border-dashed border-zinc-700 text-xs text-zinc-400 flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-red-400 shrink-0" />
                  <span>
                    Share code <strong className="font-mono text-white">{currentTeam.inviteCode}</strong>{' '}
                    with {config.maxTeamSize - currentTeam.members.length} more student(s) so they
                    can join your team.
                  </span>
                </div>
              )}
            </div>
          ) : (
            /* Create or Join Team UI */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Create Team */}
              <form
                onSubmit={handleCreateTeam}
                className="card-surface rounded-2xl p-6 border border-zinc-800 space-y-4"
              >
                <div className="w-10 h-10 rounded-xl bg-red-600/15 border border-red-500/35 flex items-center justify-center">
                  <Plus className="w-5 h-5 text-red-400" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Create a New Team</h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Become the team leader and get an invitation code for 1–2 classmates.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Unique Team Name
                  </label>
                  <input
                    type="text"
                    value={newTeamName}
                    onChange={(e) => setNewTeamName(e.target.value)}
                    placeholder="e.g. Crimson Coders"
                    className="input-field"
                  />
                </div>
                <button type="submit" className="btn-primary w-full text-sm py-2.5">
                  Create Team
                </button>
              </form>

              {/* Join Team */}
              <form
                onSubmit={handleJoinTeam}
                className="card-surface rounded-2xl p-6 border border-zinc-800 space-y-4"
              >
                <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center">
                  <KeyRound className="w-5 h-5 text-zinc-200" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Join With Invite Code</h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Already invited by a friend? Enter their code below (max {config.maxTeamSize}{' '}
                    members).
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Invitation Code
                  </label>
                  <input
                    type="text"
                    value={inviteCodeInput}
                    onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                    placeholder="e.g. RB-2026"
                    className="input-field font-mono tracking-wider uppercase"
                  />
                </div>
                <button type="submit" className="btn-secondary w-full text-sm py-2.5">
                  Join Team
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Right Column: Live Announcements */}
        <div className="lg:col-span-4 space-y-4">
          <div className="card-surface rounded-2xl p-5 border border-zinc-800">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white inline-flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-red-500" />
                Live Announcements
              </h2>
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            </div>

            <div className="space-y-3">
              {announcements.map((ann) => (
                <div
                  key={ann.id}
                  className="rounded-xl p-3.5 bg-[#0d0d11] border border-zinc-800/90 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={ann.priority} />
                    <span className="text-[10px] text-zinc-500">
                      {ann.published === false ? 'Draft' : formatTimestampIST(ann.createdAt ?? ann.date)}
                    </span>
                  </div>
                  <h3 className="text-xs font-bold text-white leading-snug">{ann.title}</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">{ann.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
