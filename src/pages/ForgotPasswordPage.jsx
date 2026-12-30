import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, ArrowLeft, CheckCircle2, Send, AlertCircle } from 'lucide-react'
import { useDemo } from '../context/DemoContext'
import { isValidKluEmail } from '../services/firestoreSchema'

export default function ForgotPasswordPage() {
  const { config, resetPassword } = useDemo()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!isValidKluEmail(email)) {
      setError(`Please enter a valid college email ending in ${config.allowedEmailDomain}.`)
      return
    }
    setSending(true)
    try {
      await resetPassword(email)
      setSent(true)
    } catch (err) {
      setError(err.message || 'Unable to send reset email.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-grid-pattern relative">
      <div className="absolute inset-0 bg-radial-red pointer-events-none" />

      <div className="relative w-full max-w-md card-surface rounded-2xl p-7 sm:p-8 border border-zinc-800 shadow-2xl animate-fade-in-up">
        {sent ? (
          <div className="text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6 text-emerald-400" />
            </div>
            <h1 className="text-2xl font-extrabold text-white">Check Your Inbox</h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              We sent a Firebase password reset link to <strong className="text-white">{email}</strong>.
            </p>
            <Link to="/login" className="btn-primary w-full py-3 text-sm mt-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Student Login
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white mb-4"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Student Login
              </Link>
              <h1 className="text-2xl font-extrabold text-white">Forgot Password?</h1>
              <p className="text-sm text-zinc-400 mt-1">
                Enter your official {config.allowedEmailDomain} email ID to receive a reset link.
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
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                  KLU College Email ID
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="99220040xxx@klu.ac.in"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <button type="submit" disabled={sending} className="btn-primary w-full py-3 text-sm">
                <Send className="w-4 h-4" />
                {sending ? 'Sending...' : 'Send Reset Link'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
