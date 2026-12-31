import React, { useRef, useState } from 'react'
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  XCircle,
  X,
  FolderOpen,
  Columns3,
} from 'lucide-react'
import { useDemo } from '../context/DemoContext'
import { parseAndValidateProblemCsv } from '../utils/csvParser'
import { InlineSpinner } from './LoadingScreen'

export default function CsvImportPanel() {
  const { importProblemStatementsFromCsv, addToast } = useDemo()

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
    <div className="bg-white rounded-[30px] shadow-saas p-6 sm:p-8 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-[20px] font-semibold text-black">
            Import Problem Statements (CSV)
          </h2>
        </div>
      </div>

      {/* Success / Result Banner */}
      {importSummary && (
        <div
          className={`rounded-2xl p-4 border space-y-3 animate-fade-in ${
            importSummary.failedRows.length === 0
              ? 'bg-[#E6FAF5] border-[#00B087]/40 text-[#00664E]'
              : 'bg-[#FFF8E6] border-[#F2D28B] text-[#855800]'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  importSummary.failedRows.length === 0 ? 'text-[#008767]' : 'text-[#D99000]'
                }`}
              />
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-black">
                  Successfully imported {importSummary.succeededCount} problem statement
                  {importSummary.succeededCount === 1 ? '' : 's'} ({importSummary.columnCount} columns preserved) from &ldquo;{importSummary.fileName}&rdquo;.
                </p>
                <p className="text-xs leading-relaxed">
                  All imported problem statements are currently <strong>Disabled</strong>. Use the Enable button in the table below when ready for students.
                  {importSummary.skippedInvalidCount > 0 &&
                    ` (${importSummary.skippedInvalidCount} empty/malformed CSV row(s) were excluded.)`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setImportSummary(null)}
              className="text-[#9197B3] hover:text-black cursor-pointer"
              aria-label="Dismiss summary"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {importSummary.failedRows.length > 0 && (
            <div className="rounded-xl bg-white border border-[#FFC5C5] p-3 space-y-1.5">
              <p className="text-xs font-semibold text-[#DF0404]">
                Failed Rows ({importSummary.failedRows.length}):
              </p>
              <ul className="space-y-1 text-xs text-[#DF0404] max-h-32 overflow-y-auto">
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
          className={`rounded-[22px] border-2 border-dashed p-7 sm:p-9 text-center transition-all ${
            isDragging
              ? 'border-[#5932EA] bg-[#EFEAFF]/40'
              : 'border-[#DCE2F2] bg-[#F9FBFF] hover:border-[#5932EA]/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="w-14 h-14 rounded-full kpi-icon-circle flex items-center justify-center mx-auto mb-4">
            <UploadCloud className="w-6 h-6 text-[#00AC4F]" />
          </div>

          <h3 className="text-base font-semibold text-black mb-5">
            Drag and drop your CSV file here
          </h3>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-primary text-xs sm:text-sm py-2.5 px-5"
          >
            <FolderOpen className="w-4 h-4" />
            Browse Files
          </button>
        </div>
      )}

      {/* File / Header Validation Error */}
      {fileError && (
        <div className="rounded-2xl p-4 bg-[#FFF0F0] border border-[#FFC5C5] flex items-start justify-between gap-3 animate-fade-in">
          <div className="flex items-start gap-3">
            <XCircle className="w-5 h-5 text-[#DF0404] shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-[#DF0404]">CSV Validation Failed</p>
              <p className="text-xs text-[#B80303] mt-1">{fileError}</p>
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
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl bg-[#F9FBFF] border border-[#E8ECF5] p-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full kpi-icon-circle flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5 text-[#00AC4F]" />
              </div>
              <div>
                <p className="text-sm font-semibold text-black break-all">
                  {selectedFile?.name}{' '}
                  <span className="text-xs font-normal text-[#9197B3]">
                    ({formatFileSize(selectedFile?.size)})
                  </span>
                </p>
                <p className="text-xs font-medium text-[#5932EA] mt-0.5">
                  Total Rows Detected: {parseResult.totalCount} &nbsp;|&nbsp; Total Columns Detected:{' '}
                  {parseResult.columnCount}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[4px] bg-[#16C098]/25 border border-[#00B087] text-[#008767] font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Valid Rows: {parseResult.validRows.length}
              </span>
              {parseResult.invalidRows.length > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[4px] bg-[#FFC5C5] border border-[#DF0404] text-[#DF0404] font-medium">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Invalid / Empty: {parseResult.invalidRows.length}
                </span>
              )}
            </div>
          </div>

          {/* Detected Column Headers */}
          <div className="rounded-2xl bg-[#F9FBFF] border border-[#E8ECF5] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#292D32]">
              <Columns3 className="w-4 h-4 text-[#5932EA]" />
              Detected Column Headers ({parseResult.columnCount})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {parseResult.headers.map((header, idx) => (
                <span
                  key={`${header}-${idx}`}
                  className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-white text-[#5932EA] border border-[#E8ECF5]"
                >
                  {header}
                </span>
              ))}
            </div>
          </div>

          {/* Empty Data Warning */}
          {parseResult.totalCount === 0 && (
            <div className="rounded-xl p-4 bg-[#FFF8E6] border border-[#F2D28B] text-xs text-[#855800] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#D99000] shrink-0" />
              The CSV file has valid headers, but contains 0 data rows.
            </div>
          )}

          {/* Dynamic Preview Table */}
          {parseResult.totalCount > 0 && (
            <div className="rounded-2xl border border-[#EEEEEE] overflow-hidden bg-white">
              <div className="max-h-[400px] overflow-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 z-10 bg-[#F9FBFF] border-b border-[#EEEEEE] text-[12px] font-medium text-[#B5B7C0]">
                    <tr>
                      <th className="py-3.5 px-4 w-14 whitespace-nowrap font-medium">#</th>
                      <th className="py-3.5 px-4 min-w-[130px] whitespace-nowrap font-medium">
                        Status
                      </th>
                      {parseResult.headers.map((header, idx) => (
                        <th
                          key={`${header}-${idx}`}
                          className="py-3.5 px-4 min-w-[180px] whitespace-nowrap font-medium"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEEEEE] text-xs">
                    {parseResult.allRows.map((row) => (
                      <tr
                        key={row.rowNumber}
                        className={
                          row.isValid
                            ? 'hover:bg-[#FAFBFF] transition-colors'
                            : 'bg-[#FFF5F5] hover:bg-[#FFECEC] transition-colors'
                        }
                      >
                        <td className="py-3 px-4 text-[#9197B3] font-mono align-top whitespace-nowrap">
                          {row.rowNumber}
                        </td>
                        <td className="py-3 px-4 align-top whitespace-nowrap">
                          {row.isValid ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[4px] bg-[#16C098]/25 border border-[#00B087] text-[#008767] font-medium">
                              <CheckCircle2 className="w-3 h-3" />
                              Ready
                            </span>
                          ) : (
                            <div className="space-y-1">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[4px] bg-[#FFC5C5] border border-[#DF0404] text-[#DF0404] font-medium">
                                <XCircle className="w-3 h-3" />
                                Invalid
                              </span>
                              {row.errors.map((errMsg, idx) => (
                                <p
                                  key={idx}
                                  className="text-[11px] text-[#DF0404] whitespace-normal max-w-[200px]"
                                >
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
                              className="py-3 px-4 align-top text-[#292D32] max-w-[320px]"
                            >
                              {val !== '' ? (
                                <p className="whitespace-pre-wrap break-words leading-relaxed line-clamp-4">
                                  {val}
                                </p>
                              ) : (
                                <span className="text-[#B5B7C0] italic">—</span>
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
            <div className="rounded-2xl bg-[#F9FBFF] border border-[#5932EA]/30 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-black flex items-center gap-2">
                  <InlineSpinner size="sm" className="text-[#5932EA]" />
                  Importing problem statements into HackPortal...
                </span>
                <span className="font-mono font-semibold text-[#5932EA]">
                  {progress.processed} / {progress.total} ({progressPercent}%)
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#E8ECF5] overflow-hidden">
                <div
                  className="h-full bg-[#5932EA] rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <p className="text-xs text-[#9197B3]">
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
