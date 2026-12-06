// Các khung Skeleton dùng chung khớp bố cục thực tế nhằm loại bỏ màn hình trắng và hạn chế Layout Shift.
import { cn } from '@/lib/utils'

interface SkeletonBlockProps {
  className?: string
}

export function SkeletonBlock({ className }: SkeletonBlockProps) {
  return (
    <div
      aria-hidden="true"
      className={cn('skeleton-shimmer rounded-xl bg-surface-subtle', className)}
    />
  )
}

export function PageContentSkeleton({ className }: SkeletonBlockProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      className={cn('animate-skeleton-delayed w-full space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8', className)}
    >
      <div className="space-y-2.5">
        <SkeletonBlock className="h-3.5 w-32 rounded-full" />
        <SkeletonBlock className="h-8 w-72 max-w-[75%] rounded-xl" />
        <SkeletonBlock className="h-4 w-[460px] max-w-[90%] rounded-lg" />
      </div>

      <div className="flex flex-wrap gap-2">
        <SkeletonBlock className="h-10 w-32 rounded-xl" />
        <SkeletonBlock className="h-10 w-36 rounded-xl" />
        <SkeletonBlock className="h-10 w-28 rounded-xl" />
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="space-y-4 rounded-2xl border border-border bg-surface p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <SkeletonBlock className="h-5 w-24 rounded-full" />
              <SkeletonBlock className="h-5 w-14 rounded-full" />
            </div>
            <SkeletonBlock className="h-5 w-4/5" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-2/3" />
            <SkeletonBlock className="h-9 w-full rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <main
      role="status"
      aria-busy="true"
      className="w-full space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8"
    >
      <div className="rounded-3xl border border-border bg-surface p-6 space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2.5">
            <SkeletonBlock className="h-3.5 w-36 rounded-full" />
            <SkeletonBlock className="h-8 w-64 max-w-full" />
            <SkeletonBlock className="h-4 w-96 max-w-full" />
          </div>
          <div className="flex gap-2">
            <SkeletonBlock className="h-10 w-28 rounded-xl" />
            <SkeletonBlock className="h-10 w-28 rounded-xl" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="space-y-3 rounded-2xl border border-border bg-surface p-5"
          >
            <div className="flex items-center justify-between">
              <SkeletonBlock className="h-4 w-24" />
              <SkeletonBlock className="h-9 w-9 rounded-xl" />
            </div>
            <SkeletonBlock className="h-8 w-20" />
            <SkeletonBlock className="h-3 w-32" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-6 lg:col-span-8">
          <SkeletonBlock className="h-5 w-48" />
          <SkeletonBlock className="h-64 w-full rounded-2xl" />
        </div>
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-6 lg:col-span-4">
          <SkeletonBlock className="h-5 w-40" />
          <SkeletonBlock className="h-64 w-full rounded-2xl" />
        </div>
      </div>
    </main>
  )
}

interface CardsGridSkeletonProps {
  count?: number
  columnsClassName?: string
  cardHeightClassName?: string
}

export function CardsGridSkeleton({
  count = 6,
  columnsClassName = 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  cardHeightClassName = 'min-h-[196px]',
}: CardsGridSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      className={cn('grid gap-5', columnsClassName)}
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className={cn(
            'flex flex-col justify-between space-y-4 rounded-2xl border border-border bg-surface p-5',
            cardHeightClassName
          )}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <SkeletonBlock className="h-5 w-24 rounded-full" />
              <SkeletonBlock className="h-5 w-16 rounded-full" />
            </div>
            <SkeletonBlock className="h-5 w-4/5" />
            <SkeletonBlock className="h-3.5 w-full" />
            <SkeletonBlock className="h-3.5 w-3/4" />
          </div>
          <SkeletonBlock className="h-9 w-full rounded-xl" />
        </div>
      ))}
    </div>
  )
}

interface TableListSkeletonProps {
  rows?: number
}

export function TableListSkeleton({ rows = 5 }: TableListSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      className="space-y-3"
    >
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <SkeletonBlock className="h-5 w-20 rounded-full" />
              <SkeletonBlock className="h-5 w-52 max-w-[70%]" />
            </div>
            <SkeletonBlock className="h-3.5 w-64 max-w-[85%]" />
          </div>
          <div className="flex items-center gap-3">
            <SkeletonBlock className="h-7 w-16 rounded-xl" />
            <SkeletonBlock className="h-9 w-24 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  )
}
