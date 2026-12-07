// Thanh tiêu đề studio cho phiên học từ vựng gồm nút thoát, tiến độ, chọn chế độ học và đồng hồ.
'use client'

import { memo, useEffect, useState } from 'react'
import {
  AlertCircle,
  Brain,
  Check,
  CheckSquare,
  ChevronDown,
  FileText,
  Headphones,
  Keyboard,
  Layers,
  RefreshCw,
  RotateCcw,
  Timer,
  X,
  type LucideIcon,
} from 'lucide-react'

export interface VocabularySessionHeaderProps {
  deckTitle?: string
  mode: string
  modeLabel: string
  selectedMode: string
  showModeMenu: boolean
  displayCardNumber: number
  totalCount: number
  resolvedCount: number
  progressPercent: number
  isRelearning: boolean
  elapsedTimerText?: string
  initialElapsedSeconds?: number
  isTimerRunning?: boolean
  autoAdvance: boolean
  isModeDisabled: boolean
  isVietnamese: boolean
  error: string
  audioNotice: string
  questionNotice?: string
  onInitiateExit: () => void
  onToggleModeMenu: () => void
  onCloseModeMenu: () => void
  onSelectMode: (modeId: string) => void
  onToggleAutoAdvance: (checked: boolean) => void
  onRetryError: () => void
}

interface ModeOptionItem {
  id: string
  icon: LucideIcon
  vi: string
  en: string
}

const MODE_OPTIONS: readonly ModeOptionItem[] = [
  {
    id: 'SMART_ADAPTIVE',
    icon: Brain,
    vi: 'Thích ứng thông minh',
    en: 'Smart Adaptive',
  },
  {
    id: 'FLASHCARD_ONLY',
    icon: Layers,
    vi: 'Học thẻ (Flashcard)',
    en: 'Flashcard Only',
  },
  {
    id: 'QUIZ_ONLY',
    icon: CheckSquare,
    vi: 'Trắc nghiệm',
    en: 'Multiple Choice',
  },
  {
    id: 'TYPE_ONLY',
    icon: Keyboard,
    vi: 'Gõ từ vựng',
    en: 'Type Word',
  },
  {
    id: 'LISTEN_ONLY',
    icon: Headphones,
    vi: 'Nghe & Gõ',
    en: 'Listen & Type',
  },
  {
    id: 'CONTEXT_ONLY',
    icon: FileText,
    vi: 'Điền ngữ cảnh',
    en: 'Context Cloze',
  },
]

function formatTimerText(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

const SessionTimerBadge = memo(function SessionTimerBadge({
  initialElapsedSeconds = 0,
  isRunning = false,
  fallbackText,
  isVietnamese,
}: {
  initialElapsedSeconds?: number
  isRunning?: boolean
  fallbackText?: string
  isVietnamese: boolean
}) {
  const [seconds, setSeconds] = useState(initialElapsedSeconds)

  useEffect(() => {
    setSeconds(initialElapsedSeconds)
  }, [initialElapsedSeconds])

  useEffect(() => {
    if (!isRunning) return
    const timer = setInterval(() => {
      if (!document.hidden) setSeconds((prev) => prev + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [isRunning])

  return (
    <div
      title={isVietnamese ? 'Thời gian học phiên này' : 'Session study timer'}
      className="vocabulary-study-timer inline-flex h-9 items-center gap-1.5 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3 font-mono text-xs font-extrabold text-indigo-700 shadow-2xs dark:border-indigo-800/60 dark:bg-indigo-950/50 dark:text-indigo-300 tabular-nums"
    >
      <Timer size={14} className="text-primary" />
      <span>{fallbackText ?? formatTimerText(seconds)}</span>
    </div>
  )
})

export function VocabularySessionHeader({
  deckTitle,
  mode,
  modeLabel,
  selectedMode,
  showModeMenu,
  displayCardNumber,
  totalCount,
  resolvedCount,
  progressPercent,
  isRelearning,
  elapsedTimerText,
  initialElapsedSeconds = 0,
  isTimerRunning = false,
  autoAdvance,
  isModeDisabled,
  isVietnamese,
  error,
  audioNotice,
  questionNotice,
  onInitiateExit,
  onToggleModeMenu,
  onCloseModeMenu,
  onSelectMode,
  onToggleAutoAdvance,
  onRetryError,
}: VocabularySessionHeaderProps) {
  return (
    <div className="space-y-3">
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200/90 bg-rose-50/85 px-4 py-2.5 text-xs text-rose-800 shadow-2xs dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0 text-rose-600" />
            <span className="font-semibold">{error}</span>
          </div>
          <button
            type="button"
            onClick={onRetryError}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 text-xs font-bold text-white shadow-2xs transition hover:bg-rose-700 cursor-pointer"
          >
            <RefreshCw size={12} />
            <span>{isVietnamese ? 'Thử lại' : 'Retry'}</span>
          </button>
        </div>
      )}

      {audioNotice && (
        <p
          role="status"
          className="rounded-xl border border-border/80 bg-surface-subtle/60 px-3.5 py-2 text-xs font-medium text-text-secondary"
        >
          {audioNotice}
        </p>
      )}

      {questionNotice && (
        <p
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50/75 px-3.5 py-2 text-xs font-semibold text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/35 dark:text-amber-200"
        >
          {questionNotice}
        </p>
      )}

      <header className="vocabulary-study-header flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/85 bg-card/95 px-4 py-3 shadow-xs backdrop-blur-md sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <button
            type="button"
            aria-label={
              isVietnamese ? 'Tạm dừng phiên học' : 'Pause study session'
            }
            onClick={onInitiateExit}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-border/90 bg-surface px-3 text-xs font-semibold text-text-secondary shadow-2xs transition hover:border-primary/40 hover:text-text-primary cursor-pointer"
          >
            <X size={16} />
            <span className="hidden sm:inline">
              {isVietnamese ? 'Thoát' : 'Exit'}
            </span>
          </button>

          <div className="hidden h-7 w-px shrink-0 bg-border/80 sm:block" />

          <div className="min-w-0">
            {deckTitle && (
              <p className="hidden truncate text-xs font-semibold text-text-tertiary sm:block">
                {deckTitle}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-extrabold tracking-tight text-text-primary sm:text-[15px] tabular-nums">
                {mode === 'FLASHCARD'
                  ? isVietnamese
                    ? `Thẻ ${displayCardNumber} / ${totalCount}`
                    : `Card ${displayCardNumber} / ${totalCount}`
                  : isVietnamese
                    ? `Câu ${displayCardNumber} / ${totalCount}`
                    : `Question ${displayCardNumber} / ${totalCount}`}
              </span>

              {isRelearning && (
                <span
                  className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-amber-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300"
                  title={
                    isVietnamese
                      ? 'Đang ôn lại thẻ chưa thuộc'
                      : 'Relearning weak cards'
                  }
                >
                  <RotateCcw size={11} className="stroke-[2.5]" />
                  <span>{isVietnamese ? 'Ôn lại' : 'Review'}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <div className="vocabulary-study-preferences hidden items-center md:flex">
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-border/80 bg-surface-subtle/60 px-3 text-xs font-semibold text-text-secondary transition hover:border-border hover:text-text-primary">
              <input
                type="checkbox"
                checked={autoAdvance}
                onChange={(event) => onToggleAutoAdvance(event.target.checked)}
                className="h-3.5 w-3.5 accent-primary cursor-pointer"
              />
              <span className="whitespace-nowrap">
                {mode === 'FLASHCARD'
                  ? isVietnamese
                    ? 'Tự chuyển sau đánh giá'
                    : 'Auto-advance'
                  : isVietnamese
                    ? 'Tự chuyển khi đúng'
                    : 'Auto-advance'}
              </span>
            </label>
          </div>

          <div className="relative">
            <button
              type="button"
              disabled={isModeDisabled}
              aria-expanded={showModeMenu}
              onClick={onToggleModeMenu}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-indigo-200/80 bg-indigo-50/75 px-3 text-xs font-extrabold text-indigo-700 transition hover:bg-indigo-100/80 disabled:opacity-50 dark:border-indigo-800/60 dark:bg-indigo-950/50 dark:text-indigo-300 cursor-pointer"
              title={
                isVietnamese
                  ? 'Nhấn để đổi chế độ học'
                  : 'Click to switch learning mode'
              }
            >
              <Brain size={14} />
              <span>{modeLabel}</span>
              <ChevronDown
                size={13}
                className={`transition-transform duration-200 ${
                  showModeMenu ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showModeMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={onCloseModeMenu}
                />
                <div className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-border bg-card p-2 shadow-xl animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-2.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary">
                    {isVietnamese ? 'Chọn chế độ học' : 'Select Mode'}
                  </div>
                  <div className="space-y-1">
                    {MODE_OPTIONS.map((opt) => {
                      const ModeIcon = opt.icon
                      const isActive = selectedMode === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onSelectMode(opt.id)}
                          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-[13px] font-semibold transition cursor-pointer ${
                            isActive
                              ? 'bg-gradient-to-r from-[#232DC4] to-[#4f46e5] font-bold text-white shadow-xs'
                              : 'text-text-primary hover:bg-surface-hover'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <ModeIcon size={15} />
                            <span>{isVietnamese ? opt.vi : opt.en}</span>
                          </span>
                          {isActive && (
                            <Check size={14} className="stroke-[3]" />
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          <SessionTimerBadge
            initialElapsedSeconds={initialElapsedSeconds}
            isRunning={isTimerRunning}
            fallbackText={elapsedTimerText}
            isVietnamese={isVietnamese}
          />
        </div>
      </header>

      <div className="vocabulary-study-progress h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#232DC4] via-[#3441DC] to-[#4f46e5] transition-all duration-500"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </div>
  )
}
