// Các khối phân tích 6 tiêu chí, chi tiết nhận xét cũ và định hướng cải thiện của kết quả Speaking.
'use client'

import { useState, type ComponentType } from 'react'
import {
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  Layers,
  Quote,
  Compass,
} from 'lucide-react'
import type { SpeakingAttempt } from '@/features/practice/types/speaking'

export interface InsightGroup {
  title: string
  dot: string
  items: string[]
}

export function SpeakingLegacyAnalysisItem({
  icon: IconComponent,
  title,
  score,
  issues,
  suggestions,
  scoreBg,
  isVietnamese,
}: {
  icon: ComponentType<{ size?: number; className?: string }>
  title: string
  score: number
  issues: string[]
  suggestions: string[]
  scoreBg: (v: number) => string
  isVietnamese: boolean
}) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-2xs transition">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center justify-between p-4 text-left transition hover:bg-surface-subtle/50 cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <IconComponent size={16} />
          </div>
          <span className="text-sm font-bold text-text-primary">{title}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-lg border px-2.5 py-0.5 text-xs font-bold tabular-nums ${scoreBg(score)}`}>
            {score.toFixed(1)}
          </span>
          {expanded ? (
            <ChevronUp size={16} className="text-text-secondary" />
          ) : (
            <ChevronDown size={16} className="text-text-secondary" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="space-y-3 border-t border-border/70 bg-surface-subtle/30 p-4 text-xs sm:text-sm">
          {issues.length > 0 && (
            <div>
              <p className="mb-1.5 text-xs font-bold text-rose-600 dark:text-rose-400">
                {isVietnamese ? 'Vấn đề cần lưu ý:' : 'Issues:'}
              </p>
              <ul className="space-y-1.5">
                {issues.map((issue, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-text-secondary">
                    <XCircle size={14} className="mt-0.5 shrink-0 text-rose-500" />
                    <span>{issue}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {suggestions.length > 0 && (
            <div>
              <p className="mb-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                {isVietnamese ? 'Gợi ý cải thiện:' : 'Suggestions:'}
              </p>
              <ul className="space-y-1.5">
                {suggestions.map((suggestion, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-text-secondary">
                    <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-indigo-500" />
                    <span>{suggestion}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function SpeakingCriteriaBreakdownPanel({
  submission,
  toScore100,
  vi,
  insightGroups,
}: {
  submission: SpeakingAttempt
  toScore100: (val: number) => number
  vi: boolean
  insightGroups: InsightGroup[]
}) {
  const criteria = [
    ['pronunciation', 'pronunciation_score', 'Phát âm', 'Pronunciation'],
    ['fluency', 'fluency_score', 'Lưu loát', 'Fluency'],
    ['grammatical_accuracy', 'grammar_score', 'Ngữ pháp', 'Grammatical accuracy'],
    ['lexical_resource', 'vocabulary_score', 'Từ vựng', 'Lexical resource'],
    ['task_achievement', 'content_score', 'Đáp ứng yêu cầu', 'Task achievement'],
    ['naturalness', 'coherence_score', 'Diễn đạt tự nhiên', 'Naturalness'],
  ] as const

  const getTone = (score: number) => {
    if (score >= 80) {
      return {
        bar: 'bg-indigo-600 dark:bg-indigo-500',
        badge: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-900/60',
      }
    }
    if (score >= 65) {
      return {
        bar: 'bg-blue-500',
        badge: 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900/60',
      }
    }
    if (score >= 50) {
      return {
        bar: 'bg-amber-500',
        badge: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/60',
      }
    }
    return {
      bar: 'bg-rose-500',
      badge: 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60',
    }
  }

  return (
    <div className="space-y-5">
      <section
        aria-label={vi ? 'Sáu tiêu chí Speaking' : 'Six speaking criteria'}
        className="rounded-3xl border border-border/80 bg-surface p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2.5 border-b border-border/70 pb-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Layers size={16} />
          </div>
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-text-primary">
            {vi ? 'Phân tích 6 tiêu chí chi tiết' : '6-Criteria Breakdown'}
          </h2>
        </div>

        {submission.ai_evaluation?.grading_standard === 'TOEIC' && (
          <p className="rounded-xl border border-border bg-surface-subtle/60 p-3 text-xs leading-relaxed text-text-secondary">
            {vi
              ? 'Các chỉ số này dùng để phân tích điểm mạnh - điểm yếu cho bài nói, không phải điểm thành phần TOEIC chính thức.'
              : 'These diagnostics explain your speaking strengths and gaps. They are not official TOEIC subscores.'}
          </p>
        )}

        <div className="min-w-0 space-y-2.5">
          {criteria.map(([key, field, labelVi, labelEn]) => {
            const rawScore = submission.ai_evaluation?.criteria_scores?.[key] ?? submission[field]
            const detail = submission.ai_evaluation?.criteria_feedback?.[key]
            const numeric = typeof rawScore === 'number' && Number.isFinite(rawScore)
            const value = numeric ? Math.min(100, Math.max(0, Math.round(toScore100(rawScore)))) : 0
            const tone = getTone(value)

            return (
              <details
                key={key}
                className="group min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-surface-subtle/30 open:border-primary/35 open:bg-surface"
              >
                <summary className="cursor-pointer list-none px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                  <h3 className="flex min-w-0 items-center gap-3 text-sm">
                    <span className="min-w-0 flex-1 break-words font-bold leading-snug text-text-primary">
                      {vi ? labelVi : labelEn}
                    </span>
                    <span
                      className={`shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${
                        numeric ? tone.badge : 'border-border bg-surface-subtle text-text-secondary'
                      }`}
                    >
                      {numeric ? `${value}/100` : rawScore === null ? 'N/A' : '—'}
                    </span>
                    <ChevronDown
                      size={16}
                      aria-hidden="true"
                      className="shrink-0 text-text-secondary transition-transform group-open:rotate-180"
                    />
                  </h3>
                </summary>

                <div className="min-w-0 space-y-3 border-t border-border/60 px-4 py-3.5 text-sm">
                  {numeric && (
                    <div
                      role="progressbar"
                      aria-label={vi ? labelVi : labelEn}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={value}
                      className="h-2 overflow-hidden rounded-full bg-border/70"
                    >
                      <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${value}%` }} />
                    </div>
                  )}

                  {detail?.comment ? (
                    <p className="whitespace-pre-wrap break-words leading-relaxed text-text-secondary">
                      {detail.comment}
                    </p>
                  ) : (
                    <p className="text-text-secondary">
                      {rawScore === null
                        ? vi
                          ? 'Tiêu chí này không áp dụng cho dạng bài này.'
                          : 'This criterion does not apply to this task.'
                        : vi
                          ? 'Chưa có nhận xét chi tiết cho tiêu chí này.'
                          : 'Detailed feedback is not available for this criterion.'}
                    </p>
                  )}

                  {!!detail?.evidence?.length && (
                    <div className="min-w-0 space-y-2">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-text-secondary">
                        <Quote size={13} aria-hidden="true" className="shrink-0 text-primary" />
                        <span>{vi ? 'Trích dẫn từ bài nói' : 'Evidence from your speech'}</span>
                      </p>
                      {detail.evidence.map((quote, index) => (
                        <blockquote
                          key={index}
                          lang="en"
                          className="whitespace-pre-wrap break-words rounded-r-xl border-l-2 border-primary/50 bg-surface-subtle/60 px-3.5 py-2 text-sm italic leading-relaxed text-text-primary"
                        >
                          &ldquo;{quote}&rdquo;
                        </blockquote>
                      ))}
                    </div>
                  )}
                </div>
              </details>
            )
          })}
        </div>
      </section>

      <section className="rounded-3xl border border-border/80 bg-surface p-5 shadow-xs space-y-3">
        <div className="flex items-center gap-2.5 border-b border-border/70 pb-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Compass size={16} />
          </div>
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-text-primary">
            {vi ? 'Tổng hợp & Định hướng' : 'Summary & Action Plan'}
          </h2>
        </div>

        <div className="divide-y divide-border/60">
          {insightGroups.map(({ title, dot, items }) => (
            <div key={title} className="space-y-2 py-3.5 first:pt-1 last:pb-1">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />
                <h3 className="text-xs sm:text-sm font-bold text-text-primary">{title}</h3>
              </div>
              {items.length > 0 ? (
                <ul className="list-disc space-y-1.5 pl-5 text-xs sm:text-[13px] leading-relaxed text-text-secondary">
                  {items.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="pl-5 text-xs italic text-text-tertiary">
                  {vi ? 'Không có ghi chú thêm.' : 'No additional points.'}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
