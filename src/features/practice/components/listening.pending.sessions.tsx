// Khu vực hiển thị và tiếp tục các phiên luyện nghe đang làm dở theo dạng thẻ tiến độ trực quan.
'use client'

import { useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Camera,
  ChevronDown,
  ChevronUp,
  Clock,
  Headphones,
  MessageSquare,
  Mic,
  PencilLine,
  RefreshCw,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type {
  ListeningKind,
  PendingListeningSession,
} from '@/features/practice/types/listening-lifecycle'

export interface ListeningPendingSessionsProps {
  sessions: PendingListeningSession[]
  isVietnamese: boolean
  isError?: boolean
  onRetry?: () => void
  onResume: (session: PendingListeningSession) => void
}

interface KindStyleMeta {
  icon: LucideIcon
  subtitleVi: string
  subtitleEn: string
  iconBoxClass: string
  badgeClass: string
}

const KIND_STYLE_MAP: Record<ListeningKind, KindStyleMeta> = {
  part1: {
    icon: Camera,
    subtitleVi: 'Mô tả hình ảnh',
    subtitleEn: 'Photographs',
    iconBoxClass:
      'border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400',
    badgeClass:
      'bg-indigo-600 text-white',
  },
  part2: {
    icon: MessageSquare,
    subtitleVi: 'Hỏi & Đáp',
    subtitleEn: 'Q & Response',
    iconBoxClass:
      'border-sky-200/80 bg-sky-50 text-sky-600 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-400',
    badgeClass:
      'bg-sky-600 text-white',
  },
  part3: {
    icon: Users,
    subtitleVi: 'Hội thoại ngắn',
    subtitleEn: 'Conversations',
    iconBoxClass:
      'border-violet-200/80 bg-violet-50 text-violet-600 dark:border-violet-800/60 dark:bg-violet-950/60 dark:text-violet-400',
    badgeClass:
      'bg-violet-600 text-white',
  },
  part4: {
    icon: Mic,
    subtitleVi: 'Bài nói ngắn',
    subtitleEn: 'Short Talks',
    iconBoxClass:
      'border-amber-200/80 bg-amber-50 text-amber-600 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-400',
    badgeClass:
      'bg-amber-600 text-white',
  },
  dictation: {
    icon: PencilLine,
    subtitleVi: 'Chép chính tả',
    subtitleEn: 'Dictation',
    iconBoxClass:
      'border-emerald-200/80 bg-emerald-50 text-emerald-600 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-400',
    badgeClass:
      'bg-emerald-600 text-white',
  },
}

const DEFAULT_VISIBLE_COUNT = 4

function formatSessionTimestamp(isoDate: string, isVietnamese: boolean): string {
  const date = new Date(isoDate)
  if (!Number.isFinite(date.getTime())) return ''
  const locale = isVietnamese ? 'vi-VN' : 'en-US'
  const timeText = date.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  const dateText = date.toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
  return `${timeText} · ${dateText}`
}

export function ListeningPendingSessions({
  sessions,
  isVietnamese,
  isError = false,
  onRetry,
  onResume,
}: ListeningPendingSessionsProps) {
  const [showAll, setShowAll] = useState(false)

  if (isError) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-sm text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/35 dark:text-amber-200"
      >
        <div className="flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>
            {isVietnamese
              ? 'Không tải được danh sách phiên đang làm.'
              : 'Could not load unfinished sessions.'}
          </span>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-card px-3 py-1.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100/70 cursor-pointer dark:border-amber-700 dark:text-amber-200"
          >
            <RefreshCw size={13} />
            <span>
              {isVietnamese
                ? 'Thử lại phiên đang làm'
                : 'Retry unfinished sessions'}
            </span>
          </button>
        )}
      </div>
    )
  }

  if (sessions.length === 0) return null

  const visibleSessions = showAll
    ? sessions
    : sessions.slice(0, DEFAULT_VISIBLE_COUNT)
  const hiddenCount = Math.max(0, sessions.length - DEFAULT_VISIBLE_COUNT)

  return (
    <section
      aria-label={isVietnamese ? 'Phiên đang làm' : 'Unfinished sessions'}
      className="relative overflow-hidden rounded-[22px] border border-indigo-200/75 bg-gradient-to-br from-card via-card to-indigo-50/35 p-4 pl-5 shadow-xs sm:p-5 sm:pl-6 dark:border-indigo-500/25 dark:to-indigo-950/20 space-y-4"
    >
      <div className="absolute bottom-0 left-0 top-0 w-1 bg-gradient-to-b from-[#232DC4] to-[#4F46E5]" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#232DC4] to-[#4F46E5] text-white shadow-sm">
            <Headphones size={17} aria-hidden="true" />
          </span>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-extrabold tracking-tight text-text-primary sm:text-[15px]">
                {isVietnamese
                  ? 'Tiếp tục phiên đang làm'
                  : 'Continue unfinished practice'}
              </h2>
              <span className="inline-flex items-center rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300 tabular-nums">
                {sessions.length} {isVietnamese ? 'phiên' : 'sessions'}
              </span>
            </div>
            <p className="text-xs text-text-tertiary">
              {isVietnamese
                ? 'Chọn một phiên bên dưới để quay lại đúng tiến độ và thời gian đã lưu.'
                : 'Select any session below to resume right where you left off.'}
            </p>
          </div>
        </div>

        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-border/90 bg-card px-3 text-xs font-bold text-text-secondary shadow-2xs transition hover:border-indigo-300 hover:text-indigo-700 cursor-pointer dark:hover:text-indigo-300"
          >
            {showAll ? (
              <>
                <span>{isVietnamese ? 'Thu gọn' : 'Show fewer'}</span>
                <ChevronUp size={14} />
              </>
            ) : (
              <>
                <span>
                  {isVietnamese
                    ? `Xem thêm ${hiddenCount} phiên`
                    : `Show ${hiddenCount} more`}
                </span>
                <ChevronDown size={14} />
              </>
            )}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {visibleSessions.map((row) => {
          const meta = KIND_STYLE_MAP[row.kind]
          const KindIcon = meta.icon
          const safeTotal = Math.max(row.total, 0)
          const progressPercent =
            safeTotal > 0
              ? Math.min(100, Math.round((row.answered / safeTotal) * 100))
              : 0
          const isReadyToSubmit = safeTotal > 0 && row.answered >= safeTotal
          const hasStarted = row.answered > 0
          const timestamp = formatSessionTimestamp(row.updated_at, isVietnamese)

          return (
            <button
              key={`${row.kind}:${row.session_id}`}
              type="button"
              onClick={() => onResume(row)}
              className="group flex flex-col justify-between gap-3 rounded-2xl border border-border/85 bg-card p-3.5 text-left shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-400/90 hover:shadow-md cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${meta.iconBoxClass}`}
                  >
                    <KindIcon size={15} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-extrabold text-text-primary group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors">
                      {row.title}
                    </p>
                    <p className="truncate text-[11px] font-medium text-text-tertiary">
                      {isVietnamese ? meta.subtitleVi : meta.subtitleEn}
                    </p>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                    isReadyToSubmit
                      ? 'border-emerald-200/90 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : hasStarted
                        ? 'border-indigo-200/90 bg-indigo-50 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'border-border/80 bg-surface-subtle text-text-tertiary'
                  }`}
                >
                  {isReadyToSubmit
                    ? isVietnamese
                      ? 'Chờ nộp'
                      : 'Ready'
                    : hasStarted
                      ? isVietnamese
                        ? 'Đang làm'
                        : 'In progress'
                      : isVietnamese
                        ? 'Mới mở'
                        : 'Started'}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="font-medium text-text-secondary">
                    {isVietnamese ? 'Tiến độ' : 'Progress'}
                  </span>
                  <span className="font-extrabold text-text-primary tabular-nums">
                    {row.answered}/{row.total}
                    <span className="ml-1 font-semibold text-text-tertiary">
                      ({progressPercent}%)
                    </span>
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isReadyToSubmit
                        ? 'bg-emerald-500'
                        : 'bg-gradient-to-r from-[#232DC4] to-[#4F46E5]'
                    }`}
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-[11px]">
                <span className="inline-flex min-w-0 items-center gap-1 truncate font-medium text-text-tertiary tabular-nums">
                  <Clock size={11} className="shrink-0" />
                  <span className="truncate">{timestamp}</span>
                </span>

                <span className="inline-flex shrink-0 items-center gap-1 font-bold text-primary transition-transform group-hover:translate-x-0.5">
                  <span>{isVietnamese ? 'Tiếp tục' : 'Resume'}</span>
                  <ArrowRight size={12} />
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}
