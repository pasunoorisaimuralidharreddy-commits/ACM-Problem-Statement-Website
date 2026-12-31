import React from 'react'
import { Link } from 'react-router-dom'
import { useDemo } from '../context/DemoContext'
import BrandLogo from './BrandLogo'

export default function Footer() {
  const { config } = useDemo()

  return (
    <footer className="bg-white border-t border-[#EEEEEE] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Link to="/" className="inline-block">
            <BrandLogo size="sm" subtitle="ACM STUDENT CHAPTER" />
          </Link>
          <p className="text-xs text-[#9197B3]">
            {config.tagline} • <strong className="text-[#292D32] font-semibold">ACM KARE Student Chapter</strong>
          </p>
        </div>

        <div className="mt-6 pt-5 border-t border-[#F0F0F0] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#B5B7C0]">
          <p>© {new Date().getFullYear()} ACM KARE Student Chapter • Kalasalingam Academy of Research and Education</p>
          <p>{config.coordinatorName}</p>
        </div>
      </div>
    </footer>
  )
}
