import React from 'react'
import { Link } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import BrandLogo from './BrandLogo'

export default function Footer() {
  const { config } = useDemo()

  return (
    <footer className="bg-[#04070e] border-t border-[#1b2a47]/80 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Link to="/" className="inline-block">
            <BrandLogo size="sm" subtitle="ACM STUDENT CHAPTER" />
          </Link>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#38bdf8]" />
            <span>
              {config.tagline} • <strong className="text-slate-200">ACM KARE Student Chapter</strong>
            </span>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-[#1b2a47]/60 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} ACM KARE Student Chapter • Kalasalingam Academy of Research and Education</p>
          <p className="font-mono text-[11px] text-slate-400">{config.coordinatorName}</p>
        </div>
      </div>
    </footer>
  )
}
