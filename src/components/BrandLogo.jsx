import React, { useState } from 'react'

/**
 * Official ACM KARE Student Chapter Logo Component.
 * Preserves `/acm-kare-logo.png` with clean reference typography (`HackPortal v.01`).
 */
export default function BrandLogo({
  size = 'md',
  showWordmark = true,
  subtitle = 'ACM KARE',
  version = 'v.01',
}) {
  const [imgMissing, setImgMissing] = useState(false)

  const imgBoxSize =
    size === 'lg'
      ? 'h-16 max-w-[160px]'
      : size === 'sm'
      ? 'h-9 max-w-[96px]'
      : 'h-10 max-w-[120px]'

  const placeholderDims =
    size === 'lg'
      ? 'h-16 px-4'
      : size === 'sm'
      ? 'h-9 px-2.5'
      : 'h-10 px-3'

  return (
    <div className="inline-flex items-center gap-2.5 shrink-0">
      {!imgMissing ? (
        <img
          src="/acm-kare-logo.png"
          alt="ACM KARE Student Chapter Official Logo"
          className={`${imgBoxSize} w-auto object-contain select-none`}
          onError={() => setImgMissing(true)}
        />
      ) : (
        <div
          className={`${placeholderDims} rounded-xl bg-[#EFEAFF] border border-[#5932EA]/30 flex flex-col items-center justify-center text-center`}
          title="Place your official ACM KARE logo at public/acm-kare-logo.png"
        >
          <span className="text-[11px] font-bold tracking-wider text-[#5932EA] leading-none">
            ACM KARE
          </span>
        </div>
      )}

      {showWordmark && (
        <div className="leading-tight text-left">
          <div className="flex items-baseline gap-1">
            <p className="text-[20px] sm:text-[22px] font-semibold tracking-tight text-black leading-none">
              HackPortal
            </p>
            {version && (
              <span className="text-[10px] font-medium text-[#838383] leading-none">
                {version}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-[10px] font-medium tracking-wide text-[#9197B3] mt-1 leading-none">
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
