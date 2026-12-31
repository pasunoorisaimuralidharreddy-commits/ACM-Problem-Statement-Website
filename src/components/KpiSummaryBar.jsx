import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp, ArrowDown } from 'lucide-react'

/**
 * Unified top white KPI card matching the reference dashboard:
 * - Pure white `rounded-[30px]` card with soft diffuse cool shadow
 * - 3 (or 4) horizontal KPI columns separated by `#F0F0F0` vertical hairlines
 * - Circular mint-green gradient icon badge (`#D3FFE7 -> #EFFFF6`) with `#00AC4F` icon
 * - Muted label (`#ACACAC`), bold value (`#333333`), trend indicator or avatar initials stack
 */
export default function KpiSummaryBar({ items = [] }) {
  if (!items.length) return null

  const gridCols =
    items.length === 4
      ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
      : items.length === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : 'grid-cols-1 md:grid-cols-3'

  return (
    <div className="bg-white rounded-[30px] shadow-saas px-6 py-6 sm:px-9 sm:py-7">
      <div className={`grid ${gridCols} gap-y-6 md:gap-y-0 md:divide-x md:divide-[#F0F0F0]`}>
        {items.map((item, idx) => {
          const Icon = item.icon
          const inner = (
            <div
              className={`flex items-center gap-4 sm:gap-5 min-w-0 ${
                idx > 0 ? 'md:pl-7 lg:pl-9' : ''
              } ${idx < items.length - 1 ? 'md:pr-5 lg:pr-7' : ''}`}
            >
              <div className="w-16 h-16 sm:w-[76px] sm:h-[76px] rounded-full kpi-icon-circle flex items-center justify-center shrink-0">
                <Icon className="w-7 h-7 sm:w-8 sm:h-8 text-[#00AC4F]" strokeWidth={1.85} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-[13px] font-normal text-[#ACACAC] leading-snug">
                  {item.label}
                </p>
                <p className="text-2xl sm:text-[32px] font-semibold text-[#333333] leading-tight tracking-tight mt-1">
                  {item.value}
                </p>

                {item.avatars && item.avatars.length > 0 ? (
                  <div className="flex items-center -space-x-2 mt-1.5">
                    {item.avatars.slice(0, 5).map((av, aIdx) => (
                      <span
                        key={`${av.label}-${aIdx}`}
                        title={av.title || av.label}
                        className="w-6 h-6 rounded-full border-2 border-white text-[10px] font-semibold flex items-center justify-center text-white shadow-xs"
                        style={{ backgroundColor: av.color || '#5932EA' }}
                      >
                        {av.label}
                      </span>
                    ))}
                    {item.avatarsOverflow > 0 && (
                      <span className="w-6 h-6 rounded-full border-2 border-white bg-[#F4F6FD] text-[9px] font-semibold text-[#5932EA] flex items-center justify-center">
                        +{item.avatarsOverflow}
                      </span>
                    )}
                  </div>
                ) : item.trend ? (
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#292D32] truncate max-w-full">
                    {item.trendDirection === 'up' && (
                      <ArrowUp className="w-3.5 h-3.5 text-[#00AC4F] shrink-0" strokeWidth={2.5} />
                    )}
                    {item.trendDirection === 'down' && (
                      <ArrowDown className="w-3.5 h-3.5 text-[#D0004B] shrink-0" strokeWidth={2.5} />
                    )}
                    {item.trendHighlight && (
                      <span
                        className={`font-semibold ${
                          item.trendDirection === 'down'
                            ? 'text-[#D0004B]'
                            : item.trendDirection === 'neutral'
                            ? 'text-[#5932EA]'
                            : 'text-[#00AC4F]'
                        }`}
                      >
                        {item.trendHighlight}
                      </span>
                    )}
                    <span className="text-[#292D32] truncate">{item.trend}</span>
                  </p>
                ) : null}
              </div>
            </div>
          )

          if (item.to) {
            return (
              <Link
                key={item.label}
                to={item.to}
                className="block rounded-2xl transition-opacity hover:opacity-85"
              >
                {inner}
              </Link>
            )
          }

          return <div key={item.label}>{inner}</div>
        })}
      </div>
    </div>
  )
}
