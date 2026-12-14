// Thanh tiêu đề studio cho màn hình làm bài luyện đọc Reading kèm đồng hồ, tiến độ và nút nộp bài.
'use client'

import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  Save,
} from 'lucide-react'
import { AnimatedTimer } from '@/components/animated.timer'
import { formatReadingTypeLabel } from '@/features/practice/lib/reading-display'
import { useLanguage } from '@/hooks/use.language'
import type {
  ReadingPassage,
  ReadingType,
} from '@/features/practice/types/reading'
import { tUi } from '@/i18n/ui.text'

export interface ReadingWorkspaceHeaderProps {
  passage: ReadingPassage
  readingType: ReadingType
  questionsCount: number
  answeredCount: number
  elapsedTime: number
  isReady: boolean
  isSubmitting: boolean
  isSubmitted: boolean
  isPending: boolean
  error: string
  saveError: string
  onBack: () => void
  onSave: () => void
  onSubmit: () => void
}

const READING_TYPE_META: Record<
  ReadingType,
  { label: string; badgeClass: string }
> = {
  PART_6: {
    label: 'TOEIC Part 6',
    badgeClass:
      'border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-300',
  },
  PART_7: {
    label: 'TOEIC Part 7',
    badgeClass:
      'border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
  REAL_WORLD_TASK: {
    get label() { return tUi('Nhiệm vụ thực tế') },
    badgeClass:
      'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  INFO_MATCHING: {
    get label() { return tUi('Nối thông tin') },
    badgeClass:
      'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300',
  },
}

export function ReadingWorkspaceHeader({
  passage,
  readingType,
  questionsCount,
  answeredCount,
  elapsedTime,
  isReady,
  isSubmitting,
  isSubmitted,
  isPending,
  error,
  saveError,
  onBack,
  onSave,
  onSubmit,
}: ReadingWorkspaceHeaderProps) {
  const { isVietnamese: isVi } = useLanguage()
  const typeMeta = READING_TYPE_META[readingType]
  const typeLabel = formatReadingTypeLabel(readingType, isVi)
  const progressPercent =
    questionsCount > 0 ? Math.round((answeredCount / questionsCount) * 100) : 0
  const passageTitle = isVi ? (passage.title_vi || passage.title) : (passage.title || passage.title_vi)

  return (
    <div className="shrink-0 space-y-2">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 bg-card/95 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <button
            type="button"
            data-practice-action="exit"
            onClick={onBack}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-border/90 bg-surface px-3.5 text-xs font-semibold text-text-secondary shadow-2xs transition-all hover:border-primary/40 hover:text-text-primary cursor-pointer"
          >
            <ArrowLeft size={15} />
            <span>{isVi ? 'Quay lại' : 'Back'}</span>
          </button>

          <div className="hidden h-7 w-px shrink-0 bg-border/80 sm:block" />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-[15px] font-extrabold tracking-tight text-text-primary sm:text-base">
                {passageTitle}
              </h1>
              <span
                className={`hidden shrink-0 items-center rounded-md border px-2 py-0.5 text-[10.5px] font-extrabold sm:inline-flex ${typeMeta.badgeClass}`}
              >
                {typeLabel}
              </span>
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11.5px] font-medium text-text-tertiary">
              <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10.5px] font-extrabold text-primary">
                CEFR {passage.cefr_level || 'B1'}
              </span>
              <span>• {passage.word_count || 0} {isVi ? 'từ' : 'words'}</span>
              <span>• {questionsCount} {isVi ? 'câu hỏi' : 'questions'}</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:gap-2.5">
          {questionsCount > 0 && (
            <div className="hidden items-center gap-2.5 rounded-xl border border-border/80 bg-surface-subtle/65 px-3 py-1.5 xl:flex">
              <span className="text-[11.5px] font-bold text-text-secondary tabular-nums">
                {isVi ? 'Đã làm' : 'Done'}{' '}
                <span className="text-text-primary">{answeredCount}</span>/
                {questionsCount}
              </span>
              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-border/80">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#232DC4] to-[#4F46E5] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}

          {isSubmitted ? (
            <span
              role="timer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              <CheckCircle2 size={14} />
              <span>{isVi ? 'Đã hoàn tất' : 'Completed'}</span>
            </span>
          ) : (
            <div className="inline-flex h-9 items-center gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3 text-indigo-700 shadow-2xs dark:border-indigo-800/60 dark:bg-indigo-950/50 dark:text-indigo-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-600" />
              </span>
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <AnimatedTimer
                seconds={elapsedTime}
                showIcon={false}
                size="sm"
                isWarningThreshold={0}
                className="border-0 bg-transparent p-0 font-mono text-xs font-extrabold text-inherit shadow-none"
              />
            </div>
          )}

          <button
            type="button"
            data-practice-action="save"
            disabled={!isReady || isSubmitting || isSubmitted || isPending}
            onClick={onSave}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/90 bg-surface px-3.5 text-xs font-semibold text-text-secondary shadow-2xs transition-all hover:border-primary/40 hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            <Save size={14} />
            <span>{isVi ? 'Lưu tiến độ' : 'Save Draft'}</span>
          </button>

          <button
            type="button"
            data-practice-action="submit"
            onClick={onSubmit}
            disabled={
              isSubmitting || questionsCount === 0 || isSubmitted || !isReady
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4F46E5] px-4 text-xs font-extrabold text-white shadow-md shadow-indigo-600/20 transition-all hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            <span>
              {isSubmitted
                ? (isVi ? 'Đã nộp' : 'Submitted')
                : isPending
                  ? (isVi ? 'Thử nộp lại' : 'Retry Submit')
                  : `${isVi ? 'Nộp bài' : 'Submit'} (${answeredCount}/${questionsCount})`}
            </span>
          </button>
        </div>
      </header>

      {(error || saveError) && (
        <div className="space-y-2 px-4 sm:px-6">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300"
            >
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {saveError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs font-medium text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-200"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle size={15} className="shrink-0" />
                <span>{saveError}</span>
              </div>
              <div className="flex items-center gap-3 font-bold">
                <button
                  type="button"
                  onClick={onSave}
                  className="underline hover:text-amber-950 cursor-pointer"
                >
                  {isVi ? 'Đồng bộ lại' : 'Retry Sync'}
                </button>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="underline hover:text-amber-950 cursor-pointer"
                >
                  {isVi ? 'Tải lại phiên' : 'Reload Session'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
