import React, { useState } from 'react'
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom'
import {
  LayoutDashboard,
  FileCode2,
  Users,
  Activity,
  LogOut,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  Search,
} from 'lucide-react'
import { useDemo } from '../context/DemoContext'
import BrandLogo from '../components/BrandLogo'

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/problems', label: 'Problem Statements', icon: FileCode2 },
  { to: '/admin/students', label: 'Students', icon: Users },
  { to: '/admin/monitoring', label: 'Monitoring', icon: Activity },
]

function getInitials(name, email) {
  const source = (name || email || 'AD').trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return source.slice(0, 2).toUpperCase()
}

export default function AdminLayout() {
  const { currentUser, logout } = useDemo()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [globalSearch, setGlobalSearch] = useState('')
  const navigate = useNavigate()

  const firstName = (currentUser?.name || currentUser?.email?.split('@')[0] || 'Admin')
    .trim()
    .split(/\s+/)[0]

  const initials = getInitials(currentUser?.name, currentUser?.email)

  const handleLogout = () => {
    logout()
    setSidebarOpen(false)
    navigate('/admin/login')
  }

  const renderNavLinks = (closeOnClick = false) => (
    <nav className="space-y-2">
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => closeOnClick && setSidebarOpen(false)}
            className={({ isActive }) =>
              `group flex items-center justify-between gap-3 px-3.5 py-3 rounded-[8px] text-sm font-medium transition-all ${
                isActive
                  ? 'bg-[#5932EA] text-white shadow-sm'
                  : 'text-[#9197B3] hover:text-[#5932EA] hover:bg-[#F9FBFF]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      isActive ? 'text-white' : 'text-[#9197B3] group-hover:text-[#5932EA]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                <ChevronRight
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-white' : 'text-[#9197B3] group-hover:text-[#5932EA]'
                  }`}
                />
              </>
            )}
          </NavLink>
        )
      })}
    </nav>
  )

  return (
    <div className="min-h-screen flex bg-[#FAFBFF] overflow-x-hidden">
      {/* Desktop White Floating Sidebar (matches reference layout) */}
      <aside className="hidden lg:flex lg:flex-col w-[272px] xl:w-[292px] shrink-0 bg-white shadow-saas sticky top-0 h-screen z-30">
        <div className="px-7 pt-8 pb-6">
          <Link to="/admin">
            <BrandLogo size="sm" subtitle="ADMIN PORTAL" version="v.01" />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-2">{renderNavLinks(false)}</div>

        {/* Bottom Profile Row (mirrors "Evano / Project Manager v") */}
        <div className="px-6 pb-7 pt-2 relative">
          <button
            type="button"
            onClick={() => setProfileMenuOpen((prev) => !prev)}
            className="w-full flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-[#F9FBFF] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              {currentUser?.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt={currentUser?.name || 'Admin'}
                  className="w-10 h-10 rounded-full object-cover shrink-0 border border-[#EEEEEE]"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-[#EFEAFF] text-[#5932EA] font-semibold text-sm flex items-center justify-center shrink-0">
                  {initials}
                </div>
              )}
              <div className="min-w-0 text-left">
                <p className="text-sm font-medium text-black truncate">
                  {currentUser?.name || 'Admin'}
                </p>
                <p className="text-xs text-[#757575] truncate">Portal Administrator</p>
              </div>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-[#757575] shrink-0 transition-transform ${
                profileMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {profileMenuOpen && (
            <div className="absolute bottom-20 left-6 right-6 bg-white rounded-2xl border border-[#EEEEEE] shadow-saas p-3 space-y-2 animate-scale-in z-40">
              <div className="px-2 py-1 border-b border-[#F0F0F0]">
                <p className="text-xs font-medium text-black truncate">
                  {currentUser?.name || 'Admin'}
                </p>
                <p className="text-[11px] text-[#9197B3] truncate">{currentUser?.email}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-[#DF0404] hover:bg-[#FFF0F0] transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <div className="lg:hidden sticky top-0 z-40 h-16 px-4 bg-white/95 backdrop-blur-md border-b border-[#EEEEEE] flex items-center justify-between shadow-xs">
          <BrandLogo size="sm" subtitle="ADMIN PORTAL" version="v.01" />
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="p-2 rounded-[10px] text-[#292D32] border border-[#EEEEEE] hover:bg-[#F9FBFF] cursor-pointer"
            aria-label="Toggle admin menu"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Slide-down Drawer */}
        {sidebarOpen && (
          <div className="lg:hidden bg-white border-b border-[#EEEEEE] px-5 py-4 space-y-4 animate-fade-in shadow-md">
            {renderNavLinks(true)}
            <div className="pt-3 border-t border-[#F0F0F0] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-black truncate">
                  {currentUser?.name || 'Admin'}
                </p>
                <p className="text-xs text-[#9197B3] truncate">{currentUser?.email}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-danger-soft text-xs py-2 px-3.5 shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 px-4 sm:px-8 lg:px-10 py-7 sm:py-9 max-w-[1340px] w-full mx-auto space-y-7">
          {/* Reference Top Greeting Row ("Hello Evano 👋," + Search) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h1 className="text-xl sm:text-2xl font-medium text-black">
              Hello {firstName} <span aria-hidden="true">👋</span>,
            </h1>

            <div className="relative w-full sm:w-[240px]">
              <Search className="w-4 h-4 text-[#7E7E7E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search"
                className="w-full bg-white rounded-[12px] shadow-saas-sm pl-10 pr-4 py-2.5 text-sm text-[#292D32] placeholder:text-[#B5B7C0] border border-transparent focus:border-[#5932EA]/35 outline-none transition-all"
              />
            </div>
          </div>

          <Outlet context={{ globalSearch, setGlobalSearch }} />
        </main>
      </div>
    </div>
  )
}
