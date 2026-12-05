// Thẻ tổng quan điểm số, thanh điều hướng và biểu đồ 6 tiêu chí cho trang kết quả luyện nói Speaking.
'use client'

import {
  ArrowLeft,
  RotateCcw,
  ChevronRight,
  Clock,
  MessageSquare,
  FileText,
  AlertCircle,
  Trophy,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/button'
import { Badge } from '@/components/badge'
import type { SpeakingAttempt, SpeakingExercise } from '@/features/practice/types/speaking'

export interface SpeakingScoreMetric {
  label: string
  value: number
}

interface SpeakingResultHeroProps {
  submission: SpeakingAttempt
  exercise: SpeakingExercise
  vi: boolean
  toeic: boolean
  isDialogue: boolean
  overallScore100: number
  rawScore?: number
  maxScore?: number
  scores: SpeakingScoreMetric[]
  effectiveDurationText: string
  wordCount: number
  learningIssuesCount: number
  submittedAtText: string
  onBack: () => void
  onPracticeAgain: () => void
  onNextExercise: () => void
}

function resolveScorePalette(score: number): {
  stroke: string
  text: string
  bar: string
  pill: string
  labelVi: string
  labelEn: string
} {
  if (score >= 80) {
    return {
      stroke: '#4f46e5',
      text: 'text-indigo-600 dark:text-indigo-400',
      bar: 'bg-indigo-600 dark:bg-indigo-500',
      pill: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/70',
      labelVi: 'Xuất sắc',
      labelEn: 'Excellent',
    }
  }
  if (score >= 60) {
    return {
      stroke: '#3b82f6',
      text: 'text-blue-600 dark:text-blue-400',
      bar: 'bg-blue-500',
      pill: 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/70',
      labelVi: 'Khá tốt',
      labelEn: 'Good',
    }
  }
  if (score >= 45) {
    return {
      stroke: '#f59e0b',
      text: 'text-amber-600 dark:text-amber-400',
      bar: 'bg-amber-500',
      pill: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/70',
      labelVi: 'Cần rèn thêm',
      labelEn: 'Developing',
    }
  }
  return {
    stroke: '#f43f5e',
    text: 'text-rose-600 dark:text-rose-400',
    bar: 'bg-rose-500',
    pill: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/70',
    labelVi: 'Cần cải thiện',
    labelEn: 'Needs work',
  }
}

export function SpeakingResultHero({
  submission,
  exercise,
  vi,
  toeic,
  isDialogue,
  overallScore100,
  rawScore,
  maxScore,
  scores,
  effectiveDurationText,
  wordCount,
  learningIssuesCount,
  submittedAtText,
  onBack,
  onPracticeAgain,
  onNextExercise,
}: SpeakingResultHeroProps) {
  const clampedScore = Math.min(100, Math.max(0, Math.round(overallScore100)))
  const palette = resolveScorePalette(clampedScore)
  const radius = 46
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (clampedScore / 100) * circumference

  const exerciseTypeLabel = toeic
    ? vi
      ? 'TOEIC Speaking'
      : 'TOEIC Speaking'
    : exercise.exercise_type
      ? exercise.exercise_type.replace(/_/g, ' ')
      : 'Speaking'

  return (
    <section className="w-full overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-sm">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#2b35ce] via-[#4f46e5] to-[#7c3aed]" />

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
            {exerciseTypeLabel}
          </span>

          {exercise.cefr_level && (
            <Badge variant="secondary" className="text-[11px] font-bold">
              CEFR {exercise.cefr_level}
            </Badge>
          )}

          <Badge variant="outline" className="text-[11px] font-semibold">
            {vi ? 'Lần' : 'Attempt'} {submission.attempt_number || 1}
          </Badge>

          {submission.is_best_attempt && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300">
              <Trophy size={11} />
              <span>{vi ? 'Điểm cao nhất' : 'Best score'}</span>
            </span>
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
            onClick={onPracticeAgain}
            className="flex items-center gap-1.5 rounded-xl"
          >
            <RotateCcw size={14} />
            <span>{vi ? 'Luyện lại' : 'Try again'}</span>
          </Button>
          <Button
            size="sm"
            onClick={onNextExercise}
            className="flex items-center gap-1.5 rounded-xl bg-primary text-white shadow-sm hover:bg-primary-hover"
          >
            <span>{vi ? 'Bài tiếp theo' : 'Next exercise'}</span>
            <ChevronRight size={15} />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-center gap-6 p-5 sm:p-6 lg:grid-cols-12 lg:p-7">
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center lg:col-span-6">
          <div className="relative flex h-[116px] w-[116px] shrink-0 items-center justify-center rounded-2xl border border-border/80 bg-gradient-to-br from-surface-subtle/80 to-surface p-2 shadow-xs">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 112 112" aria-hidden="true">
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
                {toeic && rawScore !== undefined && maxScore !== undefined
                  ? `${rawScore}/${maxScore}`
                  : clampedScore}
              </span>
              {!(toeic && rawScore !== undefined && maxScore !== undefined) && (
                <span className="mt-0.5 text-[10px] font-bold text-text-tertiary">/ 100</span>
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${palette.pill}`}>
                <Sparkles size={11} />
                <span>{vi ? palette.labelVi : palette.labelEn}</span>
              </span>
              {submission.difficulty_chosen && (
                <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-semibold text-text-secondary">
                  {vi ? 'Mức hỗ trợ:' : 'Support:'} {submission.difficulty_chosen}
                </span>
              )}
            </div>

            <h1 className="text-xl font-black leading-snug tracking-tight text-text-primary sm:text-2xl">
              {vi && exercise.title_vi ? exercise.title_vi : exercise.title}
            </h1>

            <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-surface-subtle/70 px-3 py-1.5">
                <Clock size={13} className="text-primary" />
                <strong className="font-bold text-text-primary tabular-nums">
                  {effectiveDurationText}
                </strong>
                <span>{vi ? 'thu âm' : 'recorded'}</span>
              </span>

              {isDialogue && submission.dialogue_turns_results?.length ? (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-surface-subtle/70 px-3 py-1.5">
                  <MessageSquare size={13} className="text-indigo-500" />
                  <strong className="font-bold text-text-primary tabular-nums">
                    {submission.dialogue_turns_results.length}
                  </strong>
                  <span>{vi ? 'lượt thoại' : 'turns'}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-surface-subtle/70 px-3 py-1.5">
                  <FileText size={13} className="text-indigo-500" />
                  <strong className="font-bold text-text-primary tabular-nums">
                    {wordCount}
                  </strong>
                  <span>{vi ? 'từ nhận dạng' : 'words'}</span>
                </span>
              )}

              <span className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-surface-subtle/70 px-3 py-1.5">
                <AlertCircle
                  size={13}
                  className={learningIssuesCount > 0 ? 'text-amber-500' : 'text-emerald-500'}
                />
                <strong className="font-bold text-text-primary tabular-nums">
                  {learningIssuesCount}
                </strong>
                <span>{vi ? 'điểm lưu ý' : 'issues'}</span>
              </span>
            </div>
          </div>
        </div>

        {scores.length > 0 && (
          <div
            className={`grid gap-3 lg:col-span-6 ${
              scores.length <= 2
                ? 'grid-cols-2'
                : scores.length <= 4
                  ? 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4'
                  : 'grid-cols-2 sm:grid-cols-3'
            }`}
          >
            {scores.map((item) => {
              const val = Math.min(100, Math.max(0, Math.round(item.value)))
              const itemTone = resolveScorePalette(val)
              return (
                <div
                  key={item.label}
                  className="flex flex-col justify-between rounded-2xl border border-border/75 bg-surface-subtle/50 p-3.5 transition-colors hover:border-primary/30 hover:bg-surface-subtle/80"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-text-secondary">
                      {item.label}
                    </span>
                    <span className={`text-sm font-black tabular-nums ${itemTone.text}`}>
                      {val}
                      <span className="text-[10px] font-semibold text-text-tertiary">/100</span>
                    </span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-border/70">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${itemTone.bar}`}
                      style={{ width: `${Math.min(100, Math.max(4, val))}%` }}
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
