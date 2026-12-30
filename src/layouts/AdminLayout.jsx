import React, { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  FileCode2,
  Users,
  Activity,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react'
import { useDemo } from '../context/DemoContext'
import BrandLogo from '../components/BrandLogo'

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/problems', label: 'Manage Problem Statements', icon: FileCode2 },
  { to: '/admin/students', label: 'Student List & Selections', icon: Users },
  { to: '/admin/monitoring', label: 'Selection Monitoring', icon: Activity },
]

export default function AdminLayout() {
  const { currentUser, logout } = useDemo()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/admin/login')
  }

  const adminInitial = (currentUser?.name || currentUser?.email || 'A').charAt(0).toUpperCase()

  const renderNavLinks = (closeOnClick = false) => (
    <div className="space-y-3">
      <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
        Navigation
      </p>
      <nav className="space-y-1">
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => closeOnClick && setSidebarOpen(false)}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all border ${
                  isActive
                    ? 'bg-[#0085CA]/18 text-white border-[#38bdf8]/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border-transparent'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0 text-[#38bdf8]" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          )
        })}
      </nav>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-[#04070e] overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-68 shrink-0 bg-[#060b14] border-r border-[#1b2a47] sticky top-0 h-screen">
        <div className="p-5 border-b border-[#1b2a47]">
          <BrandLogo size="sm" subtitle="ADMIN PORTAL" />
        </div>

        <div className="flex-1 overflow-y-auto p-4">{renderNavLinks(false)}</div>

        <div className="p-4 border-t border-[#1b2a47] space-y-3">
          <div className="px-3 py-2.5 rounded-xl bg-[#09101d] border border-[#1b2a47] flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#0085CA]/20 border border-[#38bdf8]/35 flex items-center justify-center text-xs font-bold text-[#38bdf8] shrink-0">
              {adminInitial}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                {currentUser?.name || 'Admin'}
              </p>
              <p className="text-[11px] text-slate-400 truncate font-mono">
                {currentUser?.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full btn-secondary text-sm py-2.5"
          >
            <LogOut className="w-4 h-4 text-slate-400" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-grid-pattern relative">
        <div className="absolute inset-x-0 top-0 h-64 bg-radial-acm pointer-events-none" />

        {/* Mobile Top Bar */}
        <div className="lg:hidden sticky top-0 z-40 h-14 px-4 bg-[#060b14]/95 backdrop-blur-xl border-b border-[#1b2a47] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#38bdf8]" />
            <span className="font-display font-bold text-white text-sm">ACM KARE Admin</span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="p-2 rounded-xl text-slate-300 border border-[#1b2a47] hover:bg-[#121d33] cursor-pointer"
            aria-label="Toggle admin menu"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Slide-down Drawer */}
        {sidebarOpen && (
          <div className="lg:hidden bg-[#060b14]/95 backdrop-blur-xl border-b border-[#1b2a47] p-4 space-y-3 animate-fade-in relative z-30">
            {renderNavLinks(true)}
            <button
              type="button"
              onClick={handleLogout}
              className="w-full btn-secondary text-sm py-2.5"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        )}

        <main className="relative flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
