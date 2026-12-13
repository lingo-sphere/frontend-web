// Header thanh điều hướng, đếm ngược thời gian hoạt họa và nộp bài thi TOEIC.
'use client'

import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/button'
import { AnimatedTimer } from '@/components/animated.timer'

interface ToeicExamHeaderProps {
  title: string
  currentQuestionIndex: number
  totalQuestions: number
  stageLabel?: string
  stagePosition?: number
  stageTotal?: number
  submitLabel?: string
  submitDisabled?: boolean
  timerPaused?: boolean
  timedMode: boolean
  timeRemaining: number
  isVietnamese: boolean
  onBackToModeSelect: () => void
  onSubmit: () => void
}

export function ToeicExamHeader({
  title,
  currentQuestionIndex,
  totalQuestions,
  stageLabel,
  stagePosition,
  stageTotal,
  submitLabel,
  submitDisabled = false,
  timerPaused = false,
  timedMode,
  timeRemaining,
  isVietnamese,
  onBackToModeSelect,
  onSubmit,
}: ToeicExamHeaderProps) {
  const safeTimeRemaining = Math.max(0, timeRemaining)
  const hasStageProgress =
    Boolean(stageLabel) &&
    typeof stagePosition === 'number' &&
    typeof stageTotal === 'number' &&
    stageTotal > 0

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-md shadow-xs">
      <div className="w-full flex h-14 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <Button variant="ghost" size="icon" onClick={onBackToModeSelect} className="cursor-pointer shrink-0">
            <ArrowLeft size={20} />
          </Button>
          <div className="min-w-0">
            <h1 className="text-[14px] font-semibold text-text-primary truncate">{title}</h1>
            <p className="text-[11px] text-text-tertiary tabular-nums truncate">
              {hasStageProgress
                ? `${stageLabel} · ${isVietnamese ? 'Câu' : 'Question'} ${stagePosition}/${stageTotal}`
                : stageLabel
                  ? `${stageLabel} · ${totalQuestions} ${isVietnamese ? 'câu' : 'questions'}`
                  : `${isVietnamese ? 'Câu' : 'Question'} ${currentQuestionIndex + 1} / ${totalQuestions}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {timedMode && (
            <AnimatedTimer
              seconds={safeTimeRemaining}
              size="md"
              isWarningThreshold={timerPaused ? 0 : 300}
              criticalThreshold={60}
            />
          )}
          {timedMode && timerPaused && (
            <span className="text-xs text-text-secondary">{isVietnamese ? 'Đã dừng giờ' : 'Timer stopped'}</span>
          )}
          <Button size="sm" className="gap-1 bg-primary hover:bg-primary-hover cursor-pointer" onClick={onSubmit} disabled={submitDisabled}>
            {submitLabel ?? (isVietnamese ? 'Nộp bài' : 'Submit')}
          </Button>
        </div>
      </div>
    </header>
  )
}
