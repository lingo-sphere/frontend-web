// Thẻ hiển thị từng lỗi phát âm, ngữ pháp hoặc từ vựng Speaking theo phong cách hình học đồng bộ hệ thống.
'use client'

import type { ReactNode } from 'react'
import {
  BookOpen,
  Mic,
  Repeat,
  Sparkles,
  Volume2,
} from 'lucide-react'
import { SpeakingGrammarActions } from '@/features/practice/components/speaking.grammar.actions'
import type { SpeakingLearningIssue } from '@/features/practice/types/speaking'

interface SpeakingIssueCardProps {
  issue: SpeakingLearningIssue
  vi: boolean
  categoryLabel: string
  attemptId?: string
  readOnly?: boolean
  onPlay?: (issue: SpeakingLearningIssue) => void
  renderSaveAction?: (issue: SpeakingLearningIssue) => ReactNode
}

interface AccuracyVisual {
  stroke: string
  text: string
  strip: string
  skew: string
  hoverBorder: string
}

function getAccuracyVisual(accuracy: number): AccuracyVisual {
  if (accuracy < 50) {
    return {
      stroke: '#f43f5e',
      text: 'text-rose-600 dark:text-rose-400',
      strip: 'from-rose-500 to-pink-600',
      skew: 'bg-rose-500',
      hoverBorder: 'hover:border-rose-500/50 hover:shadow-rose-500/10',
    }
  }
  if (accuracy < 75) {
    return {
      stroke: '#f59e0b',
      text: 'text-amber-600 dark:text-amber-400',
      strip: 'from-amber-500 to-orange-500',
      skew: 'bg-amber-500',
      hoverBorder: 'hover:border-amber-500/50 hover:shadow-amber-500/10',
    }
  }
  return {
    stroke: '#10b981',
    text: 'text-emerald-600 dark:text-emerald-400',
    strip: 'from-emerald-500 to-teal-600',
    skew: 'bg-emerald-500',
    hoverBorder: 'hover:border-emerald-500/50 hover:shadow-emerald-500/10',
  }
}

const CATEGORY_VISUALS: Record<
  string,
  { badge: string; strip: string; skew: string; hoverBorder: string }
> = {
  PRONUNCIATION: {
    badge:
      'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    strip: 'from-sky-500 to-indigo-600',
    skew: 'bg-sky-500',
    hoverBorder: 'hover:border-sky-500/50 hover:shadow-sky-500/10',
  },
  GRAMMAR: {
    badge:
      'border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300',
    strip: 'from-purple-500 to-indigo-600',
    skew: 'bg-purple-500',
    hoverBorder: 'hover:border-purple-500/50 hover:shadow-purple-500/10',
  },
  VOCABULARY: {
    badge:
      'border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
    strip: 'from-indigo-500 to-blue-600',
    skew: 'bg-indigo-500',
    hoverBorder: 'hover:border-indigo-500/50 hover:shadow-indigo-500/10',
  },
}

export function SpeakingIssueCard({
  issue,
  vi,
  categoryLabel,
  attemptId,
  readOnly = false,
  onPlay,
  renderSaveAction,
}: SpeakingIssueCardProps) {
  const categoryVisual =
    CATEGORY_VISUALS[issue.kind] || CATEGORY_VISUALS.VOCABULARY
  const accuracyVisual =
    issue.accuracy != null ? getAccuracyVisual(issue.accuracy) : null

  const stripClass = accuracyVisual?.strip || categoryVisual.strip
  const skewClass = accuracyVisual?.skew || categoryVisual.skew
  const hoverClass = accuracyVisual?.hoverBorder || categoryVisual.hoverBorder

  const radius = 20
  const circumference = 2 * Math.PI * radius
  const clampedScore =
    issue.accuracy != null ? Math.min(100, Math.max(0, issue.accuracy)) : 0
  const dashOffset = circumference - (clampedScore / 100) * circumference

  return (
    <article
      className={`group relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-border/80 bg-surface dark:bg-card p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${hoverClass}`}
    >
      <div className="pointer-events-none absolute inset-0 opacity-[0.03] dark:opacity-[0.05] [background-image:repeating-linear-gradient(45deg,#000,#000_1px,transparent_1px,transparent_8px)] dark:[background-image:repeating-linear-gradient(45deg,#fff,#fff_1px,transparent_1px,transparent_8px)]" />

      <div
        className={`pointer-events-none absolute top-8 right-0 h-20 w-2 rounded-l-md bg-gradient-to-b shadow-xs ${stripClass}`}
      />

      <div className="relative z-10 space-y-3.5">
        <div className="flex items-start justify-between gap-2 pr-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${categoryVisual.badge}`}
            >
              {issue.kind === 'PRONUNCIATION' ? (
                <Mic size={10} />
              ) : (
                <BookOpen size={10} />
              )}
              <span>{categoryLabel}</span>
            </span>

            <span className="inline-flex items-center rounded-full border border-border/70 bg-surface-secondary/80 px-2 py-0.5 text-[10px] font-bold text-text-secondary">
              {issue.turn_number
                ? `${vi ? 'Lượt' : 'Turn'} ${issue.turn_number}`
                : vi
                  ? 'Bản thu'
                  : 'Recording'}
            </span>

            {issue.source_type === 'EXAM' || issue.source_type === 'COURSE' ? (
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-black ${
                  issue.source_type === 'EXAM'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300'
                }`}
              >
                {issue.source_type === 'EXAM'
                  ? vi
                    ? 'Bài thi TOEIC'
                    : 'TOEIC Exam'
                  : vi
                    ? 'Kiểm tra khóa học'
                    : 'Course Test'}
              </span>
            ) : null}

            {issue.occurrences && issue.occurrences > 1 ? (
              <span className="inline-flex items-center gap-0.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-black text-amber-700 dark:text-amber-300">
                <Repeat size={9} />
                <span>
                  {vi ? `${issue.occurrences} lần` : `${issue.occurrences}x`}
                </span>
              </span>
            ) : null}
          </div>

          {issue.kind === 'PRONUNCIATION' && (
            <div className="shrink-0">{renderSaveAction?.(issue)}</div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            {issue.kind === 'PRONUNCIATION' ? (
              <div className="space-y-1">
                <div className="inline-flex max-w-full items-center rounded-2xl border border-rose-500/20 bg-rose-500/[0.08] px-3.5 py-1.5">
                  <span className="truncate text-lg font-black tracking-tight text-rose-700 dark:text-rose-300">
                    “{issue.original}”
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  <span>
                    {issue.source === 'AZURE_SPEECH'
                      ? 'AZURE SPEECH'
                      : 'AI ANALYSIS'}
                  </span>
                  <span className="opacity-40">•</span>
                  <span>{vi ? 'ĐỘ CHÍNH XÁC ÂM' : 'ACCURACY'}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm">
                  <span className="inline-flex items-center rounded-xl border border-rose-500/20 bg-rose-500/10 px-2.5 py-1 font-bold text-rose-600 dark:text-rose-400 line-through decoration-rose-400/80">
                    “{issue.original}”
                  </span>
                  {issue.corrected && (
                    <>
                      <span className="font-black text-text-tertiary">→</span>
                      <span className="inline-flex items-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 font-bold text-emerald-700 dark:text-emerald-300">
                        “{issue.corrected}”
                      </span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  <span>
                    {issue.source === 'AZURE_SPEECH'
                      ? 'AZURE SPEECH'
                      : 'AI ANALYSIS'}
                  </span>
                  <span className="opacity-40">•</span>
                  <span>{categoryLabel}</span>
                </div>
              </div>
            )}
          </div>

          {issue.accuracy != null && accuracyVisual && (
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
              <svg
                className="h-14 w-14 -rotate-90"
                viewBox="0 0 52 52"
                aria-hidden="true"
              >
                <circle
                  cx="26"
                  cy="26"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4.5"
                  className="text-slate-200/80 dark:text-slate-800"
                />
                <circle
                  cx="26"
                  cy="26"
                  r={radius}
                  fill="none"
                  stroke={accuracyVisual.stroke}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                <span
                  className={`text-[13px] font-black tabular-nums ${accuracyVisual.text}`}
                >
                  {issue.accuracy}
                </span>
                <span className="mt-0.5 text-[8px] font-bold text-text-tertiary">
                  /100
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 pt-0.5">
          <div className="h-[2.5px] w-20 rounded-l-full bg-slate-900 dark:bg-slate-700" />
          <div className={`h-[2.5px] w-6 -skew-x-25 rounded-xs ${skewClass}`} />
          <div className="h-[1px] flex-1 bg-border/40" />
        </div>

        {issue.explanation && (
          <p className="text-xs leading-relaxed text-text-secondary">
            {issue.explanation}
          </p>
        )}

        {issue.kind === 'GRAMMAR' &&
          !readOnly &&
          (issue.source_type || 'PRACTICE') === 'PRACTICE' &&
          Boolean(attemptId || issue.attempt_id) && (
            <div>
              <SpeakingGrammarActions
                attemptId={attemptId || issue.attempt_id}
                issue={issue}
              />
            </div>
          )}
      </div>

      <div className="relative z-10 mt-4 space-y-2.5">
        {issue.practice && (
          <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.06] dark:bg-indigo-950/35 px-3.5 py-2.5 text-xs leading-relaxed text-text-primary space-y-1">
            <div className="flex items-center gap-1 text-[10.5px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <Sparkles size={11} />
              <span>{vi ? 'Luyện tập đúng lỗi' : 'Focused practice'}</span>
            </div>
            <p className="text-text-secondary dark:text-slate-300">
              {issue.practice}
            </p>
          </div>
        )}

        {onPlay && issue.offset_seconds != null && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-1.5">
              <div className="h-[2px] w-16 rounded-l-full bg-slate-900 dark:bg-slate-700" />
              <div className={`h-[2px] w-5 -skew-x-25 rounded-xs ${skewClass}`} />
              <div className="h-[1px] flex-1 bg-border/40" />
            </div>

            <button
              type="button"
              onClick={() => onPlay(issue)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-500/25 bg-indigo-500/10 hover:bg-indigo-500/15 px-3 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 transition cursor-pointer"
            >
              <Volume2 size={13} />
              <span>
                {vi
                  ? `Nghe lại tại ${issue.offset_seconds.toFixed(1)}s`
                  : `Replay at ${issue.offset_seconds.toFixed(1)}s`}
              </span>
            </button>
          </div>
        )}
      </div>
    </article>
  )
}
