import React, { useState } from 'react'

/**
 * Official ACM KARE Student Chapter Logo Component.
 * - Loads `/acm-kare-logo.png` from `public/` preserving original proportions, colours, and transparency.
 * - If the official file has not been added yet, renders a clearly marked placeholder
 *   instead of creating a fake logo.
 */
export default function BrandLogo({ size = 'md', showWordmark = true, subtitle = 'ACM STUDENT CHAPTER' }) {
  const [imgMissing, setImgMissing] = useState(false)

  const imgBoxSize =
    size === 'lg'
      ? 'h-16 max-w-[180px]'
      : size === 'sm'
      ? 'h-8 max-w-[100px]'
      : 'h-10 max-w-[130px]'

  const placeholderDims =
    size === 'lg'
      ? 'h-16 px-4'
      : size === 'sm'
      ? 'h-8 px-2.5'
      : 'h-10 px-3'

  return (
    <div className="inline-flex items-center gap-3 shrink-0">
      {!imgMissing ? (
        <img
          src="/acm-kare-logo.png"
          alt="ACM KARE Student Chapter Official Logo"
          className={`${imgBoxSize} w-auto object-contain select-none`}
          onError={() => setImgMissing(true)}
        />
      ) : (
        <div
          className={`${placeholderDims} rounded-xl bg-[#0c1729] border border-dashed border-[#0085CA]/60 flex flex-col items-center justify-center text-center`}
          title="Place your official ACM KARE logo at public/acm-kare-logo.png"
        >
          <span className="text-[11px] font-extrabold tracking-wider text-[#38bdf8] leading-none">
            ACM KARE
          </span>
          <span className="text-[8px] font-semibold tracking-widest text-slate-400 leading-none mt-1">
            OFFICIAL LOGO
          </span>
        </div>
      )}

      {showWordmark && (
        <div className="leading-tight text-left">
          <p className="text-base sm:text-lg font-extrabold tracking-tight text-white leading-none">
            Hack<span className="text-[#0085CA]">Portal</span>
          </p>
          <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase mt-1 leading-none">
            {subtitle}
          </p>
        </div>
      )}
    </div>
  )
}
