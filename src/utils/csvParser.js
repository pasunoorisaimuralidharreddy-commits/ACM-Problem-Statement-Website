/**
 * Dynamic RFC 4180 compliant CSV parser and validator for HackPortal Problem Statements.
 * Supports ANY number of columns (2, 5, 10, 20+) and preserves all original headers and values.
 */

const TITLE_HEADER_CANDIDATES = [
  'problem statement title',
  'problem title',
  'ps title',
  'title',
  'problem name',
  'name',
  'topic',
]

const DESCRIPTION_HEADER_CANDIDATES = [
  'problem statement',
  'problem description',
  'ps description',
  'description',
  'statement',
  'details',
  'summary',
  'overview',
]

/**
 * Parse raw CSV text into a 2D array of string fields.
 * Preserves commas, escaped double quotes (""), punctuation, special characters,
 * and multiline values inside quoted fields.
 */
export function parseCsvMatrix(rawText) {
  if (typeof rawText !== 'string') {
    throw new Error('Invalid file content.')
  }

  // Strip UTF-8 BOM if present without altering the rest of the content
  const text = rawText.charCodeAt(0) === 0xfeff ? rawText.slice(1) : rawText

  const rows = []
  let currentRow = []
  let currentField = ''
  let inQuotes = false
  let fieldStarted = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentField += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        currentField += ch
      }
      continue
    }

    if (ch === '"' && !fieldStarted) {
      inQuotes = true
      fieldStarted = true
      continue
    }

    if (ch === ',') {
      currentRow.push(currentField)
      currentField = ''
      fieldStarted = false
      continue
    }

    if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') {
        i++
      }
      currentRow.push(currentField)
      rows.push(currentRow)
      currentRow = []
      currentField = ''
      fieldStarted = false
      continue
    }

    currentField += ch
    fieldStarted = true
  }

  if (inQuotes) {
    throw new Error('Malformed CSV: unclosed quotation mark detected.')
  }

  // Push final field/row if there is trailing content or an active row
  if (fieldStarted || currentRow.length > 0) {
    currentRow.push(currentField)
    rows.push(currentRow)
  }

  // Trim trailing completely blank lines (common trailing newline at EOF)
  while (
    rows.length > 0 &&
    rows[rows.length - 1].length === 1 &&
    rows[rows.length - 1][0].trim() === ''
  ) {
    rows.pop()
  }

  return rows
}

/**
 * Normalize header list while preserving original header names and guaranteeing uniqueness
 * so no column is ever overwritten when stored as a map.
 */
function buildUniqueHeaders(rawHeaderRow) {
  const seen = new Map()
  return rawHeaderRow.map((cell, idx) => {
    const base = cell.trim() || `Column ${idx + 1}`
    const count = seen.get(base) || 0
    seen.set(base, count + 1)
    return count === 0 ? base : `${base} (${count + 1})`
  })
}

/**
 * Derive a display title and description from dynamic CSV fields without altering csvData.
 */
function deriveDisplayFields(headers, csvData) {
  const lowerMap = headers.map((h) => ({ header: h, lower: h.trim().toLowerCase() }))

  let titleHeader = null
  for (const candidate of TITLE_HEADER_CANDIDATES) {
    const match = lowerMap.find((item) => item.lower === candidate)
    if (match) {
      titleHeader = match.header
      break
    }
  }
  if (!titleHeader) {
    const partial = lowerMap.find((item) => item.lower.includes('title'))
    if (partial) titleHeader = partial.header
  }

  let descHeader = null
  for (const candidate of DESCRIPTION_HEADER_CANDIDATES) {
    const match = lowerMap.find((item) => item.lower === candidate && item.header !== titleHeader)
    if (match) {
      descHeader = match.header
      break
    }
  }
  if (!descHeader) {
    const partial = lowerMap.find(
      (item) =>
        item.header !== titleHeader &&
        (item.lower.includes('description') || item.lower.includes('statement'))
    )
    if (partial) descHeader = partial.header
  }

  const nonEmptyHeaders = headers.filter((h) => (csvData[h] || '').trim() !== '')
  const resolvedTitleHeader = titleHeader || nonEmptyHeaders[0] || headers[0]
  const resolvedDescHeader =
    descHeader ||
    nonEmptyHeaders.find((h) => h !== resolvedTitleHeader) ||
    headers.find((h) => h !== resolvedTitleHeader) ||
    resolvedTitleHeader

  const title = (csvData[resolvedTitleHeader] ?? '').trim() || 'Untitled Problem Statement'
  const description = (csvData[resolvedDescHeader] ?? '').trim() || title

  return { title, description }
}

/**
 * Parse and validate any CSV file dynamically, regardless of column count.
 * @param {string} rawText
 */
export function parseAndValidateProblemCsv(rawText) {
  let matrix
  try {
    matrix = parseCsvMatrix(rawText)
  } catch (err) {
    return {
      isValidFile: false,
      headerError: err.message || 'Could not parse CSV file.',
      headers: [],
      columnCount: 0,
      totalCount: 0,
      validRows: [],
      invalidRows: [],
      allRows: [],
    }
  }

  if (matrix.length === 0) {
    return {
      isValidFile: false,
      headerError: 'The selected CSV file is empty.',
      headers: [],
      columnCount: 0,
      totalCount: 0,
      validRows: [],
      invalidRows: [],
      allRows: [],
    }
  }

  const rawHeaderRow = matrix[0]
  if (rawHeaderRow.length === 0 || rawHeaderRow.every((h) => h.trim() === '')) {
    return {
      isValidFile: false,
      headerError: 'The CSV header row is empty. Please provide column headers in the first row.',
      headers: [],
      columnCount: 0,
      totalCount: 0,
      validRows: [],
      invalidRows: [],
      allRows: [],
    }
  }

  const headers = buildUniqueHeaders(rawHeaderRow)
  const columnCount = headers.length

  const dataRows = matrix.slice(1)
  const allRows = []
  const validRows = []
  const invalidRows = []

  dataRows.forEach((cols, index) => {
    const rowNumber = index + 1
    const errors = []

    const isCompletelyEmpty = cols.every((c) => c.trim() === '')
    if (isCompletelyEmpty) {
      errors.push('Empty row (no values in any column).')
    } else if (cols.length !== columnCount) {
      errors.push(`Malformed row: expected ${columnCount} column(s), found ${cols.length}.`)
    }

    const csvData = {}
    headers.forEach((header, colIdx) => {
      csvData[header] = cols[colIdx] !== undefined ? cols[colIdx] : ''
    })

    const { title, description } = deriveDisplayFields(headers, csvData)

    const record = {
      rowNumber,
      headers,
      csvData,
      title,
      description,
      isValid: errors.length === 0,
      errors,
    }

    allRows.push(record)
    if (record.isValid) {
      validRows.push(record)
    } else {
      invalidRows.push(record)
    }
  })

  return {
    isValidFile: true,
    headerError: null,
    headers,
    columnCount,
    totalCount: allRows.length,
    validRows,
    invalidRows,
    allRows,
  }
}

/**
 * Generate a clean sample CSV demonstrating multi-column support.
 */
export function generateSampleCsv() {
  return [
    'S.No,Category,Problem Statement Title,Problem Statement,Difficulty',
    '1,Smart Cities,AI-Based Traffic Management,Develop an AI system to manage traffic efficiently.,Medium',
    '2,Healthcare,Smart Healthcare System,Build an intelligent healthcare monitoring platform.,Hard',
    '3,Sustainability,"Campus Energy Optimizer, Phase II","Design a real-time dashboard that monitors classroom energy usage, detects anomalies, and recommends automated schedules.",Medium',
  ].join('\r\n')
}
