import React, { useRef, useState } from 'react'
import {
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertCircle,
  XCircle,
  X,
  Info,
  FolderOpen,
  Columns3,
} from 'lucide-react'
import { useDemo } from '../context/DemoContext'
import { generateSampleCsv, parseAndValidateProblemCsv } from '../utils/csvParser'
import { InlineSpinner } from './LoadingScreen'

export default function CsvImportPanel() {
  const { config, importProblemStatementsFromCsv, addToast } = useDemo()

  const fileInputRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [parseResult, setParseResult] = useState(null)
  const [fileError, setFileError] = useState('')
  const [importing, setImporting] = useState(false)
  const [progress, setProgress] = useState(null)
  const [importSummary, setImportSummary] = useState(null)

  const resetSelection = () => {
    setSelectedFile(null)
    setParseResult(null)
    setFileError('')
    setProgress(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleDownloadSample = () => {
    const csvContent = generateSampleCsv()
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', 'sample_problem_statements.csv')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const processFile = async (file) => {
    if (!file) return

    setImportSummary(null)
    setFileError('')
    setParseResult(null)

    const isCsvExtension = file.name.toLowerCase().endsWith('.csv')
    if (!isCsvExtension) {
      const msg = `Invalid file "${file.name}". Only .csv files are accepted.`
      setFileError(msg)
      setSelectedFile(null)
      addToast(msg, 'error', 'Invalid File Type')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    try {
      const text = await file.text()
      const result = parseAndValidateProblemCsv(text)

      setSelectedFile({
        name: file.name,
        size: file.size,
      })
      setParseResult(result)

      if (!result.isValidFile) {
        setFileError(result.headerError)
        addToast(result.headerError, 'error', 'Invalid CSV Format')
      }
    } catch (err) {
      const msg = err?.message || 'Could not read the selected CSV file.'
      setFileError(msg)
      setSelectedFile(null)
      addToast(msg, 'error', 'File Read Error')
    }
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      processFile(file)
    }
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!importing) setIsDragging(true)
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    if (importing) return

    const file = e.dataTransfer?.files?.[0]
    if (file) {
      processFile(file)
    }
  }

  const handleConfirmImport = async () => {
    if (!parseResult?.validRows?.length || importing) return

    setImporting(true)
    setProgress({
      processed: 0,
      total: parseResult.validRows.length,
      succeededCount: 0,
      failedCount: 0,
    })

    const res = await importProblemStatementsFromCsv(
      parseResult.validRows,
      selectedFile?.name || 'uploaded.csv',
      (prog) => {
        setProgress(prog)
      }
    )

    setImporting(false)
    setImportSummary({
      fileName: selectedFile?.name || 'uploaded.csv',
      totalAttempted: res.total,
      succeededCount: res.succeededCount,
      columnCount: parseResult.columnCount,
      failedRows: res.failedRows || [],
      skippedInvalidCount: parseResult.invalidRows.length,
    })

    if (res.succeededCount > 0) {
      setSelectedFile(null)
      setParseResult(null)
      setProgress(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const formatFileSize = (bytes) => {
    if (!bytes && bytes !== 0) return ''
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  const progressPercent =
    progress && progress.total > 0 ? Math.round((progress.processed / progress.total) * 100) : 0

  return (
    <div className="card-surface rounded-2xl border-[#1b2a47] p-6 space-y-6">
      {/* Success / Result Banner */}
      {importSummary && (
        <div
          className={`rounded-xl p-4 border space-y-3 animate-fade-in ${
            importSummary.failedRows.length === 0
              ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
              : 'bg-amber-500/10 border-amber-500/35 text-amber-200'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  importSummary.failedRows.length === 0 ? 'text-emerald-400' : 'text-amber-400'
                }`}
              />
              <div className="space-y-1 text-sm">
                <p className="font-bold text-white">
                  Successfully imported {importSummary.succeededCount} problem statement
                  {importSummary.succeededCount === 1 ? '' : 's'} ({importSummary.columnCount} columns preserved) from &ldquo;{importSummary.fileName}&rdquo;.
                </p>
                <p className="text-xs text-slate-300">
                  All imported problem statements are currently <strong>Disabled</strong>. Use the Enable button in the table below when ready for students.
                  {importSummary.skippedInvalidCount > 0 &&
                    ` (${importSummary.skippedInvalidCount} empty/malformed CSV row(s) were excluded.)`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setImportSummary(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="Dismiss summary"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {importSummary.failedRows.length > 0 && (
            <div className="rounded-lg bg-[#080e1a] border border-red-500/30 p-3 space-y-1.5">
              <p className="text-xs font-semibold text-red-400">
                Failed Rows ({importSummary.failedRows.length}):
              </p>
              <ul className="space-y-1 text-xs text-red-200 max-h-32 overflow-y-auto">
                {importSummary.failedRows.map((f, idx) => (
                  <li key={`${f.rowNumber}-${idx}`}>
                    Row {f.rowNumber} ({f.title || 'Untitled'}): {f.error}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Drag-and-Drop CSV Upload Area */}
      {!parseResult && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`rounded-2xl border-2 border-dashed p-8 sm:p-10 text-center transition-all ${
            isDragging
              ? 'border-[#38bdf8] bg-[#0085CA]/10 shadow-lg shadow-[#0085CA]/10'
              : 'border-[#1e2d4a] bg-[#080e1a]/70 hover:border-[#0085CA]/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="w-12 h-12 rounded-2xl bg-[#0085CA]/15 border border-[#0085CA]/35 flex items-center justify-center mx-auto mb-4">
            <UploadCloud className="w-6 h-6 text-[#38bdf8]" />
          </div>

          <h3 className="text-base font-bold text-white">
            Drag and drop your CSV file here
          </h3>
          <p className="text-xs text-slate-400 mt-1 mb-5">
            Accepts <span className="text-slate-200 font-medium">.csv</span> files with any number of columns (UTF-8, commas, quotes, and multiline fields supported)
          </p>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-primary text-sm py-2.5 px-5"
          >
            <FolderOpen className="w-4 h-4" />
            Browse Files
          </button>
        </div>
      )}

      {/* File / Header Validation Error */}
      {fileError && (
        <div className="rounded-xl p-4 bg-red-500/10 border border-red-500/40 flex items-start justify-between gap-3 animate-fade-in">
          <div className="flex items-start gap-3">
            <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-bold text-red-300">CSV Validation Failed</p>
              <p className="text-xs text-red-200 mt-1">{fileError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetSelection}
            className="btn-secondary text-xs py-1.5 px-3 shrink-0"
          >
            Try Another File
          </button>
        </div>
      )}

      {/* CSV Preview Section */}
      {parseResult && parseResult.isValidFile && (
        <div className="space-y-4 animate-fade-in">
          {/* File & Count Summary Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-xl bg-[#080e1a] border border-[#1e2d4a] p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0085CA]/15 border border-[#0085CA]/30 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5 text-[#38bdf8]" />
              </div>
              <div>
                <p className="text-sm font-bold text-white break-all">
                  {selectedFile?.name}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    ({formatFileSize(selectedFile?.size)})
                  </span>
                </p>
                <p className="text-xs font-semibold text-[#38bdf8] mt-0.5">
                  Total Rows Detected: {parseResult.totalCount} &nbsp;|&nbsp; Total Columns Detected: {parseResult.columnCount}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Valid Rows: {parseResult.validRows.length}
              </span>
              {parseResult.invalidRows.length > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/15 border border-red-500/35 text-red-300 font-semibold">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Invalid / Empty: {parseResult.invalidRows.length}
                </span>
              )}
            </div>
          </div>

          {/* Detected Column Headers */}
          <div className="rounded-xl bg-[#080e1a] border border-[#1e2d4a] p-3.5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Columns3 className="w-4 h-4 text-[#38bdf8]" />
              Detected Column Headers ({parseResult.columnCount})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {parseResult.headers.map((header, idx) => (
                <span
                  key={`${header}-${idx}`}
                  className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-[#10192b] text-[#38bdf8] border border-[#1e2d4a]"
                >
                  {header}
                </span>
              ))}
            </div>
          </div>

          {/* Empty Data Warning */}
          {parseResult.totalCount === 0 && (
            <div className="rounded-xl p-4 bg-amber-500/10 border border-amber-500/35 text-xs text-amber-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              The CSV file has valid headers, but contains 0 data rows.
            </div>
          )}

          {/* Dynamic Preview Table (horizontal + vertical scrolling) */}
          {parseResult.totalCount > 0 && (
            <div className="rounded-xl border border-[#1e2d4a] overflow-hidden bg-[#080e1a]">
              <div className="max-h-[420px] overflow-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 z-10 bg-[#0b1220] border-b border-[#1e2d4a] text-[11px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="py-3 px-4 w-14 whitespace-nowrap">#</th>
                      <th className="py-3 px-4 min-w-[140px] whitespace-nowrap">Status</th>
                      {parseResult.headers.map((header, idx) => (
                        <th key={`${header}-${idx}`} className="py-3 px-4 min-w-[180px] whitespace-nowrap">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e2d4a]/70 text-xs">
                    {parseResult.allRows.map((row) => (
                      <tr
                        key={row.rowNumber}
                        className={
                          row.isValid
                            ? 'hover:bg-white/[0.02] transition-colors'
                            : 'bg-red-950/20 hover:bg-red-950/30 transition-colors'
                        }
                      >
                        <td className="py-3 px-4 text-slate-400 font-mono align-top whitespace-nowrap">
                          {row.rowNumber}
                        </td>
                        <td className="py-3 px-4 align-top whitespace-nowrap">
                          {row.isValid ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-semibold">
                              <CheckCircle2 className="w-3 h-3" />
                              Ready
                            </span>
                          ) : (
                            <div className="space-y-1">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-500/15 border border-red-500/35 text-red-300 font-semibold">
                                <XCircle className="w-3 h-3" />
                                Invalid
                              </span>
                              {row.errors.map((errMsg, idx) => (
                                <p key={idx} className="text-[11px] text-red-300 whitespace-normal max-w-[200px]">
                                  {errMsg}
                                </p>
                              ))}
                            </div>
                          )}
                        </td>
                        {parseResult.headers.map((header, idx) => {
                          const val = row.csvData[header] ?? ''
                          return (
                            <td
                              key={`${row.rowNumber}-${header}-${idx}`}
                              className="py-3 px-4 align-top text-slate-200 max-w-[320px]"
                            >
                              {val !== '' ? (
                                <p className="whitespace-pre-wrap break-words leading-relaxed line-clamp-4">
                                  {val}
                                </p>
                              ) : (
                                <span className="text-slate-600 italic">—</span>
                              )}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Upload Progress Bar */}
          {importing && progress && (
            <div className="rounded-xl bg-[#080e1a] border border-[#0085CA]/40 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white flex items-center gap-2">
                  <InlineSpinner size="sm" />
                  Importing problem statements into HackPortal...
                </span>
                <span className="font-mono text-[#38bdf8]">
                  {progress.processed} / {progress.total} ({progressPercent}%)
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#131e33] overflow-hidden">
                <div
                  className="h-full bg-[#0085CA] rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <p className="text-xs text-slate-400">
              {parseResult.invalidRows.length > 0
                ? 'Empty or malformed rows will NOT be imported.'
                : 'All detected rows and columns are ready to import.'}
            </p>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={importing}
                onClick={resetSelection}
                className="btn-secondary text-sm py-2.5 px-4 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={importing || parseResult.validRows.length === 0}
                onClick={handleConfirmImport}
                className="btn-primary text-sm py-2.5 px-5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {importing ? (
                  <>
                    <InlineSpinner size="sm" />
                    Importing...
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-4 h-4" />
                    Upload and Import ({parseResult.validRows.length})
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
