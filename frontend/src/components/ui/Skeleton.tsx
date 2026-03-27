import { cn } from '@/lib/utils.ts'

interface SkeletonProps {
  className?: string
  width?: string | number
  height?: string | number
  rounded?: boolean
}

export function Skeleton({ className, width, height, rounded }: SkeletonProps) {
  return (
    <div
      className={cn('skeleton', rounded && 'rounded-full', className)}
      style={{
        width: width ?? '100%',
        height: height ?? '1rem',
      }}
    />
  )
}

/** Skeleton row for table/list views */
export function SkeletonRow({ cols = 4 }: { cols?: number }) {
  return (
    <div className="flex items-center gap-4 px-4 py-3 border-b border-gray-100">
      {Array.from({ length: cols }).map((_, i) => (
        <Skeleton key={i} height={14} className="flex-1" />
      ))}
    </div>
  )
}

/** Card-shaped skeleton */
export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn('rounded-xl border border-gray-200 bg-white p-5 space-y-3', className)}>
      <Skeleton height={16} width="60%" />
      <Skeleton height={12} width="80%" />
      <Skeleton height={12} width="40%" />
    </div>
  )
}

/** KPI card skeleton */
export function SkeletonKPI() {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 space-y-2">
      <Skeleton height={10} width="50%" />
      <Skeleton height={28} width="40%" />
      <Skeleton height={10} width="60%" />
    </div>
  )
}

/** Table body skeleton */
export function SkeletonTable({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-0">
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonRow key={i} cols={cols} />
      ))}
    </div>
  )
}
