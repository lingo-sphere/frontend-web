// Thẻ tổng quan điểm số, thanh điều hướng và các chỉ số chính cho trang kết quả luyện tập Ngữ pháp.
'use client'

import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { Button } from '@/components/button'
import {
  formatAvgTimePerQuestion,
  formatGrammarDuration,
  getGrammarCefrBadgeClass,
  resolveGrammarScorePalette,
} from '@/features/practice/lib/grammar.result.helpers'
import type {
  GrammarSession,
  GrammarSessionResult,
} from '@/features/practice/types/grammar-practice'

export interface GrammarResultHeroProps {
  session: GrammarSession
  result: GrammarSessionResult
  totalSeconds: number
  backLabel?: string
  onRetry: () => void
  onClose: () => void
  onOpenMistakes: () => void
}

export function GrammarResultHero({
  session,
  result,
  totalSeconds,
  backLabel,
  onRetry,
  onClose,
  onOpenMistakes,
}: GrammarResultHeroProps) {
  const score = Math.min(100, Math.max(0, Math.round(result.accuracy_rate ?? 0)))
  const totalQuestions = Math.max(result.total_questions, result.details.length, 1)
  const wrongCount = result.incorrect_count + result.skipped_count
  const correctPercent = Math.round((result.correct_count / totalQuestions) * 100)
  const incorrectPercent = Math.round((result.incorrect_count / totalQuestions) * 100)
  const skippedPercent = Math.max(0, 100 - correctPercent - incorrectPercent)

  const palette = resolveGrammarScorePalette(score)
  const radius = 46
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (score / 100) * circumference
  const formattedTime = formatGrammarDuration(totalSeconds)
  const avgTimeLabel = formatAvgTimePerQuestion(totalSeconds, result.total_questions)

  return (
    <section className="w-full overflow-hidden rounded-3xl border border-border/85 bg-card shadow-sm">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#232DC4] via-[#4f46e5] to-[#7c3aed]" />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-surface-subtle/40 px-5 py-3.5 sm:px-6 lg:px-7">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border/85 bg-surface px-3 py-1.5 text-xs font-semibold text-text-secondary shadow-2xs transition hover:border-primary/40 hover:text-primary cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>{backLabel || 'Về danh sách chủ đề'}</span>
          </button>

          <span className="hidden h-4 w-px bg-border sm:inline-block" />

          <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-primary">
            Luyện tập Ngữ pháp
          </span>

          {session.cefr_level && (
            <span
              className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold tracking-wide shadow-2xs ${getGrammarCefrBadgeClass(session.cefr_level)}`}
            >
              CEFR {session.cefr_level}
            </span>
          )}

          <span className="hidden rounded-lg border border-border/75 bg-surface px-2.5 py-1 text-[11px] font-semibold text-text-secondary sm:inline-flex tabular-nums">
            {result.total_questions} câu hỏi
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="flex items-center gap-1.5 rounded-xl cursor-pointer"
          >
            <RotateCcw size={14} />
            <span>Luyện lại</span>
          </Button>
          {wrongCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenMistakes}
              className="flex items-center gap-1.5 rounded-xl border-amber-300/80 bg-amber-50/70 text-amber-800 hover:bg-amber-100/80 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/60 cursor-pointer"
            >
              <BookOpen size={14} />
              <span>Ôn lỗi sai (SRS)</span>
            </Button>
          )}
          <Button
            size="sm"
            onClick={onClose}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-sm hover:brightness-105 cursor-pointer"
          >
            <span>Hoàn tất</span>
            <ChevronRight size={15} />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-center gap-6 p-5 sm:p-6 lg:grid-cols-12 lg:p-7">
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center lg:col-span-6">
          <div className="relative flex h-[120px] w-[120px] shrink-0 items-center justify-center rounded-2xl border border-border/80 bg-gradient-to-br from-surface-subtle/85 to-surface p-2 shadow-xs">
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
              <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-text-tertiary">
                Chính xác
              </span>
              <span className="mt-0.5 text-[28px] font-black leading-none tracking-tight text-text-primary tabular-nums">
                {score}%
              </span>
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${palette.pillClass}`}
              >
                <Sparkles size={11} />
                <span>{palette.statusLabel}</span>
              </span>
              <span className="text-xs font-medium text-text-tertiary">
                {palette.statusSubtitle}
              </span>
            </div>

            <div>
              <h1 className="text-xl font-black leading-snug tracking-tight text-text-primary sm:text-2xl">
                {session.topic_name_vi || session.topic_name_en}
              </h1>
              {session.topic_name_en &&
                session.topic_name_vi &&
                session.topic_name_en !== session.topic_name_vi && (
                  <p className="mt-0.5 text-xs font-medium text-text-secondary sm:text-sm">
                    {session.topic_name_en}
                  </p>
                )}
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                {correctPercent > 0 && (
                  <div
                    className="h-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${correctPercent}%` }}
                  />
                )}
                {incorrectPercent > 0 && (
                  <div
                    className="h-full bg-rose-500 transition-all duration-500"
                    style={{ width: `${incorrectPercent}%` }}
                  />
                )}
                {skippedPercent > 0 && result.skipped_count > 0 && (
                  <div
                    className="h-full bg-slate-300 dark:bg-slate-600 transition-all duration-500"
                    style={{ width: `${skippedPercent}%` }}
                  />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] font-medium text-text-tertiary tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span>{result.correct_count} đúng</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  <span>{result.incorrect_count} sai</span>
                </span>
                {result.skipped_count > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-slate-400" />
                    <span>{result.skipped_count} bỏ qua</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-6">
          <div className="flex flex-col justify-between rounded-2xl border border-emerald-200/75 bg-emerald-50/45 p-4 shadow-2xs dark:border-emerald-900/50 dark:bg-emerald-950/25">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                Câu đúng
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={15} />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-1 tabular-nums">
              <span className="text-3xl font-black tracking-tight text-emerald-700 dark:text-emerald-300">
                {result.correct_count}
              </span>
              <span className="text-sm font-bold text-text-tertiary">
                / {result.total_questions}
              </span>
            </div>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-emerald-200/70 dark:bg-emerald-900/50">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${correctPercent}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-rose-200/75 bg-rose-50/45 p-4 shadow-2xs dark:border-rose-900/50 dark:bg-rose-950/25">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-rose-800 dark:text-rose-300">
                Chưa đúng
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400">
                <XCircle size={15} />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-1 tabular-nums">
              <span className="text-3xl font-black tracking-tight text-rose-600 dark:text-rose-400">
                {wrongCount}
              </span>
              <span className="text-sm font-bold text-text-tertiary">câu</span>
            </div>
            <p className="mt-2 text-[11px] font-medium text-text-tertiary truncate">
              {result.skipped_count > 0
                ? `${result.incorrect_count} sai · ${result.skipped_count} bỏ qua`
                : wrongCount > 0
                  ? 'Đã lưu vào Sổ tay lỗi sai'
                  : 'Không có câu sai nào'}
            </p>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-indigo-200/75 bg-indigo-50/45 p-4 shadow-2xs dark:border-indigo-900/50 dark:bg-indigo-950/25">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-indigo-800 dark:text-indigo-300">
                Thời gian
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                <Clock size={15} />
              </span>
            </div>
            <div className="mt-3 font-mono text-3xl font-black tracking-tight text-text-primary tabular-nums">
              {formattedTime}
            </div>
            <p className="mt-2 text-[11px] font-medium text-text-tertiary tabular-nums">
              {avgTimeLabel}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
