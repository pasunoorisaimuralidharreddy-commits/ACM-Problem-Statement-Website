import React, { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Menu,
  X,
  LogOut,
  ShieldCheck,
  FileCode2,
  CheckCircle2,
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
    `inline-flex items-center gap-2 text-sm font-medium transition-all px-4 py-2 rounded-[8px] ${
      isActive
        ? 'bg-[#5932EA] text-white shadow-sm'
        : 'text-[#9197B3] hover:text-[#5932EA] hover:bg-[#F9FBFF]'
    }`

  const isStudent = currentUser?.role === 'student'

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#F0F0F0] shadow-saas-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-4">
        <Link
          to={isStudent ? '/problems' : '/'}
          className="shrink-0"
          onClick={() => setMobileOpen(false)}
        >
          <BrandLogo size="sm" subtitle="ACM KARE Student Chapter" />
        </Link>

        {/* STUDENT NAVIGATION — ONLY: Problem Statements, My Selection, Logout */}
        {isStudent ? (
          <>
            <nav className="hidden md:flex items-center gap-2">
              <NavLink to="/problems" className={navLinkClass}>
                <FileCode2 className="w-4 h-4" />
                Problem Statements
              </NavLink>
              <NavLink to="/my-selection" className={navLinkClass}>
                <CheckCircle2 className="w-4 h-4" />
                My Selection
                {mySelection && (
                  <span className="w-2 h-2 rounded-full bg-[#16C098]" aria-hidden="true" />
                )}
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="ml-2 btn-secondary text-sm py-2 px-4"
              >
                <LogOut className="w-4 h-4 text-[#9197B3]" />
                Logout
              </button>
            </nav>

            <button
              type="button"
              className="md:hidden p-2 rounded-[10px] text-[#292D32] hover:bg-[#F9FBFF] border border-[#EEEEEE] cursor-pointer"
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
                <ShieldCheck className="w-4 h-4" />
                Admin Portal
              </NavLink>
            </nav>

            <button
              type="button"
              className="md:hidden p-2 rounded-[10px] text-[#292D32] hover:bg-[#F9FBFF] border border-[#EEEEEE] cursor-pointer"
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
        <div className="md:hidden border-t border-[#EEEEEE] bg-white px-4 py-4 space-y-2 animate-fade-in shadow-lg">
          {isStudent ? (
            <>
              <NavLink
                to="/problems"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-4 py-2.5 rounded-[10px] text-sm font-medium ${
                    isActive ? 'bg-[#5932EA] text-white' : 'text-[#9197B3] hover:bg-[#F9FBFF]'
                  }`
                }
              >
                <FileCode2 className="w-4 h-4" />
                Problem Statements
              </NavLink>
              <NavLink
                to="/my-selection"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-4 py-2.5 rounded-[10px] text-sm font-medium ${
                    isActive ? 'bg-[#5932EA] text-white' : 'text-[#9197B3] hover:bg-[#F9FBFF]'
                  }`
                }
              >
                <CheckCircle2 className="w-4 h-4" />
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
                className={({ isActive }) =>
                  `block px-4 py-2.5 rounded-[10px] text-sm font-medium ${
                    isActive ? 'bg-[#5932EA] text-white' : 'text-[#292D32] hover:bg-[#F9FBFF]'
                  }`
                }
              >
                Home
              </NavLink>
              <NavLink
                to="/admin/login"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-4 py-2.5 rounded-[10px] text-sm font-medium ${
                    isActive ? 'bg-[#5932EA] text-white' : 'text-[#292D32] hover:bg-[#F9FBFF]'
                  }`
                }
              >
                <ShieldCheck className="w-4 h-4" />
                Admin Portal
              </NavLink>
            </>
          )}
        </div>
      )}
    </header>
  )
}
