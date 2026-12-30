import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ShieldCheck } from 'lucide-react'
import { useDemo } from '../context/DemoContext'
import BrandLogo from '../components/BrandLogo'

export default function LandingPage() {
  const { config } = useDemo()

  return (
    <div className="relative overflow-x-clip">
      <section className="relative min-h-[calc(100vh-140px)] flex items-center py-20 sm:py-28 bg-grid-pattern">
        <div className="absolute inset-0 bg-radial-acm pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="max-w-3xl mx-auto text-center animate-fade-in-up">
            {/* Official ACM KARE Logo */}
            <div className="flex justify-center mb-6">
              <BrandLogo size="lg" showWordmark={false} />
            </div>

            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0085CA]/12 border border-[#0085CA]/35 text-xs font-semibold text-[#38bdf8] mb-5">
              ACM KARE • ACM STUDENT CHAPTER • KALASALINGAM ACADEMY OF RESEARCH AND EDUCATION
            </div>

            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white leading-[1.06]">
              Hack<span className="text-[#0085CA]">Portal</span>
            </h1>

            <p className="mt-4 text-xl sm:text-2xl font-bold text-slate-200">
              {config.tagline}
            </p>

            <p className="mt-5 text-base sm:text-lg text-slate-400 leading-relaxed max-w-2xl mx-auto">
              Sign in with your official <span className="text-white font-semibold">{config.allowedEmailDomain}</span> college Google account to view available problem statements and lock in your challenge.
            </p>

            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link to="/login" className="btn-primary text-base py-3.5 px-7 w-full sm:w-auto">
                Student Login
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/admin/login" className="btn-secondary text-base py-3.5 px-7 w-full sm:w-auto">
                <ShieldCheck className="w-4 h-4 text-[#38bdf8]" />
                Admin Portal
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
