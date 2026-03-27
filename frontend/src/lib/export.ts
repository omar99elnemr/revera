/** Export utilities for reports — CSV and PDF generation */

/** Convert an array of objects to CSV string */
export function toCSV<T extends Record<string, unknown>>(data: T[], columns?: { key: keyof T; label: string }[]): string {
  if (data.length === 0) return ''

  const headers = columns
    ? columns.map(c => c.label)
    : Object.keys(data[0])

  const keys = columns
    ? columns.map(c => c.key)
    : (Object.keys(data[0]) as (keyof T)[])

  const rows = data.map(row =>
    keys.map(key => {
      const value = row[key]
      const str = value === null || value === undefined ? '' : String(value)
      // Escape quotes and wrap in quotes if contains comma, newline, or quote
      if (str.includes(',') || str.includes('\n') || str.includes('"')) {
        return `"${str.replace(/"/g, '""')}"`
      }
      return str
    }).join(',')
  )

  return [headers.join(','), ...rows].join('\n')
}

/** Trigger browser download of a string as a file */
export function downloadFile(content: string, filename: string, mimeType = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute('download', filename)
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/** Export data as CSV and trigger download */
export function exportCSV<T extends Record<string, unknown>>(
  data: T[],
  filename: string,
  columns?: { key: keyof T; label: string }[]
) {
  const csv = toCSV(data, columns)
  downloadFile(csv, `${filename}.csv`)
}

/** Print current page content as PDF via browser print */
export function exportPDF(title: string) {
  const originalTitle = document.title
  document.title = title
  window.print()
  document.title = originalTitle
}

/** Format a date for export filenames */
export function exportFilename(base: string, dateRange?: { from: string; to: string }): string {
  const timestamp = new Date().toISOString().slice(0, 10)
  if (dateRange) {
    return `${base}_${dateRange.from}_to_${dateRange.to}`
  }
  return `${base}_${timestamp}`
}
