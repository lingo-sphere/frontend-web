// Thanh tiêu đề toàn chiều rộng cho phòng luyện tập Ngữ pháp kèm đồng hồ, cấp độ CEFR và tiến độ câu.
'use client'

import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react'
import { AnimatedTimer } from '@/components/animated.timer'
import type { GrammarSession } from '@/features/practice/types/grammar-practice'
import { tUi } from '@/i18n/ui.text'

export interface GrammarWorkspaceHeaderProps {
  session: GrammarSession
  currentIndex: number
  totalQuestions: number
  correctCount: number
  incorrectCount: number
  seconds: number
  backLabel?: string
  isExitDisabled: boolean
  error: string
  saveError: string
  onExitClick: () => void
  onRetrySave: () => void
}

function getCefrBadgeClass(level: string): string {
  const normalized = level.toUpperCase()
  if (normalized === 'A1' || normalized === 'A2') {
    return 'bg-emerald-600 text-white'
  }
  if (normalized === 'B1' || normalized === 'B2') {
    return 'bg-indigo-600 text-white'
  }
  return 'bg-violet-600 text-white'
}

export function GrammarWorkspaceHeader({
  session,
  currentIndex,
  totalQuestions,
  correctCount,
  incorrectCount,
  seconds,
  backLabel,
  isExitDisabled,
  error,
  saveError,
  onExitClick,
  onRetrySave,
}: GrammarWorkspaceHeaderProps) {
  const checkedTotal = correctCount + incorrectCount
  const progressPercent =
    totalQuestions > 0
      ? Math.round(((currentIndex + 1) / totalQuestions) * 100)
      : 0

  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/85 bg-card/95 px-4 py-3 shadow-xs backdrop-blur-md sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <button
            type="button"
            data-practice-action="exit"
            onClick={onExitClick}
            disabled={isExitDisabled}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-border/90 bg-surface px-3.5 text-xs font-semibold text-text-secondary shadow-2xs transition-all hover:border-primary/40 hover:text-text-primary disabled:opacity-50 cursor-pointer"
          >
            <ArrowLeft size={15} />
            <span>{backLabel || tUi('Thoát')}</span>
          </button>

          <div className="hidden h-7 w-px shrink-0 bg-border/80 sm:block" />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`shrink-0 rounded-lg px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide shadow-2xs ${getCefrBadgeClass(session.cefr_level)}`}
              >
                {session.cefr_level}
              </span>
              <h1 className="truncate text-[15px] font-extrabold tracking-tight text-text-primary sm:text-base">
                {session.topic_name_vi || session.topic_name_en}
              </h1>
            </div>
            {session.topic_name_en &&
              session.topic_name_vi &&
              session.topic_name_en !== session.topic_name_vi && (
                <p className="mt-0.5 truncate text-xs text-text-tertiary">
                  {session.topic_name_en}
                </p>
              )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:gap-2.5">
          {checkedTotal > 0 && (
            <div className="hidden items-center gap-1.5 md:flex">
              <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-[11.5px] font-bold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300 tabular-nums">
                <CheckCircle2 size={13} />
                <span>{correctCount} {tUi('đúng')}</span>
              </span>
              {incorrectCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-xl border border-rose-200/80 bg-rose-50 px-2.5 py-1 text-[11.5px] font-bold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300 tabular-nums">
                  <XCircle size={13} />
                  <span>{incorrectCount} sai</span>
                </span>
              )}
            </div>
          )}

          <div className="hidden items-center gap-2.5 rounded-xl border border-border/80 bg-surface-subtle/65 px-3 py-1.5 sm:flex">
            <span className="text-[11.5px] font-bold text-text-secondary tabular-nums">
              {tUi('Câu')} <span className="text-text-primary">{currentIndex + 1}</span>/
              {totalQuestions}
            </span>
            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-border/80">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#232DC4] to-[#4F46E5] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="inline-flex h-9 items-center gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3 text-indigo-700 shadow-2xs dark:border-indigo-800/60 dark:bg-indigo-950/50 dark:text-indigo-300">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-600" />
            </span>
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <AnimatedTimer
              seconds={seconds}
              showIcon={false}
              size="sm"
              isWarningThreshold={0}
              className="border-0 bg-transparent p-0 font-mono text-xs font-extrabold text-inherit shadow-none"
            />
          </div>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300"
        >
          <AlertCircle size={15} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {saveError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-2.5 text-xs font-medium text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-200"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle size={15} className="shrink-0" />
            <span>{saveError}</span>
          </div>
          <div className="flex items-center gap-3 font-bold">
            <button
              type="button"
              className="underline hover:text-amber-950 cursor-pointer"
              onClick={onRetrySave}
            >
              {tUi('Đồng bộ lại')}
            </button>
            <button
              type="button"
              className="underline hover:text-amber-950 cursor-pointer"
              onClick={() => window.location.reload()}
            >
              {tUi('Tải lại phiên')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
