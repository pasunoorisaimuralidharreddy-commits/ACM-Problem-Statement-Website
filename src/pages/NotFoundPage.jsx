import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, AlertOctagon } from 'lucide-react'

export default function NotFoundPage() {
  return (
    <div className="min-h-[72vh] flex items-center justify-center px-4 bg-saas-canvas">
      <div className="bg-white rounded-[30px] shadow-saas p-10 max-w-md w-full text-center animate-fade-in-up">
        <div className="w-16 h-16 rounded-full bg-[#FFC5C5]/60 border border-[#DF0404]/30 flex items-center justify-center mx-auto mb-5">
          <AlertOctagon className="w-8 h-8 text-[#DF0404]" />
        </div>
        <p className="font-mono text-xs font-semibold text-[#5932EA] tracking-widest">ERROR 404</p>
        <h1 className="text-3xl font-semibold text-black mt-2">Page Not Found</h1>
        <p className="text-sm text-[#7E7E7E] mt-2 leading-relaxed">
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
