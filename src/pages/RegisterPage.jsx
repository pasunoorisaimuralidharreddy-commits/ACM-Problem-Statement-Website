import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { User, Mail, Lock, Building2, ArrowRight, Eye, EyeOff, CheckCircle2 } from 'lucide-react'
import { useDemo } from '../context/DemoContext'

const DEPARTMENTS = ['CSE', 'IT', 'AI & DS', 'ECE', 'EEE', 'MECH', 'Civil', 'CyberSec', 'BioTech', 'Other']

export default function RegisterPage() {
  const { registerStudent } = useDemo()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [department, setDepartment] = useState('CSE')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const passwordStrength =
    password.length >= 10 ? 3 : password.length >= 8 ? 2 : password.length >= 6 ? 1 : 0

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    if (name.trim().length < 2) {
      setError('Please enter your full name.')
      return
    }
    if (!email.includes('@')) {
      setError('Please enter a valid college email address.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter them.')
      return
    }

    registerStudent({ name, email, department })
    navigate('/dashboard')
  }

  return (
    <div className="min-h-[84vh] flex items-center justify-center px-4 py-12 bg-grid-pattern relative">
      <div className="absolute inset-0 bg-radial-red pointer-events-none" />

      <div className="relative w-full max-w-lg card-surface rounded-2xl p-7 sm:p-8 border border-zinc-800 shadow-2xl animate-fade-in-up">
        <div className="text-center mb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Student Registration</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Create your HackPortal account to join a team and build a solution.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl p-3 bg-red-500/12 border border-red-500/40 text-xs text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="input-field pl-10"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Department</label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="input-field pl-10 appearance-none cursor-pointer"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept} className="bg-zinc-900">
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              College Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@college.edu"
                className="input-field pl-10"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="input-field pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-zinc-500 hover:text-zinc-300 absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="input-field pl-10"
                />
              </div>
            </div>
          </div>

          {/* Password strength bar */}
          {password && (
            <div className="space-y-1.5">
              <div className="grid grid-cols-3 gap-1.5">
                {[1, 2, 3].map((lvl) => (
                  <div
                    key={lvl}
                    className={`h-1.5 rounded-full transition-colors ${
                      passwordStrength >= lvl
                        ? lvl === 1
                          ? 'bg-red-500'
                          : lvl === 2
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                        : 'bg-zinc-800'
                    }`}
                  />
                ))}
              </div>
              <p className="text-[11px] text-zinc-400">
                Strength:{' '}
                <span className="text-zinc-200 font-medium">
                  {passwordStrength === 3 ? 'Strong' : passwordStrength === 2 ? 'Good' : 'Weak'}
                </span>
              </p>
            </div>
          )}

          <div className="rounded-xl p-3 bg-zinc-900/90 border border-zinc-800 flex items-start gap-2.5 text-xs text-zinc-400">
            <CheckCircle2 className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <span>
              In Stage 4, registering will automatically send a real Firebase email verification
              link to your college inbox.
            </span>
          </div>

          <button type="submit" className="btn-primary w-full py-3 text-sm mt-2">
            Create Student Account
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-zinc-400">
          Already have an account?{' '}
          <Link to="/login" className="text-red-400 hover:text-red-300 font-semibold">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  )
}
