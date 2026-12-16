// Component dùng chung để đồng bộ UI Lịch sử làm bài và Phân trang cho 5 kỹ năng (Listening, Speaking, Reading, Writing, Grammar).
'use client'

import type { ReactNode } from 'react'
import {
  AlertCircle,
  BookMarked,
  BookOpen,
  Calendar,
  ChevronRight,
  Clock,
  Headphones,
  History,
  Info,
  Mic,
  PenLine,
  RotateCcw,
} from 'lucide-react'
import { Button } from '@/components/button'
import { Pagination } from '@/components/pagination'
import { TableListSkeleton } from '@/components/skeletons/page.skeleton'
import { cn } from '@/lib/utils'
import { TeacherReviewBadge } from '@/features/progress/components/teacher.review.badge'
import type { TeacherReviewSummary } from '@/features/progress/types/teacher-review'

export type PracticeHistorySkill = 'listening' | 'speaking' | 'reading' | 'writing' | 'grammar'

interface SkillVisualTheme {
  icon: typeof History
  strip: string
  iconWrap: string
  headerIconWrap: string
  countPill: string
  hoverBorder: string
  emptyIconWrap: string
}

const SKILL_THEMES: Record<PracticeHistorySkill | 'default', SkillVisualTheme> = {
  listening: {
    icon: Headphones,
    strip: 'bg-gradient-to-b from-sky-500 to-blue-600',
    iconWrap:
      'border-sky-200/80 bg-gradient-to-br from-sky-50 to-blue-100/80 text-sky-600 dark:border-sky-800/60 dark:from-sky-950/70 dark:to-blue-950/60 dark:text-sky-400',
    headerIconWrap:
      'border-sky-200/80 bg-sky-50 text-sky-600 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-400',
    countPill:
      'border-sky-200/80 bg-sky-50/90 text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-300',
    hoverBorder: 'hover:border-sky-300/90 dark:hover:border-sky-700/80',
    emptyIconWrap:
      'border-sky-200/80 bg-sky-50 text-sky-600 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-400',
  },
  speaking: {
    icon: Mic,
    strip: 'bg-gradient-to-b from-indigo-500 to-violet-600',
    iconWrap:
      'border-indigo-200/80 bg-gradient-to-br from-indigo-50 to-violet-100/80 text-indigo-600 dark:border-indigo-800/60 dark:from-indigo-950/70 dark:to-violet-950/60 dark:text-indigo-400',
    headerIconWrap:
      'border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400',
    countPill:
      'border-indigo-200/80 bg-indigo-50/90 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300',
    hoverBorder: 'hover:border-indigo-300/90 dark:hover:border-indigo-700/80',
    emptyIconWrap:
      'border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400',
  },
  reading: {
    icon: BookOpen,
    strip: 'bg-gradient-to-b from-emerald-500 to-teal-600',
    iconWrap:
      'border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-teal-100/80 text-emerald-600 dark:border-emerald-800/60 dark:from-emerald-950/70 dark:to-teal-950/60 dark:text-emerald-400',
    headerIconWrap:
      'border-emerald-200/80 bg-emerald-50 text-emerald-600 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-400',
    countPill:
      'border-emerald-200/80 bg-emerald-50/90 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300',
    hoverBorder: 'hover:border-emerald-300/90 dark:hover:border-emerald-700/80',
    emptyIconWrap:
      'border-emerald-200/80 bg-emerald-50 text-emerald-600 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-400',
  },
  writing: {
    icon: PenLine,
    strip: 'bg-gradient-to-b from-violet-500 to-indigo-600',
    iconWrap:
      'border-violet-200/80 bg-gradient-to-br from-violet-50 to-indigo-100/80 text-violet-600 dark:border-violet-800/60 dark:from-violet-950/70 dark:to-indigo-950/60 dark:text-violet-400',
    headerIconWrap:
      'border-violet-200/80 bg-violet-50 text-violet-600 dark:border-violet-800/60 dark:bg-violet-950/60 dark:text-violet-400',
    countPill:
      'border-violet-200/80 bg-violet-50/90 text-violet-700 dark:border-violet-800/60 dark:bg-violet-950/60 dark:text-violet-300',
    hoverBorder: 'hover:border-violet-300/90 dark:hover:border-violet-700/80',
    emptyIconWrap:
      'border-violet-200/80 bg-violet-50 text-violet-600 dark:border-violet-800/60 dark:bg-violet-950/60 dark:text-violet-400',
  },
  grammar: {
    icon: BookMarked,
    strip: 'bg-gradient-to-b from-amber-500 to-orange-500',
    iconWrap:
      'border-amber-200/80 bg-gradient-to-br from-amber-50 to-orange-100/80 text-amber-600 dark:border-amber-800/60 dark:from-amber-950/70 dark:to-orange-950/60 dark:text-amber-400',
    headerIconWrap:
      'border-amber-200/80 bg-amber-50 text-amber-600 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-400',
    countPill:
      'border-amber-200/80 bg-amber-50/90 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300',
    hoverBorder: 'hover:border-amber-300/90 dark:hover:border-amber-700/80',
    emptyIconWrap:
      'border-amber-200/80 bg-amber-50 text-amber-600 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-400',
  },
  default: {
    icon: History,
    strip: 'bg-gradient-to-b from-indigo-500 to-blue-600',
    iconWrap:
      'border-indigo-200/80 bg-gradient-to-br from-indigo-50 to-blue-100/80 text-indigo-600 dark:border-indigo-800/60 dark:from-indigo-950/70 dark:to-blue-950/60 dark:text-indigo-400',
    headerIconWrap:
      'border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400',
    countPill:
      'border-indigo-200/80 bg-indigo-50/90 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300',
    hoverBorder: 'hover:border-indigo-300/90 dark:hover:border-indigo-700/80',
    emptyIconWrap:
      'border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400',
  },
}

const CEFR_BADGE_SET = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'])

function resolveBadgeStyle(label: string): string {
  const normalized = label.trim()
  const upper = normalized.toUpperCase()

  if (CEFR_BADGE_SET.has(upper)) {
    return 'border-indigo-200/90 bg-indigo-50 text-indigo-700 font-extrabold dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300'
  }
  if (normalized === 'Đã hoàn thành' || normalized === 'Completed') {
    return 'border-emerald-200/90 bg-emerald-50 text-emerald-700 font-bold dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
  }
  if (normalized === 'Đang làm' || normalized === 'In progress') {
    return 'border-amber-200/90 bg-amber-50 text-amber-700 font-bold dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300'
  }
  if (normalized === 'Đã dừng' || normalized === 'Abandoned') {
    return 'border-rose-200/90 bg-rose-50 text-rose-700 font-bold dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300'
  }
  if (upper.startsWith('PART') || upper.startsWith('TOEIC')) {
    return 'border-sky-200/90 bg-sky-50 text-sky-700 font-bold dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-300'
  }
  return 'border-slate-200/85 bg-slate-50/90 text-slate-600 font-semibold dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-300'
}

type VisualScoreTier = 'high' | 'mid' | 'low' | 'neutral'

function resolveScoreVisuals(scoreText: string, scoreToneClass?: string): {
  tier: VisualScoreTier
  percent: number | null
  boxClass: string
  valueClass: string
  barClass: string
} {
  let tier: VisualScoreTier = 'neutral'
  if (scoreToneClass) {
    if (scoreToneClass.includes('indigo') || scoreToneClass.includes('emerald')) {
      tier = 'high'
    } else if (scoreToneClass.includes('amber')) {
      tier = 'mid'
    } else if (scoreToneClass.includes('rose')) {
      tier = 'low'
    }
  }

  let percent: number | null = null
  if (tier !== 'neutral') {
    const trimmed = scoreText.trim()
    const pctMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*%$/)
    const fracMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/)
    if (pctMatch) {
      percent = Math.max(0, Math.min(100, Number(pctMatch[1])))
    } else if (fracMatch) {
      const numerator = Number(fracMatch[1])
      const denominator = Number(fracMatch[2])
      if (denominator > 0) {
        percent = Math.max(0, Math.min(100, Math.round((numerator / denominator) * 100)))
      }
    } else if (trimmed === '✓') {
      percent = 100
    } else if (trimmed === '✗') {
      percent = 0
    }
  }

  if (tier === 'high') {
    return {
      tier,
      percent,
      boxClass: 'border-indigo-200/80 bg-indigo-50/60 dark:border-indigo-800/50 dark:bg-indigo-950/30',
      valueClass: 'text-indigo-700 dark:text-indigo-300',
      barClass: 'bg-gradient-to-r from-indigo-500 to-violet-500',
    }
  }
  if (tier === 'mid') {
    return {
      tier,
      percent,
      boxClass: 'border-amber-200/80 bg-amber-50/60 dark:border-amber-800/50 dark:bg-amber-950/30',
      valueClass: 'text-amber-700 dark:text-amber-300',
      barClass: 'bg-gradient-to-r from-amber-500 to-orange-500',
    }
  }
  if (tier === 'low') {
    return {
      tier,
      percent,
      boxClass: 'border-rose-200/80 bg-rose-50/55 dark:border-rose-800/50 dark:bg-rose-950/25',
      valueClass: 'text-rose-600 dark:text-rose-300',
      barClass: 'bg-gradient-to-r from-rose-500 to-pink-500',
    }
  }
  return {
    tier,
    percent: null,
    boxClass: 'border-slate-200/85 bg-slate-50/80 dark:border-slate-700/80 dark:bg-slate-800/60',
    valueClass: 'text-slate-700 dark:text-slate-200',
    barClass: 'bg-slate-300 dark:bg-slate-600',
  }
}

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
  skill?: PracticeHistorySkill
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
  skill,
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
  const theme = SKILL_THEMES[skill ?? 'default']
  const HeaderIcon = theme.icon

  return (
    <section aria-label={title} className={cn('space-y-4', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900/85 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-2xs',
              theme.headerIconWrap,
            )}
          >
            <HeaderIcon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-xl">
                {title}
              </h2>
              {!isLoading && !errorMessage && typeof totalCount === 'number' && (
                <span
                  className={cn(
                    'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold tabular-nums',
                    theme.countPill,
                  )}
                >
                  {totalCount} {countLabel || (isVietnamese ? 'bài đã hoàn thành' : 'completed attempts')}
                </span>
              )}
            </div>
            {subtitle && (
              <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>
        </div>
        {filters && <div className="flex flex-wrap items-center gap-2">{filters}</div>}
      </div>

      {isLoading ? (
        <TableListSkeleton rows={5} />
      ) : errorMessage ? (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-rose-200/90 bg-rose-50/60 p-4 sm:flex-row sm:items-center sm:p-5 dark:border-rose-900/50 dark:bg-rose-950/25"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-200/80 bg-white text-rose-600 dark:border-rose-800/60 dark:bg-rose-950/70 dark:text-rose-400">
              <AlertCircle className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <p className="pt-1 text-sm font-medium text-rose-700 dark:text-rose-300">{errorMessage}</p>
          </div>
          {onRetry && (
            <Button variant="outline" size="sm" onClick={onRetry} className="shrink-0 gap-1.5 rounded-xl cursor-pointer">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isVietnamese ? 'Thử lại' : 'Retry'}</span>
            </Button>
          )}
        </div>
      ) : isEmpty ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-[24px] border border-dashed border-slate-300/90 bg-white/80 px-6 py-14 text-center shadow-2xs dark:border-slate-700/80 dark:bg-slate-900/60">
          <div
            className={cn(
              'flex h-14 w-14 items-center justify-center rounded-2xl border shadow-2xs',
              theme.emptyIconWrap,
            )}
          >
            <HeaderIcon className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="max-w-md text-sm font-medium text-slate-600 dark:text-slate-300">
            {emptyMessage || (isVietnamese ? 'Chưa có bài làm nào được ghi nhận.' : 'No attempts recorded yet.')}
          </p>
          {onEmptyAction && emptyActionLabel && (
            <Button
              className="mt-1 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4f46e5] px-5 text-xs font-bold text-white shadow-xs transition-all hover:brightness-110 cursor-pointer"
              size="sm"
              onClick={onEmptyAction}
            >
              {emptyActionLabel}
            </Button>
          )}
        </div>
      ) : (
        <>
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
  skill?: PracticeHistorySkill
  teacherReview?: TeacherReviewSummary | null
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
  skill,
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
  const theme = SKILL_THEMES[skill ?? 'default']
  const SkillIcon = theme.icon
  const scoreVisual = resolveScoreVisuals(scoreText, scoreToneClass)

  return (
    <article
      onClick={onCardClick}
      tabIndex={onCardClick ? 0 : undefined}
      onKeyDown={
        onCardClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onCardClick()
              }
            }
          : undefined
      }
      className={cn(
        'group relative overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary/30 dark:border-slate-800 dark:bg-slate-900',
        theme.hoverBorder,
        onCardClick && 'cursor-pointer',
      )}
    >
      <div className={cn('absolute inset-y-0 left-0 w-1', theme.strip)} aria-hidden="true" />

      <div className="flex flex-col justify-between gap-4 p-4 pl-5 sm:p-5 sm:pl-6 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:gap-4">
          <div
            className={cn(
              'mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border shadow-2xs transition-transform duration-200 group-hover:scale-105 sm:h-12 sm:w-12',
              theme.iconWrap,
            )}
          >
            <SkillIcon className="h-5 w-5" aria-hidden="true" />
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            {(badges.length > 0 || teacherReview) && (
              <div className="flex flex-wrap items-center gap-1.5">
                <TeacherReviewBadge review={teacherReview} isVietnamese={isVietnamese} />
                {badges.map((badge, i) => (
                  <span
                    key={`${badge.label}-${i}`}
                    className={cn(
                      'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10.5px] leading-tight',
                      resolveBadgeStyle(badge.label),
                      badge.className,
                    )}
                  >
                    {badge.label}
                  </span>
                ))}
              </div>
            )}

            <div className="space-y-0.5">
              <h3 className="break-words text-[15px] font-extrabold tracking-tight text-slate-900 transition-colors group-hover:text-primary dark:text-slate-100 sm:text-base">
                {title}
              </h3>
              {subtitle && (
                <p className="line-clamp-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {subtitle}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {dateTime && (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50/90 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300">
                  <Calendar className="h-3 w-3 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                  <span>{formatHistoryDateTime(dateTime, isVietnamese)}</span>
                </span>
              )}
              {typeof durationSeconds === 'number' && (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50/90 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300">
                  <Clock className="h-3 w-3 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                  <span>{formatHistoryDuration(durationSeconds)}</span>
                </span>
              )}
              {metaItems.map((meta, idx) => (
                <span
                  key={idx}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold',
                    meta.highlight
                      ? 'border-amber-200/90 bg-amber-50/90 font-bold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'border-slate-200/80 bg-slate-50/90 text-slate-600 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300',
                  )}
                >
                  {meta.icon}
                  <span>{meta.text}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5 sm:justify-end lg:shrink-0 lg:gap-3.5 lg:border-t-0 lg:pt-0 dark:border-slate-800/80">
          <div
            className={cn(
              'flex min-w-[116px] flex-col justify-center rounded-xl border px-3.5 py-2',
              scoreVisual.boxClass,
            )}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {isVietnamese ? 'Điểm số' : 'Score'}
            </span>
            <div className={cn('mt-0.5 text-[15px] font-black leading-tight tabular-nums', scoreVisual.valueClass)}>
              {scoreText}
            </div>
            {scoreVisual.percent !== null && (
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700/80">
                <div
                  className={cn('h-full rounded-full transition-all duration-500', scoreVisual.barClass)}
                  style={{
                    width: `${scoreVisual.percent > 0 ? Math.max(6, scoreVisual.percent) : 0}%`,
                  }}
                />
              </div>
            )}
          </div>

          <Button
            variant={actionDisabled ? 'outline' : 'default'}
            size="sm"
            disabled={actionDisabled}
            onClick={(e) => {
              e.stopPropagation()
              onAction()
            }}
            className={cn(
              'group/btn rounded-xl px-3.5 text-xs font-bold transition-all',
              actionDisabled
                ? 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-500'
                : 'cursor-pointer bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-xs hover:brightness-110',
            )}
          >
            <span>{actionLabel}</span>
            <ChevronRight className="h-4 w-4 transition-transform duration-200 group-hover/btn:translate-x-0.5" />
          </Button>
        </div>
      </div>

      {footerNote && (
        <div className="mx-5 mb-4 flex items-center gap-2 rounded-xl border border-slate-200/75 bg-slate-50/80 px-3 py-2 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
          <Info className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span>{footerNote}</span>
        </div>
      )}

      {expandedContent && (
        <div className="border-t border-slate-100 px-5 py-4 dark:border-slate-800">{expandedContent}</div>
      )}
    </article>
  )
}
