import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, ShieldCheck } from 'lucide-react'
import { useDemo } from '../context/DemoContext'
import { InlineSpinner } from '../components/LoadingScreen'
import BrandLogo from '../components/BrandLogo'

function GoogleIcon() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  )
}

export default function LoginPage() {
  const { currentUser, mySelection, loginWithGoogle, isProcessing } = useDemo()
  const navigate = useNavigate()
  const [error, setError] = useState('')

  useEffect(() => {
    if (currentUser?.isActive) {
      if (currentUser.role === 'admin') {
        navigate('/admin', { replace: true })
      } else {
        navigate(mySelection ? '/my-selection' : '/problems', { replace: true })
      }
    }
  }, [currentUser, mySelection, navigate])

  const handleGoogleLogin = async () => {
    setError('')
    const res = await loginWithGoogle()
    if (res?.cancelled || res?.redirected) return
    if (res?.success && res?.redirectTo) {
      navigate(res.redirectTo, { replace: true })
    } else if (res?.error) {
      setError(res.error)
    }
  }

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12 bg-saas-canvas">
      <div className="w-full max-w-md bg-white rounded-[30px] p-8 sm:p-10 shadow-saas animate-fade-in-up">
        <div className="text-center mb-8 space-y-3">
          <div className="flex justify-center">
            <BrandLogo size="lg" showWordmark={false} />
          </div>

          <div>
            <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#5932EA] bg-[#EFEAFF] px-3 py-1 rounded-full">
              ACM KARE Student Chapter
            </span>
            <h1 className="text-2xl sm:text-3xl font-semibold text-black mt-3">
              Student Login
            </h1>
            <p className="text-xs text-[#9197B3] mt-1">
              Choose a Problem. Build a Solution.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {error && (
            <div className="rounded-xl p-3.5 bg-[#FFF0F0] border border-[#FFC5C5] text-xs text-[#DF0404] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            disabled={isProcessing}
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center gap-3 py-3.5 px-5 rounded-[12px] bg-[#5932EA] hover:bg-[#4925D4] text-white font-medium text-sm shadow-saas-sm transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isProcessing ? (
              <>
                <InlineSpinner size="sm" />
                Signing in with Google...
              </>
            ) : (
              <>
                <span className="w-7 h-7 rounded-lg bg-white flex items-center justify-center">
                  <GoogleIcon />
                </span>
                Sign in with Google
              </>
            )}
          </button>

          <div className="rounded-xl bg-[#F9FBFF] border border-[#E8ECF5] px-4 py-3 text-center">
            <p className="text-xs text-[#7E7E7E] leading-relaxed">
              Only official KLU college email accounts ending in{' '}
              <strong className="text-[#292D32] font-semibold">@klu.ac.in</strong> are permitted.
            </p>
          </div>
        </div>

        <div className="mt-7 pt-5 border-t border-[#EEEEEE] flex flex-col items-center gap-2 text-center">
          <p className="text-[11px] text-[#B5B7C0]">
            Kalasalingam Academy of Research and Education
          </p>
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5932EA] hover:underline"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Administrator Portal Login
          </Link>
        </div>
      </div>
    </div>
  )
}
