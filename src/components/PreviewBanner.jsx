import React from 'react'
import { AlertTriangle } from 'lucide-react'
import { useDemo } from '../context/DemoContext'

export default function PreviewBanner() {
  const { firestoreError } = useDemo()

  if (!firestoreError) return null

  return (
    <div className="bg-[#FFF8E6] border-b border-[#F2D28B] text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center gap-2 text-[#855800]">
        <AlertTriangle className="w-4 h-4 text-[#D99000] shrink-0" />
        <span>
          <strong>Firebase Notice:</strong> {firestoreError}
        </span>
      </div>
    </div>
  )
}
