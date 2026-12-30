import React from 'react'
import { Megaphone, Calendar } from 'lucide-react'
import { useDemo } from '../context/DemoContext'
import StatusBadge from '../components/StatusBadge'
import { formatTimestampIST } from '../utils/formatTimestamp'

export default function AnnouncementsPage() {
  const { publishedAnnouncements } = useDemo()

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fade-in space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Announcements</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Official updates, schedules, and important deadlines from HackPortal organizers.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-red-600/15 border border-red-500/35 text-red-300 shrink-0">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          Live Feed
        </span>
      </div>

      {publishedAnnouncements.length === 0 ? (
        <div className="card-surface rounded-2xl p-12 text-center border border-zinc-800">
          <Megaphone className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-white">No announcements yet</h2>
          <p className="text-sm text-zinc-400 mt-1">Check back soon for hackathon updates.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {publishedAnnouncements.map((ann) => (
            <article
              key={ann.id}
              className="card-surface rounded-2xl p-6 border border-zinc-800 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <StatusBadge status={ann.priority} />
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300">
                    {ann.category}
                  </span>
                </div>
                <span className="text-xs text-zinc-500 inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {ann.published === false ? 'Draft' : formatTimestampIST(ann.createdAt ?? ann.date)}
                </span>
              </div>

              <h2 className="text-lg font-bold text-white">{ann.title}</h2>
              <p className="text-sm text-zinc-300 leading-relaxed">{ann.message}</p>

              <p className="pt-2 border-t border-zinc-800/80 text-xs text-zinc-500">
                Posted by <span className="text-zinc-300 font-medium">{ann.author}</span>
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
