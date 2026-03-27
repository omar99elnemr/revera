import { useState, useEffect, useRef } from 'react'
import { Search, Command, ArrowRight } from 'lucide-react'
import type { Shortcut } from '@/hooks/useKeyboardShortcuts.ts'

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  shortcuts: Shortcut[]
}

export function CommandPalette({ open, onClose, shortcuts }: CommandPaletteProps) {
  const [search, setSearch] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setSearch('')
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose()
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [open, onClose])

  if (!open) return null

  const filtered = shortcuts.filter(s =>
    s.key !== '/' && (
      s.description.toLowerCase().includes(search.toLowerCase()) ||
      s.label.toLowerCase().includes(search.toLowerCase())
    )
  )

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Palette */}
      <div className="fixed inset-x-0 top-[15%] z-[101] mx-auto w-full max-w-lg px-4">
        <div className="rounded-2xl bg-white shadow-2xl border border-gray-200 overflow-hidden">
          {/* Search input */}
          <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
            <Search size={18} className="text-gray-400 shrink-0" />
            <input
              ref={inputRef}
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Type a command or search…"
              className="flex-1 text-sm text-gray-900 bg-transparent outline-none placeholder:text-gray-400"
            />
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-gray-100 text-[10px] font-mono text-gray-500 border border-gray-200">
              ESC
            </kbd>
          </div>

          {/* Results */}
          <div className="max-h-72 overflow-y-auto py-2">
            {filtered.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-gray-400">
                No commands found
              </div>
            ) : (
              filtered.map(s => (
                <button
                  key={s.key}
                  onClick={() => { s.action(); onClose() }}
                  className="w-full flex items-center gap-3 px-5 py-3 text-left hover:bg-orange-50 transition group"
                >
                  <div className="w-8 h-8 rounded-lg bg-gray-100 group-hover:bg-orange-100 flex items-center justify-center shrink-0 transition">
                    <Command size={14} className="text-gray-500 group-hover:text-orange-600 transition" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 group-hover:text-orange-700 transition">{s.description}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <kbd className="px-2 py-0.5 rounded-md bg-gray-100 text-[10px] font-mono text-gray-500 border border-gray-200">
                      {s.label}
                    </kbd>
                    <ArrowRight size={14} className="text-gray-300 group-hover:text-orange-400 transition" />
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-gray-100 px-5 py-2.5 flex items-center gap-4 text-[10px] text-gray-400">
            <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 rounded bg-gray-100 border border-gray-200 font-mono">↑↓</kbd> Navigate</span>
            <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 rounded bg-gray-100 border border-gray-200 font-mono">↵</kbd> Execute</span>
            <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 rounded bg-gray-100 border border-gray-200 font-mono">Esc</kbd> Close</span>
          </div>
        </div>
      </div>
    </>
  )
}
