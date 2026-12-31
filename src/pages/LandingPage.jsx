import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Sparkles } from 'lucide-react'
import { useDemo } from '../context/DemoContext'
import BrandLogo from '../components/BrandLogo'

export default function LandingPage() {
  const { config } = useDemo()

  return (
    <div className="relative overflow-x-clip bg-saas-canvas">
      <section className="relative min-h-[calc(100vh-140px)] flex items-center py-14 sm:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          {/* Main Hero Card */}
          <div className="bg-white rounded-[30px] shadow-saas p-8 sm:p-12 lg:p-16 text-center animate-fade-in-up">
            <div className="flex justify-center mb-6">
              <BrandLogo size="lg" showWordmark={false} />
            </div>

            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#EFEAFF] text-xs font-medium text-[#5932EA] mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              ACM KARE Student Chapter • Kalasalingam Academy of Research and Education
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-black leading-[1.1]">
              Hack<span className="text-[#5932EA]">Portal</span>
            </h1>

            <p className="mt-4 text-lg sm:text-2xl font-semibold text-[#292D32]">
              {config.tagline}
            </p>

            <p className="mt-4 text-sm sm:text-base text-[#7E7E7E] leading-relaxed max-w-2xl mx-auto">
              Sign in with your official{' '}
              <span className="text-[#5932EA] font-semibold">{config.allowedEmailDomain}</span>{' '}
              college Google account.
            </p>

            <div className="mt-9 flex items-center justify-center">
              <Link
                to="/login"
                className="btn-primary text-sm sm:text-base py-3.5 px-8 w-full sm:w-auto"
              >
                Student Login
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
