/**
 * Bulk Import Modal Component
 * Two variants: Regular user import & Admin import.
 *
 * Features:
 *  - Step-by-step: download template → upload file → import
 *  - Drag & drop file upload zone
 *  - Accepts .xlsx, .xls, .csv
 *  - Loading spinner during import
 *  - Categorized toast messages
 *  - Auto-downloads rejected entries as CSV
 */
import { useState, useRef } from 'react'
import { X, Download, Upload, FileUp, FileSpreadsheet, Trash } from 'lucide-react'
import toast from 'react-hot-toast'
import { importAPI, downloadRejectedCSV } from '@/services/importAPI.ts'

// ─────────────────────────────────────────────────────────────
// Shared Props
// ─────────────────────────────────────────────────────────────
interface ImportModalProps {
  onClose: () => void
  onSuccess: () => void
}

// ─────────────────────────────────────────────────────────────
// Helper: categorize and display import results as toasts
// ─────────────────────────────────────────────────────────────
function showImportResults(
  successful: number,
  skipped: number,
  failed: number,
  errors: string[] | undefined
) {
  if (successful > 0) {
    toast.success(`${successful} guest(s) imported successfully`)
  }

  if (errors && errors.length > 0) {
    const duplicatePhones: string[] = []
    const invalidPhones: string[] = []
    const missingFields: string[] = []
    const updated: string[] = []
    const otherErrors: string[] = []

    errors.forEach((err: string) => {
      if (err.includes('already exists (no changes)')) {
        duplicatePhones.push(err)
      } else if (err.includes('Updated existing')) {
        updated.push(err)
      } else if (err.includes('Invalid phone format')) {
        invalidPhones.push(err)
      } else if (err.includes('Missing required field')) {
        missingFields.push(err)
      } else {
        otherErrors.push(err)
      }
    })

    if (updated.length > 0) toast.success(`${updated.length} existing guest(s) updated`)
    if (duplicatePhones.length > 0) toast(`${duplicatePhones.length} guest(s) already exist (no changes)`, { icon: 'ℹ️' })
    if (invalidPhones.length > 0) toast.error(`${invalidPhones.length} skipped: Invalid phone format`)
    if (missingFields.length > 0) toast.error(`${missingFields.length} skipped: Missing required fields`)
    if (otherErrors.length > 0) console.warn('Other import errors:', otherErrors)
  } else {
    if (skipped > 0) toast(`${skipped} guest(s) skipped`, { icon: 'ℹ️' })
    if (failed > 0) toast.error(`${failed} row(s) failed to import`)
  }
}

// ─────────────────────────────────────────────────────────────
// Shared: Drag & Drop File Upload Zone
// ─────────────────────────────────────────────────────────────
function FileDropZone({
  file,
  setFile,
  isDragOver,
  setIsDragOver,
  fileInputRef,
}: {
  file: File | null
  setFile: (f: File | null) => void
  isDragOver: boolean
  setIsDragOver: (v: boolean) => void
  fileInputRef: React.RefObject<HTMLInputElement | null>
}) {
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
    const droppedFile = e.dataTransfer.files?.[0]
    if (droppedFile) {
      const ext = droppedFile.name.split('.').pop()?.toLowerCase()
      if (['xlsx', 'xls', 'csv'].includes(ext || '')) {
        setFile(droppedFile)
      } else {
        toast.error('Unsupported file type. Please use .xlsx, .xls, or .csv')
      }
    }
  }

  if (file) {
    return (
      <div className="border border-zinc-200 rounded-xl p-4 bg-zinc-50/50">
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0 p-2.5 bg-emerald-100 rounded-lg">
            <FileSpreadsheet className="w-6 h-6 text-emerald-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-zinc-900 truncate">{file.name}</p>
            <p className="text-xs text-zinc-500">{(file.size / 1024).toFixed(1)} KB</p>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); setFile(null) }}
            className="flex-shrink-0 p-1.5 text-zinc-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
            title="Remove file"
          >
            <Trash className="w-4 h-4" />
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0] || null
          if (f) setFile(f)
          e.target.value = ''
        }}
      />
      <div
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragOver(true) }}
        onDragEnter={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragOver(true) }}
        onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragOver(false) }}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative cursor-pointer border-2 border-dashed rounded-xl p-8 text-center transition-all ${
          isDragOver
            ? 'border-orange-500 bg-orange-50'
            : 'border-zinc-300 hover:border-orange-400 hover:bg-zinc-50'
        }`}
      >
        <FileUp className={`w-10 h-10 mx-auto mb-3 ${isDragOver ? 'text-orange-500' : 'text-zinc-400'}`} />
        <p className={`text-sm font-medium ${isDragOver ? 'text-orange-600' : 'text-zinc-700'}`}>
          {isDragOver ? 'Drop your file here' : 'Click to browse or drag & drop'}
        </p>
        <p className="text-xs text-zinc-500 mt-1">Supports .xlsx, .xls, and .csv files</p>
      </div>
    </>
  )
}

// ═══════════════════════════════════════════════════════════════
// Regular User Import Modal
// ═══════════════════════════════════════════════════════════════
export function BulkImportModal({ onClose, onSuccess }: ImportModalProps) {
  const [file, setFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDownloadTemplate = async () => {
    try {
      await importAPI.downloadTemplate()
      toast.success('Template downloaded')
    } catch {
      toast.error('Failed to download template')
    }
  }

  const handleImport = async () => {
    if (!file) { toast.error('Please select a file'); return }
    try {
      setImporting(true)
      const response = await importAPI.uploadContacts(file)
      const { successful, skipped, failed, errors, rejected_rows } = response.data
      showImportResults(successful, skipped, failed, errors)
      if (rejected_rows && rejected_rows.length > 0) downloadRejectedCSV(rejected_rows, 'import_rejected')
      onSuccess()
    } catch (error: unknown) {
      const msg = (error as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Import failed'
      toast.error(msg)
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-semibold text-zinc-900">Bulk Import Guests</h2>
            <button onClick={onClose} className="p-1.5 hover:bg-zinc-100 rounded-lg text-zinc-500 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-5">
            {/* Step 1: Download Template */}
            <div>
              <p className="text-sm font-medium text-zinc-700 mb-2">Step 1: Download the template and fill in your guests</p>
              <button
                onClick={handleDownloadTemplate}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-dashed border-zinc-300 rounded-xl hover:bg-zinc-50 text-zinc-600 transition-colors"
              >
                <Download className="w-5 h-5" />
                Download Template (.xlsx)
              </button>
            </div>

            {/* Step 2: Upload File */}
            <div>
              <p className="text-sm font-medium text-zinc-700 mb-2">Step 2: Upload your filled file</p>
              <FileDropZone
                file={file}
                setFile={setFile}
                isDragOver={isDragOver}
                setIsDragOver={setIsDragOver}
                fileInputRef={fileInputRef}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-zinc-700 bg-zinc-100 rounded-xl hover:bg-zinc-200 transition-colors"
              disabled={importing}
            >
              Cancel
            </button>
            <button
              onClick={handleImport}
              className="px-4 py-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors shadow-sm shadow-orange-500/20"
              disabled={importing || !file}
            >
              {importing ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Importing...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Import Guests
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════
// Admin Import Modal
// ═══════════════════════════════════════════════════════════════
export function AdminBulkImportModal({ onClose, onSuccess }: ImportModalProps) {
  const [file, setFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDownloadTemplate = async () => {
    try {
      await importAPI.downloadAdminTemplate()
      toast.success('Admin template downloaded')
    } catch {
      toast.error('Failed to download admin template')
    }
  }

  const handleImport = async () => {
    if (!file) { toast.error('Please select a file'); return }
    try {
      setImporting(true)
      const response = await importAPI.adminUploadContacts(file)
      const { successful, skipped, failed, errors, rejected_rows } = response.data
      showImportResults(successful, skipped, failed, errors)
      if (rejected_rows && rejected_rows.length > 0) downloadRejectedCSV(rejected_rows, 'admin_import_rejected')
      onSuccess()
    } catch (error: unknown) {
      const msg = (error as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Admin import failed'
      toast.error(msg)
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-violet-200">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-semibold text-zinc-900">Admin Bulk Import</h2>
            <button onClick={onClose} className="p-1.5 hover:bg-zinc-100 rounded-lg text-zinc-500 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Admin info banner */}
          <div className="mb-4 p-3 bg-violet-50 border border-violet-200 rounded-xl">
            <p className="text-sm text-violet-800">
              <strong>Application-wide import.</strong> Each row must specify a <strong>Branch</strong> column.
              Branches must already exist. New guests are auto-created within their branch.
            </p>
          </div>

          <div className="space-y-5">
            <div>
              <p className="text-sm font-medium text-zinc-700 mb-2">Step 1: Download the admin template</p>
              <button
                onClick={handleDownloadTemplate}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-dashed border-violet-300 rounded-xl hover:bg-violet-50 text-violet-600 transition-colors"
              >
                <Download className="w-5 h-5" />
                Download Admin Template (.xlsx)
              </button>
            </div>

            <div>
              <p className="text-sm font-medium text-zinc-700 mb-2">Step 2: Upload your filled file</p>
              <FileDropZone
                file={file}
                setFile={setFile}
                isDragOver={isDragOver}
                setIsDragOver={setIsDragOver}
                fileInputRef={fileInputRef}
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button onClick={onClose} className="px-4 py-2 text-zinc-700 bg-zinc-100 rounded-xl hover:bg-zinc-200 transition-colors" disabled={importing}>Cancel</button>
            <button
              onClick={handleImport}
              className="px-4 py-2 bg-violet-600 text-white rounded-xl hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
              disabled={importing || !file}
            >
              {importing ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Importing...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Import Guests
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
