// Thẻ tổng quan điểm số, thanh điều hướng và 4 tiêu chí chấm điểm cho trang kết quả luyện viết Writing.
'use client'

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/button'
import { Badge } from '@/components/badge'
import { writingScoreLabel } from '@/features/practice/lib/writing-score'
import type {
  WritingExercise,
  WritingSubmission,
} from '@/features/practice/types/writing'

export interface WritingSubScoreItem {
  label: string
  score: number
}

export interface WritingScoreSource {
  raw_score?: number | null
  max_score?: number | null
  overall_score?: number | null
}

export interface WritingResultHeroProps {
  submission: WritingSubmission
  exercise: WritingExercise
  scoreSource: WritingScoreSource
  subScores: WritingSubScoreItem[]
  wordCount: number
  minWordsMet: boolean
  writingDurationText: string
  errorsCount: number
  submittedAtText: string
  toeic: boolean
  vi: boolean
  onBack: () => void
  onTryAgain: () => void
  onNextExercise: () => void
}

function resolveScorePalette(score: number): {
  stroke: string
  bar: string
  pill: string
  labelVi: string
  labelEn: string
} {
  if (score >= 80) {
    return {
      stroke: '#4f46e5',
      bar: 'bg-indigo-600 dark:bg-indigo-500',
      pill: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/70',
      labelVi: 'Xuất sắc',
      labelEn: 'Excellent',
    }
  }
  if (score >= 60) {
    return {
      stroke: '#3b82f6',
      bar: 'bg-blue-500',
      pill: 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/70',
      labelVi: 'Khá tốt',
      labelEn: 'Good',
    }
  }
  if (score >= 45) {
    return {
      stroke: '#f59e0b',
      bar: 'bg-amber-500',
      pill: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/70',
      labelVi: 'Cần rèn thêm',
      labelEn: 'Developing',
    }
  }
  return {
    stroke: '#f43f5e',
    bar: 'bg-rose-500',
    pill: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/70',
    labelVi: 'Cần cải thiện',
    labelEn: 'Needs work',
  }
}

function resolveCriterionTone(value: number): {
  bar: string
  numberText: string
} {
  if (value >= 80) {
    return {
      bar: 'bg-indigo-600 dark:bg-indigo-500',
      numberText: 'text-indigo-700 dark:text-indigo-300',
    }
  }
  if (value >= 60) {
    return {
      bar: 'bg-blue-500',
      numberText: 'text-blue-700 dark:text-blue-300',
    }
  }
  if (value >= 40) {
    return {
      bar: 'bg-amber-500',
      numberText: 'text-amber-700 dark:text-amber-300',
    }
  }
  return {
    bar: 'bg-rose-500',
    numberText: 'text-rose-600 dark:text-rose-400',
  }
}

export function WritingResultHero({
  submission,
  exercise,
  scoreSource,
  subScores,
  wordCount,
  minWordsMet,
  writingDurationText,
  errorsCount,
  submittedAtText,
  toeic,
  vi,
  onBack,
  onTryAgain,
  onNextExercise,
}: WritingResultHeroProps) {
  const effectivePercent = (() => {
    if (
      typeof scoreSource.raw_score === 'number' &&
      typeof scoreSource.max_score === 'number' &&
      scoreSource.max_score > 0
    ) {
      return Math.round((scoreSource.raw_score / scoreSource.max_score) * 100)
    }
    if (typeof scoreSource.overall_score === 'number') {
      return Math.round(scoreSource.overall_score)
    }
    return Math.round(submission.overall_score || 0)
  })()

  const clampedScore = Math.min(100, Math.max(0, effectivePercent))
  const palette = resolveScorePalette(clampedScore)
  const radius = 46
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (clampedScore / 100) * circumference
  const scoreDisplay = writingScoreLabel(scoreSource)
  const isBandDisplay =
    typeof scoreSource.raw_score === 'number' &&
    typeof scoreSource.max_score === 'number'

  return (
    <section className="w-full overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-sm">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#232DC4] via-[#4f46e5] to-[#7c3aed]" />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-surface-subtle/40 px-5 py-3.5 sm:px-6 lg:px-7">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border/80 bg-surface px-3 py-1.5 text-xs font-semibold text-text-secondary shadow-2xs transition hover:border-primary/40 hover:text-primary cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>{vi ? 'Quay lại danh sách' : 'Back to exercises'}</span>
          </button>

          <span className="hidden h-4 w-px bg-border sm:inline-block" />

          <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-primary">
            {toeic
              ? vi
                ? 'Nhiệm vụ TOEIC Writing'
                : 'TOEIC Writing'
              : vi
                ? 'Giao tiếp thực tế'
                : 'Practical Writing'}
          </span>

          {exercise.cefr_level && (
            <Badge variant="secondary" className="text-[11px] font-bold">
              CEFR {exercise.cefr_level}
            </Badge>
          )}

          {submittedAtText && (
            <span className="text-xs font-medium text-text-tertiary">
              · {submittedAtText}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onTryAgain}
            className="flex items-center gap-1.5 rounded-xl cursor-pointer"
          >
            <RotateCcw size={14} />
            <span>{vi ? 'Luyện lại' : 'Try again'}</span>
          </Button>
          <Button
            size="sm"
            onClick={onNextExercise}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-sm hover:brightness-105 cursor-pointer"
          >
            <span>{vi ? 'Bài tiếp theo' : 'Next exercise'}</span>
            <ChevronRight size={15} />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-center gap-6 p-5 sm:p-6 lg:grid-cols-12 lg:p-7">
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center lg:col-span-6">
          <div className="relative flex h-[118px] w-[118px] shrink-0 items-center justify-center rounded-2xl border border-border/80 bg-gradient-to-br from-surface-subtle/85 to-surface p-2 shadow-xs">
            <svg
              className="h-full w-full -rotate-90"
              viewBox="0 0 112 112"
              aria-hidden="true"
            >
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="9"
                className="text-border/70"
              />
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke={palette.stroke}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[9px] font-extrabold uppercase tracking-wider text-text-tertiary">
                {toeic ? 'TOEIC' : vi ? 'Tổng điểm' : 'Score'}
              </span>
              <span className="text-2xl font-black leading-none tracking-tight text-text-primary tabular-nums">
                {isBandDisplay ? scoreDisplay : clampedScore}
              </span>
              {!isBandDisplay && (
                <span className="mt-0.5 text-[10px] font-bold text-text-tertiary">
                  / 100
                </span>
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${palette.pill}`}
              >
                <Sparkles size={11} />
                <span>{vi ? palette.labelVi : palette.labelEn}</span>
              </span>
              {exercise.min_words && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    minWordsMet
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300'
                  }`}
                >
                  <CheckCircle2 size={11} />
                  <span>
                    {minWordsMet
                      ? vi
                        ? 'Đạt số từ mục tiêu'
                        : 'Word target met'
                      : vi
                        ? 'Chưa đủ số từ'
                        : 'Below word target'}
                  </span>
                </span>
              )}
            </div>

            <h1 className="text-xl font-black leading-snug tracking-tight text-text-primary sm:text-2xl">
              {vi && exercise.title_vi ? exercise.title_vi : exercise.title}
            </h1>

            <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-surface-subtle/70 px-3 py-1.5">
                <FileText size={13} className="text-primary" />
                <strong className="font-bold text-text-primary tabular-nums">
                  {wordCount} {vi ? 'từ' : 'words'}
                </strong>
                {exercise.min_words ? (
                  <span className="text-text-tertiary">
                    ({vi ? 'mục tiêu' : 'target'}: {exercise.min_words}+)
                  </span>
                ) : null}
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-surface-subtle/70 px-3 py-1.5">
                <Clock size={13} className="text-primary" />
                <strong className="font-bold text-text-primary tabular-nums">
                  {writingDurationText}
                </strong>
                <span>{vi ? 'làm bài' : 'writing'}</span>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-surface-subtle/70 px-3 py-1.5">
                <AlertCircle
                  size={13}
                  className={
                    errorsCount > 0 ? 'text-rose-500' : 'text-emerald-600'
                  }
                />
                <strong className="font-bold text-text-primary tabular-nums">
                  {errorsCount}
                </strong>
                <span>{vi ? 'góp ý sửa lỗi' : 'corrections'}</span>
              </span>
            </div>
          </div>
        </div>

        {subScores.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-6">
            {subScores.map((item) => {
              const value = Math.min(100, Math.max(0, Math.round(item.score)))
              const tone = resolveCriterionTone(value)
              return (
                <div
                  key={item.label}
                  className="flex flex-col justify-between rounded-2xl border border-border/75 bg-surface-subtle/55 p-3.5 shadow-2xs transition hover:border-border"
                >
                  <span className="text-[11.5px] font-bold text-text-secondary">
                    {item.label}
                  </span>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span
                      className={`text-2xl font-black tracking-tight tabular-nums ${tone.numberText}`}
                    >
                      {value}
                    </span>
                    <span className="text-[11px] font-semibold text-text-tertiary">
                      /100
                    </span>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-border/70">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${tone.bar}`}
                      style={{ width: `${value}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
