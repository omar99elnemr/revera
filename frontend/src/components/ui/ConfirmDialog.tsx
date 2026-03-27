import { useEffect, useRef, type ReactNode } from 'react'
import { AlertTriangle, Trash2, Info } from 'lucide-react'
import { cn } from '@/lib/utils.ts'

interface ConfirmDialogProps {
  isOpen: boolean
  onConfirm: () => void
  onCancel: () => void
  title: string
  message: string | ReactNode
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'danger' | 'warning' | 'info'
  loading?: boolean
}

const variantConfig = {
  danger: {
    icon: Trash2,
    iconBg: 'bg-red-100',
    iconColor: 'text-red-600',
    confirmBtn: 'bg-red-600 hover:bg-red-700 focus:ring-red-500/30',
  },
  warning: {
    icon: AlertTriangle,
    iconBg: 'bg-amber-100',
    iconColor: 'text-amber-600',
    confirmBtn: 'bg-amber-600 hover:bg-amber-700 focus:ring-amber-500/30',
  },
  info: {
    icon: Info,
    iconBg: 'bg-orange-100',
    iconColor: 'text-orange-600',
    confirmBtn: 'bg-orange-500 hover:bg-orange-600 focus:ring-orange-500/30',
  },
}

export function ConfirmDialog({
  isOpen,
  onConfirm,
  onCancel,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
}: ConfirmDialogProps) {
  const overlayRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onCancel()
    }
    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      document.body.style.overflow = 'hidden'
    }
    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = ''
    }
  }, [isOpen, onCancel, loading])

  if (!isOpen) return null

  const cfg = variantConfig[variant]
  const Icon = cfg.icon

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => e.target === overlayRef.current && !loading && onCancel()}
    >
      <div className="w-full max-w-sm rounded-xl bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="p-6">
          <div className={cn('mx-auto w-12 h-12 rounded-full flex items-center justify-center mb-4', cfg.iconBg)}>
            <Icon size={22} className={cfg.iconColor} />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 text-center mb-2">{title}</h3>
          <div className="text-sm text-gray-500 text-center">{message}</div>
        </div>
        <div className="flex gap-3 px-6 pb-6">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={cn(
              'flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-white transition shadow-sm disabled:opacity-50 focus:outline-none focus:ring-2',
              cfg.confirmBtn,
            )}
          >
            {loading ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
