// Component dùng chung để đồng bộ UI Lịch sử làm bài và Phân trang cho 5 kỹ năng (Listening, Speaking, Reading, Writing, Grammar).
'use client'

import type { ReactNode } from 'react'
import { Calendar, ChevronRight, Clock } from 'lucide-react'
import { Button } from '@/components/button'
import { Pagination } from '@/components/pagination'
import { TableListSkeleton } from '@/components/skeletons/page.skeleton'
import { cn } from '@/lib/utils'
import { TeacherReviewBadge } from '@/features/progress/components/teacher.review.badge'

/**
 * Format ngày giờ cụ thể (HH:mm dd/MM/yyyy) đồng bộ cho tất cả lịch sử bài làm.
 */
export function formatHistoryDateTime(dateInput?: string | Date | null, isVietnamese = true): string {
  if (!dateInput) return '—'
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput)
  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleString(isVietnamese ? 'vi-VN' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour12: false,
  })
}

/**
 * Format thời lượng làm bài (mm:ss).
 */
export function formatHistoryDuration(seconds?: number | null): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export function resolveHistoryScoreTone(score?: number | null, isGraded = true): string {
  if (!isGraded || typeof score !== 'number' || !Number.isFinite(score)) {
    return 'bg-surface-subtle text-text-secondary border-border/60'
  }
  if (score >= 80) return 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
  if (score >= 60) return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
  return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
}

interface PracticeHistorySectionProps {
  title: string
  subtitle?: string
  totalCount?: number
  countLabel?: string
  filters?: ReactNode
  isLoading?: boolean
  errorMessage?: string | null
  onRetry?: () => void
  isEmpty?: boolean
  emptyMessage?: string
  emptyActionLabel?: string
  onEmptyAction?: () => void
  isVietnamese?: boolean
  pagination?: {
    currentPage: number
    totalPages: number
    totalItems: number
    itemsPerPage: number
    onPageChange: (page: number) => void
  }
  children?: ReactNode
  className?: string
}

export function PracticeHistorySection({
  title,
  subtitle,
  totalCount,
  countLabel,
  filters,
  isLoading = false,
  errorMessage,
  onRetry,
  isEmpty = false,
  emptyMessage,
  emptyActionLabel,
  onEmptyAction,
  isVietnamese = true,
  pagination,
  children,
  className,
}: PracticeHistorySectionProps) {
  return (
    <section aria-label={title} className={cn('space-y-4', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-text-primary">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-text-secondary">{subtitle}</p>}
        </div>
        {filters && <div className="flex flex-wrap items-center gap-2">{filters}</div>}
      </div>

      {isLoading ? (
        <TableListSkeleton rows={5} />
      ) : errorMessage ? (
        <div role="alert" className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50/40 p-4 dark:border-rose-900/40 dark:bg-rose-950/20">
          <p className="text-sm text-rose-700 dark:text-rose-300">{errorMessage}</p>
          {onRetry && (
            <Button variant="outline" size="sm" onClick={onRetry}>
              {isVietnamese ? 'Thử lại' : 'Retry'}
            </Button>
          )}
        </div>
      ) : isEmpty ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-4 py-12 text-center">
          <Clock className="mx-auto mb-3 h-8 w-8 text-text-tertiary" aria-hidden="true" />
          <p className="text-sm text-text-secondary">
            {emptyMessage || (isVietnamese ? 'Chưa có bài làm nào được ghi nhận.' : 'No attempts recorded yet.')}
          </p>
          {onEmptyAction && emptyActionLabel && (
            <Button className="mt-4" size="sm" onClick={onEmptyAction}>
              {emptyActionLabel}
            </Button>
          )}
        </div>
      ) : (
        <>
          {typeof totalCount === 'number' && (
            <p className="text-sm text-text-secondary">
              {totalCount} {countLabel || (isVietnamese ? 'bài đã hoàn thành' : 'completed attempts')}
            </p>
          )}

          <div className="space-y-3">{children}</div>

          {pagination && pagination.totalItems > 0 && (
            <Pagination
              currentPage={pagination.currentPage}
              totalPages={Math.max(1, pagination.totalPages)}
              totalItems={pagination.totalItems}
              itemsPerPage={pagination.itemsPerPage}
              itemLabel={isVietnamese ? 'bài làm' : 'attempts'}
              ariaLabel={title}
              onPageChange={(nextPage) => {
                pagination.onPageChange(nextPage)
                if (typeof window !== 'undefined') {
                  window.scrollTo({ top: 120, behavior: 'smooth' })
                }
              }}
              className="mt-8"
            />
          )}
        </>
      )}
    </section>
  )
}

export interface PracticeHistoryMetaItem {
  icon?: ReactNode
  text: string
  highlight?: boolean
}

interface PracticeHistoryItemCardProps {
  teacherReview?: import('@/features/progress/types/teacher-review').TeacherReviewSummary | null
  title: string
  subtitle?: string
  badges?: Array<{ label: string; className?: string }>
  dateTime?: string | Date | null
  durationSeconds?: number | null
  metaItems?: PracticeHistoryMetaItem[]
  scoreText: string
  scoreToneClass?: string
  actionLabel: string
  actionDisabled?: boolean
  onAction: () => void
  onCardClick?: () => void
  footerNote?: string
  expandedContent?: ReactNode
  isVietnamese?: boolean
}

export function PracticeHistoryItemCard({
  teacherReview,
  title,
  subtitle,
  badges = [],
  dateTime,
  durationSeconds,
  metaItems = [],
  scoreText,
  scoreToneClass,
  actionLabel,
  actionDisabled = false,
  onAction,
  onCardClick,
  footerNote,
  expandedContent,
  isVietnamese = true,
}: PracticeHistoryItemCardProps) {
  return (
    <article
      onClick={onCardClick}
      className={cn(
        'rounded-2xl border border-border bg-surface p-4 sm:p-5 transition-all hover:border-primary/40 hover:shadow-xs',
        onCardClick && 'cursor-pointer',
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
              <TeacherReviewBadge review={teacherReview} isVietnamese={isVietnamese} />
            <h3 className="text-[15px] font-bold text-text-primary break-words">{title}</h3>
            {badges.map((badge, i) => (
              <span
                key={`${badge.label}-${i}`}
                className={cn(
                  'rounded-full px-2 py-0.5 text-[11px] font-semibold bg-surface-subtle text-text-secondary border border-border/60',
                  badge.className,
                )}
              >
                {badge.label}
              </span>
            ))}
          </div>

          {subtitle && <p className="text-xs text-text-secondary line-clamp-1">{subtitle}</p>}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-text-tertiary pt-0.5">
            {dateTime && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                <span>{formatHistoryDateTime(dateTime, isVietnamese)}</span>
              </span>
            )}
            {typeof durationSeconds === 'number' && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span>{formatHistoryDuration(durationSeconds)}</span>
              </span>
            )}
            {metaItems.map((meta, idx) => (
              <span
                key={idx}
                className={cn(
                  'inline-flex items-center gap-1.5',
                  meta.highlight && 'font-semibold text-primary',
                )}
              >
                {meta.icon}
                <span>{meta.text}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <span
            className={cn(
              'rounded-xl border px-3 py-1.5 text-sm font-bold tabular-nums',
              scoreToneClass || 'bg-surface-subtle text-text-primary border-border/60',
            )}
          >
            {scoreText}
          </span>

          <Button
            variant="outline"
            size="sm"
            disabled={actionDisabled}
            onClick={(e) => {
              e.stopPropagation()
              onAction()
            }}
          >
            <span>{actionLabel}</span>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {footerNote && <p className="mt-2.5 text-xs text-text-tertiary">{footerNote}</p>}

      {expandedContent && <div className="mt-4 border-t border-border pt-4">{expandedContent}</div>}
    </article>
  )
}
