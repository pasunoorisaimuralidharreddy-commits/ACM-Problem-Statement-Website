import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Mail,
  Lock,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  ShieldCheck,
} from 'lucide-react'
import { useDemo } from '../context/DemoContext'
import { InlineSpinner } from '../components/LoadingScreen'
import BrandLogo from '../components/BrandLogo'

export default function AdminLoginPage() {
  const { loginAdmin, isProcessing } = useDemo()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!email.includes('@')) {
      setError('Enter an authorized administrator email address.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    const res = await loginAdmin(email, password)
    if (res?.success) {
      navigate('/admin', { replace: true })
    } else if (res?.error) {
      setError(res.error)
    }
  }

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12 bg-grid-pattern relative">
      <div className="absolute inset-0 bg-radial-acm pointer-events-none" />

      <div className="relative w-full max-w-md card-surface rounded-2xl p-7 sm:p-9 shadow-2xl animate-fade-in-up overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0085CA] via-[#38bdf8] to-[#0085CA]" />

        <div className="text-center mb-7 space-y-2.5 pt-1">
          <div className="flex justify-center">
            <BrandLogo size="md" showWordmark={false} />
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0085CA]/12 border border-[#38bdf8]/30 text-[10px] font-bold uppercase tracking-widest text-[#38bdf8]">
            <ShieldCheck className="w-3.5 h-3.5" />
            ACM KARE • Admin Portal
          </span>
          <h1 className="font-display text-2xl font-bold text-white">Administrator Login</h1>
          <p className="text-sm text-slate-400">
            Sign in with an authorized Firebase administrator account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl p-3 bg-red-500/12 border border-red-500/40 text-xs text-red-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Administrator Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@klu.ac.in"
                className="input-field pl-10"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter administrator password"
                className="input-field pl-10 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="text-slate-500 hover:text-slate-300 absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={isProcessing} className="btn-primary w-full py-3 text-sm mt-2">
            {isProcessing ? (
              <>
                <InlineSpinner size="sm" />
                Verifying...
              </>
            ) : (
              <>
                Sign In to Admin Portal
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 pt-4 border-t border-[#1b2a47] text-center text-xs text-slate-500">
          Student participant?{' '}
          <Link to="/login" className="text-[#38bdf8] hover:text-white font-semibold underline">
            Go to Student Login (@klu.ac.in)
          </Link>
        </p>
      </div>
    </div>
  )
}
