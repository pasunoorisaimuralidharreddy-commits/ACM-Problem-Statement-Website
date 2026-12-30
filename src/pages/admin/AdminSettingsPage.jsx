import React, { useState } from 'react'
import { CheckCircle2, ExternalLink, ShieldCheck, UploadCloud } from 'lucide-react'
import { useDemo } from '../../context/DemoContext'
import { COLLECTIONS } from '../../services/firestoreSchema'
import { InlineSpinner } from '../../components/LoadingScreen'

export default function AdminSettingsPage() {
  const { config, updateConfig, seedSampleProblems, problemStatements, isProcessing } = useDemo()

  const [submissionUrl, setSubmissionUrl] = useState(config.defaultSubmissionUrl)
  const [defaultCapacity, setDefaultCapacity] = useState(config.defaultMaxCapacity)
  const [contactEmail, setContactEmail] = useState(config.contactEmail)

  const handleSave = (e) => {
    e.preventDefault()
    updateConfig({
      defaultSubmissionUrl: submissionUrl.trim() || config.defaultSubmissionUrl,
      defaultMaxCapacity: Number(defaultCapacity) === 2 ? 2 : 3,
      contactEmail: contactEmail.trim() || config.contactEmail,
    })
  }

  return (
    <div className="space-y-6 max-w-3xl animate-fade-in">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-red-400">
          Configuration
        </span>
        <h1 className="text-3xl font-extrabold text-white mt-1">Portal Settings</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Configure defaults for problem statement capacity, submission URL, and Cloud Firestore.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="card-surface rounded-2xl p-6 border border-zinc-800 space-y-5"
      >
        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
            Default External Project Submission URL
          </label>
          <input
            type="url"
            value={submissionUrl}
            onChange={(e) => setSubmissionUrl(e.target.value)}
            className="input-field"
          />
          <a
            href={submissionUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[11px] text-red-400 hover:text-red-300 mt-1.5"
          >
            Test URL in new tab <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
            Default Maximum Team Capacity
          </label>
          <div className="grid grid-cols-2 gap-3">
            {[2, 3].map((cap) => (
              <button
                key={cap}
                type="button"
                onClick={() => setDefaultCapacity(cap)}
                className={`py-3 rounded-xl text-sm font-bold border transition-all cursor-pointer ${
                  defaultCapacity === cap
                    ? 'bg-red-600/20 border-red-500 text-white'
                    : 'bg-[#0d0d11] border-zinc-800 text-zinc-400'
                }`}
              >
                {cap} Teams / Selections
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
            Allowed College Email Domain (Read-Only)
          </label>
          <input
            type="text"
            disabled
            value={config.allowedEmailDomain}
            className="input-field font-mono opacity-75 cursor-not-allowed"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
            Organizer Support Email
          </label>
          <input
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            className="input-field"
          />
        </div>

        <button type="submit" className="btn-primary text-sm py-2.5 px-6">
          <CheckCircle2 className="w-4 h-4" />
          Save Settings to Firestore
        </button>
      </form>

      {/* Live Firestore Seed Card */}
      <div className="card-surface rounded-2xl p-6 border border-zinc-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Cloud Firestore Connected (hackportel-59487)
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Active collections: {Object.values(COLLECTIONS).join(', ')}. Currently storing{' '}
              <strong className="text-white">{problemStatements.length}</strong> problem statement(s).
            </p>
          </div>
          {problemStatements.length === 0 && (
            <button
              type="button"
              disabled={isProcessing}
              onClick={seedSampleProblems}
              className="btn-secondary text-xs py-2.5 px-4"
            >
              {isProcessing ? <InlineSpinner size="sm" /> : <UploadCloud className="w-4 h-4 text-red-400" />}
              Upload Sample Problems to Firestore
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
