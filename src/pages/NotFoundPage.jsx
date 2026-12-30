import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, AlertOctagon } from 'lucide-react'

export default function NotFoundPage() {
  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center px-4 text-center bg-grid-pattern relative">
      <div className="absolute inset-0 bg-radial-acm pointer-events-none" />
      <div className="relative flex flex-col items-center">
        <div className="w-16 h-16 rounded-2xl bg-red-500/15 border border-red-500/35 flex items-center justify-center mb-5 shadow-lg shadow-red-950/30">
          <AlertOctagon className="w-8 h-8 text-red-400" />
        </div>
        <p className="font-mono text-xs font-bold tracking-widest uppercase text-red-400">
          ERROR 404
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-2">
          Page Not Found
        </h1>
        <p className="text-sm text-slate-400 mt-2 max-w-md">
          The page you&apos;re looking for doesn&apos;t exist or has moved. Let&apos;s get you back to HackPortal.
        </p>
        <Link to="/" className="btn-primary mt-6 text-sm">
          <ArrowLeft className="w-4 h-4" />
          Return to Home
        </Link>
      </div>
    </div>
  )
}
