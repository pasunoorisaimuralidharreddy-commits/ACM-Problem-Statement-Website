import React, { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Menu,
  X,
  LogOut,
  ShieldCheck,
  FileCode2,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react'
import { useDemo } from '../context/DemoContext'
import BrandLogo from './BrandLogo'

export default function Navbar() {
  const { currentUser, logout, mySelection } = useDemo()
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    setMobileOpen(false)
    navigate('/login')
  }

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-2 text-sm font-medium transition-all px-3.5 py-2 rounded-xl border ${
      isActive
        ? 'text-white bg-[#0085CA]/18 border-[#38bdf8]/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
        : 'text-slate-300 hover:text-white hover:bg-white/[0.04] border-transparent'
    }`

  const isStudent = currentUser?.role === 'student'

  return (
    <header className="sticky top-0 z-50 bg-[#04070e]/85 backdrop-blur-xl border-b border-[#1b2a47]/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link
          to={isStudent ? '/problems' : '/'}
          className="shrink-0 focus:outline-none"
          onClick={() => setMobileOpen(false)}
        >
          <BrandLogo size="md" subtitle="ACM KARE Student Chapter" />
        </Link>

        {/* STUDENT NAVIGATION — ONLY: Problem Statements, My Selection, Logout */}
        {isStudent ? (
          <>
            <nav className="hidden md:flex items-center gap-1.5">
              <NavLink to="/problems" className={navLinkClass}>
                <FileCode2 className="w-4 h-4 text-[#38bdf8]" />
                Problem Statements
              </NavLink>
              <NavLink to="/my-selection" className={navLinkClass}>
                <CheckCircle2 className={`w-4 h-4 ${mySelection ? 'text-emerald-400' : 'text-slate-500'}`} />
                My Selection
                {mySelection && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" aria-hidden="true" />
                )}
              </NavLink>
              <div className="w-px h-5 bg-[#1b2a47] mx-1.5" aria-hidden="true" />
              <button
                type="button"
                onClick={handleLogout}
                className="btn-secondary text-sm py-2 px-3.5"
              >
                <LogOut className="w-4 h-4 text-slate-400" />
                Logout
              </button>
            </nav>

            <button
              type="button"
              className="md:hidden p-2 rounded-xl text-slate-300 hover:text-white hover:bg-[#121d33] border border-[#1b2a47] cursor-pointer"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle student menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </>
        ) : (
          /* PUBLIC NAVIGATION */
          <>
            <nav className="hidden md:flex items-center gap-1.5">
              <NavLink to="/" end className={navLinkClass}>
                Home
              </NavLink>
              <NavLink to="/admin/login" className={navLinkClass}>
                <ShieldCheck className="w-4 h-4 text-[#38bdf8]" />
                Admin Portal
              </NavLink>
            </nav>

            <div className="hidden md:flex items-center gap-2.5 shrink-0">
              <Link to="/login" className="btn-primary text-sm py-2 px-4">
                Student Login
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <button
              type="button"
              className="md:hidden p-2 rounded-xl text-slate-300 hover:text-white hover:bg-[#121d33] border border-[#1b2a47] cursor-pointer"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </>
        )}
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#1b2a47] bg-[#060b14]/95 backdrop-blur-xl px-4 py-4 space-y-2 animate-fade-in">
          {isStudent ? (
            <>
              <NavLink
                to="/problems"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                    isActive
                      ? 'bg-[#0085CA]/18 text-white border border-[#38bdf8]/40'
                      : 'text-slate-300 hover:bg-[#121d33]'
                  }`
                }
              >
                <FileCode2 className="w-4 h-4 text-[#38bdf8]" />
                Problem Statements
              </NavLink>
              <NavLink
                to="/my-selection"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                    isActive
                      ? 'bg-[#0085CA]/18 text-white border border-[#38bdf8]/40'
                      : 'text-slate-300 hover:bg-[#121d33]'
                  }`
                }
              >
                <CheckCircle2 className={`w-4 h-4 ${mySelection ? 'text-emerald-400' : 'text-slate-500'}`} />
                My Selection
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full btn-secondary text-sm py-2.5 mt-2"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/"
                end
                onClick={() => setMobileOpen(false)}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-[#121d33]"
              >
                Home
              </NavLink>
              <NavLink
                to="/admin/login"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-[#121d33]"
              >
                <ShieldCheck className="w-4 h-4 text-[#38bdf8]" />
                Admin Portal
              </NavLink>
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="btn-primary w-full text-sm py-2.5 mt-2"
              >
                Student Login
                <ArrowRight className="w-4 h-4" />
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  )
}
