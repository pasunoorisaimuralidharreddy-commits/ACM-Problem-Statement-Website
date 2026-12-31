import React from 'react'

/**
 * Reference-styled outlined soft-tinted status pills matching "Active" / "Inactive"
 * in the reference dashboard (`#16C098/38` + `#00B087` border, `#FFC5C5` + `#DF0404` border).
 */
const BADGE_MAP = {
  Available: 'bg-[#16C098]/28 text-[#008767] border-[#00B087]',
  Enabled: 'bg-[#16C098]/28 text-[#008767] border-[#00B087]',
  Confirmed: 'bg-[#16C098]/28 text-[#008767] border-[#00B087]',
  Selected: 'bg-[#16C098]/28 text-[#008767] border-[#00B087]',
  Active: 'bg-[#16C098]/28 text-[#008767] border-[#00B087]',

  Closed: 'bg-[#FFC5C5] text-[#DF0404] border-[#DF0404]',
  Disabled: 'bg-[#FFC5C5] text-[#DF0404] border-[#DF0404]',
  Inactive: 'bg-[#FFC5C5] text-[#DF0404] border-[#DF0404]',
  'Not Selected': 'bg-[#FFC5C5] text-[#DF0404] border-[#DF0404]',
  urgent: 'bg-[#FFC5C5] text-[#DF0404] border-[#DF0404]',

  'Closing Soon': 'bg-[#FFF3CD] text-[#9A6700] border-[#E0A800]',
  'Pending Selection': 'bg-[#FFF3CD] text-[#9A6700] border-[#E0A800]',
  high: 'bg-[#FFF3CD] text-[#9A6700] border-[#E0A800]',

  'Forming Team': 'bg-[#EFEAFF] text-[#5932EA] border-[#5932EA]/60',
  Unpublished: 'bg-[#F5F5F5] text-[#404B52] border-[#D5D9E4]',
  normal: 'bg-[#F5F5F5] text-[#404B52] border-[#D5D9E4]',
}

export default function StatusBadge({ status, label, className = '' }) {
  const classes = BADGE_MAP[status] || BADGE_MAP.normal
  const text =
    label ||
    (status === 'urgent'
      ? 'Urgent'
      : status === 'high'
      ? 'Important'
      : status === 'normal'
      ? 'Update'
      : status)

  return (
    <span
      className={`inline-flex items-center justify-center min-w-[82px] px-3 py-1 rounded-[4px] text-xs font-medium border whitespace-nowrap ${classes} ${className}`}
    >
      {text}
    </span>
  )
}
