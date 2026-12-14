// Thanh lọc trạng thái câu trả lời và bản đồ điều hướng nhảy nhanh tới từng câu hỏi bài thi.
'use client'

import { useEffect, useRef } from 'react'
import {
  AlertCircle,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  ListFilter,
  XCircle,
} from 'lucide-react'
import type { AnswerFilterStatus } from '@/features/toeic/hooks/use.exam.attempt.detail'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export interface QuestionNavItem {
  questionNumber: number
  status: 'CORRECT' | 'INCORRECT' | 'SKIPPED'
}

export interface AnswerCounts {
  all: number
  correct: number
  incorrect: number
  skipped: number
}

interface AttemptAnswerFilterBarProps {
  activeFilter: AnswerFilterStatus
  counts: AnswerCounts
  shownCount: number
  sectionTitle: string
  onChangeFilter: (status: AnswerFilterStatus) => void
}

export function AttemptAnswerFilterBar({
  activeFilter,
  counts,
  shownCount,
  sectionTitle,
  onChangeFilter,
}: AttemptAnswerFilterBarProps) {
  useUiLanguage()
  return (
    <div className="space-y-3 rounded-2xl border border-border/85 bg-card p-4 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <ListFilter size={16} />
          </span>
          <div>
            <h2 className="text-sm font-black tracking-tight text-text-primary sm:text-base">
              {sectionTitle}
            </h2>
            <p className="text-[11px] font-semibold text-text-tertiary">
              {tUi('Hiển thị')} {shownCount} / {counts.all} {tUi('câu hỏi')}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onChangeFilter('ALL')}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
            activeFilter === 'ALL'
              ? 'border-indigo-600 bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-sm'
              : 'border-border/85 bg-surface-subtle/60 text-text-secondary hover:border-indigo-300 hover:text-text-primary'
          }`}
        >
          <span>{tUi('Tất cả')}</span>
          <span
            className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
              activeFilter === 'ALL'
                ? 'bg-white/20 text-white'
                : 'bg-card text-text-tertiary'
            }`}
          >
            {counts.all}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onChangeFilter('CORRECT')}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
            activeFilter === 'CORRECT'
              ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
              : 'border-emerald-200/80 bg-emerald-50/70 text-emerald-700 hover:border-emerald-300 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300'
          }`}
        >
          <CheckCircle2 size={13} />
          <span>{tUi('Làm đúng')}</span>
          <span
            className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
              activeFilter === 'CORRECT'
                ? 'bg-white/20 text-white'
                : 'bg-emerald-100/90 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
            }`}
          >
            {counts.correct}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onChangeFilter('INCORRECT')}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
            activeFilter === 'INCORRECT'
              ? 'border-rose-600 bg-rose-600 text-white shadow-sm'
              : 'border-rose-200/80 bg-rose-50/70 text-rose-700 hover:border-rose-300 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300'
          }`}
        >
          <XCircle size={13} />
          <span>{tUi('Làm sai')}</span>
          <span
            className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
              activeFilter === 'INCORRECT'
                ? 'bg-white/20 text-white'
                : 'bg-rose-100/90 text-rose-800 dark:bg-rose-900/60 dark:text-rose-200'
            }`}
          >
            {counts.incorrect}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onChangeFilter('SKIPPED')}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
            activeFilter === 'SKIPPED'
              ? 'border-amber-500 bg-amber-500 text-white shadow-sm'
              : 'border-amber-200/80 bg-amber-50/70 text-amber-700 hover:border-amber-300 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300'
          }`}
        >
          <AlertCircle size={13} />
          <span>{tUi('Chưa làm')}</span>
          <span
            className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
              activeFilter === 'SKIPPED'
                ? 'bg-white/20 text-white'
                : 'bg-amber-100/90 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
            }`}
          >
            {counts.skipped}
          </span>
        </button>
      </div>
    </div>
  )
}

interface AttemptQuestionNavigatorProps {
  items: QuestionNavItem[]
  counts: AnswerCounts
  activeQuestionNumber?: number | null
  className?: string
  onJumpToQuestion: (questionNumber: number) => void
}

export function AttemptQuestionNavigator({
  items,
  counts,
  activeQuestionNumber = null,
  className = '',
  onJumpToQuestion,
}: AttemptQuestionNavigatorProps) {
  useUiLanguage()
  const total = Math.max(1, counts.all)
  const correctWidth = (counts.correct / total) * 100
  const incorrectWidth = (counts.incorrect / total) * 100
  const skippedWidth = (counts.skipped / total) * 100
  const gridRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (activeQuestionNumber === null || !gridRef.current) return
    const container = gridRef.current
    const activeBtn = container.querySelector<HTMLButtonElement>(
      `[data-nav-question="${activeQuestionNumber}"]`,
    )
    if (!activeBtn) return
    const btnTop = activeBtn.offsetTop
    const btnBottom = btnTop + activeBtn.offsetHeight
    const viewTop = container.scrollTop
    const viewBottom = viewTop + container.clientHeight
    if (btnTop < viewTop + 8) {
      container.scrollTo({ top: Math.max(0, btnTop - 12), behavior: 'smooth' })
    } else if (btnBottom > viewBottom - 8) {
      container.scrollTo({
        top: btnBottom - container.clientHeight + 12,
        behavior: 'smooth',
      })
    }
  }, [activeQuestionNumber])

  const currentIdx =
    activeQuestionNumber !== null
      ? items.findIndex((item) => item.questionNumber === activeQuestionNumber)
      : -1
  const prevItem = currentIdx > 0 ? items[currentIdx - 1] : null
  const nextItem =
    currentIdx >= 0 && currentIdx < items.length - 1
      ? items[currentIdx + 1]
      : currentIdx === -1 && items.length > 0
        ? items[0]
        : null

  return (
    <aside
      aria-label={tUi('Bản đồ câu hỏi')}
      className={`flex flex-col gap-4 rounded-[24px] border border-border/85 bg-card p-4 shadow-sm lg:sticky lg:top-[88px] lg:self-start lg:max-h-[calc(100vh-108px)] ${className}`}
    >
      <div className="flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <LayoutGrid size={15} />
          </span>
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-text-primary">
              {tUi('Bản đồ câu hỏi')}
            </h3>
            <p className="text-[11px] font-medium text-text-tertiary">
              {activeQuestionNumber !== null
                ? tUi('Đang xem Câu {{v0}}', { v0: activeQuestionNumber })
                : tUi('Bấm số câu để nhảy nhanh')}
            </p>
          </div>
        </div>
        <span className="rounded-full border border-border/80 bg-surface-subtle px-2.5 py-0.5 text-[11px] font-extrabold text-text-secondary tabular-nums">
          {counts.all} {tUi('câu')}
        </span>
      </div>

      <div className="shrink-0 space-y-2">
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
          {correctWidth > 0 && (
            <div
              className="h-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${correctWidth}%` }}
            />
          )}
          {incorrectWidth > 0 && (
            <div
              className="h-full bg-rose-500 transition-all duration-500"
              style={{ width: `${incorrectWidth}%` }}
            />
          )}
          {skippedWidth > 0 && (
            <div
              className="h-full bg-amber-400 transition-all duration-500"
              style={{ width: `${skippedWidth}%` }}
            />
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5 text-[10.5px] font-bold">
          <div className="flex items-center gap-1.5 rounded-lg bg-emerald-50/70 px-2 py-1 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
            <span className="tabular-nums">{tUi('Đúng')} {counts.correct}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg bg-rose-50/70 px-2 py-1 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
            <span className="h-2 w-2 shrink-0 rounded-full bg-rose-500" />
            <span className="tabular-nums">Sai {counts.incorrect}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg bg-amber-50/70 px-2 py-1 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
            <span className="h-2 w-2 shrink-0 rounded-full bg-amber-400" />
            <span className="tabular-nums">{tUi('Bỏ')} {counts.skipped}</span>
          </div>
        </div>
      </div>

      <div
        ref={gridRef}
        className="relative grid min-h-0 flex-1 grid-cols-6 gap-1.5 overflow-y-auto p-1 sm:grid-cols-10 lg:grid-cols-5 max-h-[340px] lg:max-h-none scrollbar-thin"
      >
        {items.map((item) => {
          const isActive = activeQuestionNumber === item.questionNumber
          const tileClass =
            item.status === 'CORRECT'
              ? 'border-emerald-200/90 bg-emerald-50 text-emerald-700 hover:border-emerald-400 hover:bg-emerald-100 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300'
              : item.status === 'INCORRECT'
                ? 'border-rose-200/90 bg-rose-50 text-rose-700 hover:border-rose-400 hover:bg-rose-100 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300'
                : 'border-amber-200/90 bg-amber-50/80 text-amber-700 hover:border-amber-400 hover:bg-amber-100 dark:border-amber-800/60 dark:bg-amber-950/45 dark:text-amber-300'

          return (
            <button
              key={item.questionNumber}
              type="button"
              data-nav-question={item.questionNumber}
              onClick={() => onJumpToQuestion(item.questionNumber)}
              aria-current={isActive ? 'location' : undefined}
              className={`flex h-8 items-center justify-center rounded-lg border text-xs font-extrabold tabular-nums transition cursor-pointer ${tileClass} ${
                isActive
                  ? 'ring-2 ring-indigo-500 ring-offset-1 ring-offset-card border-indigo-500 scale-[1.04]'
                  : ''
              }`}
              title={tUi('Đi tới câu {{v0}}', { v0: item.questionNumber })}
            >
              {item.questionNumber}
            </button>
          )
        })}
      </div>

      {items.length > 0 && (
        <div className="flex shrink-0 items-center justify-between gap-1.5 border-t border-border/70 pt-3">
          <button
            type="button"
            disabled={!prevItem}
            onClick={() => prevItem && onJumpToQuestion(prevItem.questionNumber)}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-border/80 bg-surface-subtle/60 px-2.5 py-1.5 text-[11px] font-bold text-text-secondary transition hover:border-indigo-300 hover:text-text-primary disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronUp size={13} />
            <span>{tUi('Câu trước')}</span>
          </button>
          <button
            type="button"
            disabled={!nextItem}
            onClick={() => nextItem && onJumpToQuestion(nextItem.questionNumber)}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-border/80 bg-surface-subtle/60 px-2.5 py-1.5 text-[11px] font-bold text-text-secondary transition hover:border-indigo-300 hover:text-text-primary disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <span>{tUi('Câu sau')}</span>
            <ChevronDown size={13} />
          </button>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            title={tUi('Cuộn lên đầu trang')}
            aria-label={tUi('Cuộn lên đầu trang')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-surface-subtle/60 text-text-secondary transition hover:border-indigo-300 hover:text-indigo-600 cursor-pointer"
          >
            <ArrowUp size={13} />
          </button>
        </div>
      )}
    </aside>
  )
}
