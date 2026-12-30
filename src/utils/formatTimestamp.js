const IST_TIMEZONE = 'Asia/Kolkata'

const istDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: IST_TIMEZONE,
})

const istTimeFormatter = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
  timeZone: IST_TIMEZONE,
})

/**
 * Convert a Firestore Timestamp, serialized timestamp object, Date, epoch ms,
 * or ISO string into a valid Date instance. Returns null if pending or invalid.
 */
export function toDateValue(value) {
  if (value === null || value === undefined) return null

  if (typeof value?.toDate === 'function') {
    const d = value.toDate()
    return d instanceof Date && !Number.isNaN(d.getTime()) ? d : null
  }

  if (typeof value === 'object') {
    const seconds = value.seconds ?? value._seconds
    if (typeof seconds === 'number' && Number.isFinite(seconds)) {
      const nanos = Number(value.nanoseconds ?? value._nanoseconds ?? 0)
      const d = new Date(seconds * 1000 + Math.floor(nanos / 1e6))
      return !Number.isNaN(d.getTime()) ? d : null
    }
    return null
  }

  if (value instanceof Date) {
    return !Number.isNaN(value.getTime()) ? value : null
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    const d = new Date(value)
    return !Number.isNaN(d.getTime()) ? d : null
  }

  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return null
    // Parse ISO 8601 / RFC 2822 strings with explicit timezone or date-time structure
    if (/^\d{4}-\d{2}-\d{2}(T|\s)/.test(trimmed)) {
      const d = new Date(trimmed)
      return !Number.isNaN(d.getTime()) ? d : null
    }
    return null
  }

  return null
}

/**
 * Format a Firestore server timestamp (or Date/ISO string) into Asia/Kolkata (IST).
 * Example: "30 Dec 2026 • 08:17 AM IST"
 *
 * - Pending serverTimestamp() (null/undefined) -> "Processing..."
 * - Genuine legacy formatted strings (e.g. historical records) -> preserved as-is
 * - Invalid values -> "Processing..."
 */
export function formatTimestampIST(value, { pendingText = 'Processing...', emptyText = '—' } = {}) {
  if (value === null || value === undefined) {
    return pendingText
  }

  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed || trimmed === '—' || trimmed === '-') {
      return emptyText
    }
    const isoDate = toDateValue(trimmed)
    if (!isoDate) {
      // Preserve genuine legacy historical timestamp strings without altering them
      if (/\d{4}/.test(trimmed) && /(AM|PM|IST|:)/i.test(trimmed)) {
        return trimmed
      }
      return pendingText
    }
    return formatDateToIST(isoDate)
  }

  const dateObj = toDateValue(value)
  if (!dateObj) {
    return pendingText
  }

  return formatDateToIST(dateObj)
}

function formatDateToIST(dateObj) {
  const datePart = istDateFormatter.format(dateObj)
  const timePart = istTimeFormatter.format(dateObj).toUpperCase()
  return `${datePart} • ${timePart} IST`
}

/**
 * Return epoch milliseconds for sorting descending (pending null timestamps sort first).
 */
export function getTimestampSortMillis(value) {
  if (value === null || value === undefined) return Number.MAX_SAFE_INTEGER
  const d = toDateValue(value)
  if (d) return d.getTime()
  if (typeof value === 'string') {
    const normalized = value.replace('•', ' ').replace(/\bIST\b/i, 'GMT+0530').trim()
    const parsed = Date.parse(normalized)
    if (!Number.isNaN(parsed)) return parsed
  }
  return 0
}
