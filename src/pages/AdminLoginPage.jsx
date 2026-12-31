import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Mail,
  Lock,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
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
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12 bg-saas-canvas">
      <div className="w-full max-w-md bg-white rounded-[30px] p-8 sm:p-10 shadow-saas animate-fade-in-up">
        <div className="text-center mb-7 space-y-2.5">
          <div className="flex justify-center">
            <BrandLogo size="md" showWordmark={false} />
          </div>
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#5932EA] bg-[#EFEAFF] px-3 py-1 rounded-full">
            ACM KARE • Admin Portal
          </span>
          <h1 className="text-2xl font-semibold text-black pt-1">Administrator Login</h1>
          <p className="text-xs text-[#9197B3]">
            Sign in with an authorized Firebase administrator account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl p-3.5 bg-[#FFF0F0] border border-[#FFC5C5] text-xs text-[#DF0404] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#292D32] mb-1.5">
              Administrator Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#9197B3] absolute left-3.5 top-1/2 -translate-y-1/2" />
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
            <label className="block text-xs font-medium text-[#292D32] mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9197B3] absolute left-3.5 top-1/2 -translate-y-1/2" />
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
                className="text-[#9197B3] hover:text-black absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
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

        <p className="mt-6 pt-5 border-t border-[#EEEEEE] text-center text-xs text-[#9197B3]">
          Student participant?{' '}
          <Link to="/login" className="text-[#5932EA] hover:underline font-medium">
            Go to Student Login (@klu.ac.in)
          </Link>
        </p>
      </div>
    </div>
  )
}
