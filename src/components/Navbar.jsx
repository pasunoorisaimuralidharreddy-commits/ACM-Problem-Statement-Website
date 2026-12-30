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
    `inline-flex items-center gap-1.5 text-sm font-medium transition-colors px-3 py-2 rounded-lg border ${
      isActive
        ? 'text-white bg-[#0085CA]/15 border-[#0085CA]/45'
        : 'text-slate-300 hover:text-white hover:bg-white/5 border-transparent'
    }`

  const isStudent = currentUser?.role === 'student'

  return (
    <header className="sticky top-0 z-50 bg-[#060b14]/90 backdrop-blur-xl border-b border-[#1e2d4a]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link
          to={isStudent ? '/problems' : '/'}
          className="shrink-0"
          onClick={() => setMobileOpen(false)}
        >
          <BrandLogo size="md" subtitle="ACM KARE Student Chapter" />
        </Link>

        {/* STUDENT NAVIGATION — ONLY: Problem Statements, My Selection, Logout */}
        {isStudent ? (
          <>
            <nav className="hidden md:flex items-center gap-2">
              <NavLink to="/problems" className={navLinkClass}>
                <FileCode2 className="w-4 h-4 text-[#38bdf8]" />
                Problem Statements
              </NavLink>
              <NavLink to="/my-selection" className={navLinkClass}>
                <CheckCircle2 className={`w-4 h-4 ${mySelection ? 'text-emerald-400' : 'text-slate-500'}`} />
                My Selection
                {mySelection && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
                )}
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="ml-2 btn-secondary text-sm py-2 px-3.5"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </nav>

            <button
              type="button"
              className="md:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#131e33] border border-[#1e2d4a] cursor-pointer"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle student menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </>
        ) : (
          /* PUBLIC NAVIGATION */
          <>
            <nav className="hidden md:flex items-center gap-2">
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
              className="md:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#131e33] border border-[#1e2d4a] cursor-pointer"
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
        <div className="md:hidden border-t border-[#1e2d4a] bg-[#0b1220] px-4 py-4 space-y-2 animate-fade-in">
          {isStudent ? (
            <>
              <NavLink
                to="/problems"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                    isActive ? 'bg-[#0085CA]/15 text-white border border-[#0085CA]/40' : 'text-slate-300 hover:bg-[#131e33]'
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
                    isActive ? 'bg-[#0085CA]/15 text-white border border-[#0085CA]/40' : 'text-slate-300 hover:bg-[#131e33]'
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
                className="block px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-[#131e33]"
              >
                Home
              </NavLink>
              <NavLink
                to="/admin/login"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-[#131e33]"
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
