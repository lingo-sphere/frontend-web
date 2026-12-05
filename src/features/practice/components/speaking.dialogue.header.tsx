// Thanh tiêu đề studio cho màn hình hội thoại Speaking đang diễn ra.
'use client'

import { ArrowLeft, CheckCircle2, Clock } from 'lucide-react'
import type {
  DifficultyLevel,
  DialogueScenario,
  SpeakingExercise,
} from '@/features/practice/types/speaking'

export interface SpeakingDialogueHeaderProps {
  exercise: SpeakingExercise
  scenario: DialogueScenario | null | undefined
  selectedDifficulty: DifficultyLevel
  isVietnamese: boolean
  elapsedSeconds: number
  formatTimer: (seconds: number) => string
  currentTurnIndex: number
  totalTurns: number
  isFinished: boolean
  onBackClick: () => void
}

interface DifficultyBadgeStyle {
  labelVi: string
  labelEn: string
  dotClass: string
  pillClass: string
}

const DIFFICULTY_BADGES: Record<DifficultyLevel, DifficultyBadgeStyle> = {
  EASY: {
    labelVi: 'Dễ',
    labelEn: 'Easy',
    dotClass: 'bg-emerald-500',
    pillClass:
      'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  MEDIUM: {
    labelVi: 'Trung bình',
    labelEn: 'Medium',
    dotClass: 'bg-amber-500',
    pillClass:
      'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300',
  },
  HARD: {
    labelVi: 'Khó',
    labelEn: 'Hard',
    dotClass: 'bg-rose-500',
    pillClass:
      'border-rose-200/80 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300',
  },
}

export function SpeakingDialogueHeader({
  exercise,
  scenario,
  selectedDifficulty,
  isVietnamese,
  elapsedSeconds,
  formatTimer,
  currentTurnIndex,
  totalTurns,
  isFinished,
  onBackClick,
}: SpeakingDialogueHeaderProps) {
  const difficulty = DIFFICULTY_BADGES[selectedDifficulty]
  const safeTotal = Math.max(totalTurns, 1)
  const displayTurn = isFinished
    ? safeTotal
    : Math.min(currentTurnIndex + 1, safeTotal)
  const progressPercent = isFinished
    ? 100
    : Math.round((displayTurn / safeTotal) * 100)

  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border/80 bg-card/95 px-4 py-3 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          data-practice-action="exit"
          onClick={onBackClick}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-border/90 bg-surface px-3.5 text-xs font-semibold text-text-secondary shadow-2xs transition-all hover:border-primary/40 hover:text-text-primary cursor-pointer"
        >
          <ArrowLeft size={15} />
          <span>{isVietnamese ? 'Thoát' : 'Exit'}</span>
        </button>

        <div className="hidden h-7 w-px shrink-0 bg-border/80 sm:block" />

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-[15px] font-extrabold tracking-tight text-text-primary sm:text-base">
              {exercise.title}
            </h1>
            {exercise.cefr_level && (
              <span className="hidden shrink-0 items-center rounded-md border border-indigo-200/80 bg-indigo-50 px-2 py-0.5 text-[10.5px] font-extrabold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300 sm:inline-flex">
                CEFR {exercise.cefr_level}
              </span>
            )}
          </div>
          <p className="truncate text-xs text-text-secondary">
            {isVietnamese
              ? scenario?.setting_vi || scenario?.setting
              : scenario?.setting || scenario?.setting_vi}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
        {totalTurns > 0 && (
          <div className="hidden items-center gap-2.5 rounded-xl border border-border/80 bg-surface-subtle/60 px-3 py-1.5 md:flex">
            <span className="text-[11.5px] font-bold text-text-secondary tabular-nums">
              {isVietnamese ? 'Lượt' : 'Turn'}{' '}
              <span className="text-text-primary">{displayTurn}</span>/
              {totalTurns}
            </span>
            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-border/80">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#232DC4] to-[#4F46E5] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        <span
          className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11.5px] font-bold ${difficulty.pillClass}`}
        >
          <span className={`h-2 w-2 rounded-full ${difficulty.dotClass}`} />
          <span>{isVietnamese ? difficulty.labelVi : difficulty.labelEn}</span>
        </span>

        <div className="inline-flex items-center gap-1.5 rounded-xl border border-border/90 bg-surface px-3 py-1.5 text-xs font-bold text-text-primary shadow-2xs tabular-nums">
          {isFinished ? (
            <CheckCircle2 size={14} className="text-emerald-600" />
          ) : (
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
          )}
          <Clock size={13} className="text-primary" />
          <span>{formatTimer(elapsedSeconds)}</span>
        </div>
      </div>
    </header>
  )
}
