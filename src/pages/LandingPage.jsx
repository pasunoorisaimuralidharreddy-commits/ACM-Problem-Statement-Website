import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ShieldCheck, Lock, Zap, CheckCircle2 } from 'lucide-react'
import { useDemo } from '../context/DemoContext'
import BrandLogo from '../components/BrandLogo'

const STEPS = [
  {
    step: '01',
    icon: ShieldCheck,
    title: 'Verify KLU Identity',
    desc: 'Authenticate securely using your official @klu.ac.in Google workspace account.',
  },
  {
    step: '02',
    icon: Zap,
    title: 'Explore Live Tracks',
    desc: 'Browse enabled problem statements with real-time team capacity and slot counts.',
  },
  {
    step: '03',
    icon: Lock,
    title: 'Lock & Build',
    desc: 'Confirm your team’s challenge to reserve your slot immediately and start building.',
  },
]

export default function LandingPage() {
  const { config } = useDemo()

  return (
    <div className="relative overflow-x-clip">
      <section className="relative min-h-[calc(100vh-140px)] flex items-center py-16 sm:py-24 bg-grid-pattern">
        <div className="absolute inset-0 bg-radial-acm pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full space-y-16">
          {/* Hero */}
          <div className="max-w-3xl mx-auto text-center animate-fade-in-up">
            <div className="flex justify-center mb-6">
              <BrandLogo size="lg" showWordmark={false} />
            </div>

            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#0085CA]/12 border border-[#38bdf8]/30 text-[11px] font-semibold tracking-wider uppercase text-[#38bdf8] mb-6">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              ACM KARE Student Chapter • Kalasalingam Academy of Research and Education
            </div>

            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-white leading-[1.04]">
              Hack<span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0085CA] via-[#38bdf8] to-[#0ea5e9]">Portal</span>
            </h1>

            <p className="mt-4 text-xl sm:text-2xl font-semibold text-slate-200 tracking-tight">
              {config.tagline}
            </p>

            <p className="mt-5 text-base sm:text-lg text-slate-400 leading-relaxed max-w-2xl mx-auto">
              Sign in with your official{' '}
              <span className="text-white font-mono text-sm px-2 py-0.5 rounded-md bg-[#0b1220] border border-[#1b2a47]">
                {config.allowedEmailDomain}
              </span>{' '}
              college Google account to view available problem statements and lock in your challenge.
            </p>

            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link to="/login" className="btn-primary text-base py-3.5 px-8 w-full sm:w-auto">
                Student Login
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/admin/login" className="btn-secondary text-base py-3.5 px-7 w-full sm:w-auto">
                <ShieldCheck className="w-4 h-4 text-[#38bdf8]" />
                Admin Portal
              </Link>
            </div>
          </div>

          {/* 3-Step Workflow Strip */}
          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4 animate-fade-in-up">
            {STEPS.map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.step}
                  className="card-surface rounded-2xl p-5 flex items-start gap-4 relative overflow-hidden"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#0085CA]/15 border border-[#38bdf8]/30 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-[#38bdf8]" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#38bdf8]">
                        {item.step}
                      </span>
                      <h2 className="font-display text-sm font-bold text-white">
                        {item.title}
                      </h2>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed mt-1">
                      {item.desc}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
