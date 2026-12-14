// Màn hình tổng hợp kết quả luyện tập Ngữ pháp bố cục 2 cột gồm thẻ điểm tổng quan, bộ lọc câu hỏi chi tiết và thanh điều hướng bên phải.
'use client'

import { useMemo, useState } from 'react'
import { CheckCircle2, ChevronsDownUp, ChevronsUpDown } from 'lucide-react'
import { useNavigate } from '@/lib/navigation'
import { GrammarResultHero } from '@/features/practice/components/grammar.result.hero'
import { GrammarResultQuestionCard } from '@/features/practice/components/grammar.result.question.card'
import { GrammarResultSidebar } from '@/features/practice/components/grammar.result.sidebar'
import { computeQuestionTypeStats } from '@/features/practice/lib/grammar.result.helpers'
import type {
  GrammarSession,
  GrammarSessionResult,
} from '@/features/practice/types/grammar-practice'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export interface GrammarResultViewProps {
  session: GrammarSession
  result: GrammarSessionResult
  totalSeconds: number
  onRetry: () => void
  onClose: () => void
  backLabel?: string
}

type ResultFilter = 'ALL' | 'WRONG' | 'CORRECT'

export function GrammarResultView({
  session,
  result,
  totalSeconds,
  onRetry,
  onClose,
  backLabel,
}: GrammarResultViewProps) {
  useUiLanguage()
  const navigate = useNavigate()
  const wrongCount = result.incorrect_count + result.skipped_count

  const [activeFilter, setActiveFilter] = useState<ResultFilter>('ALL')
  const [activeQuestionIndex, setActiveQuestionIndex] = useState<number | null>(
    null,
  )
  const [expandedIndices, setExpandedIndices] = useState<Set<number>>(
    () => new Set(result.details.map((detail) => detail.question_index)),
  )

  const filteredQuestions = useMemo(() => {
    if (activeFilter === 'WRONG') {
      return result.details.filter((d) => !d.is_correct)
    }
    if (activeFilter === 'CORRECT') {
      return result.details.filter((d) => d.is_correct)
    }
    return result.details
  }, [result.details, activeFilter])

  const typeStats = useMemo(
    () => computeQuestionTypeStats(session, result),
    [session, result],
  )

  const allFilteredExpanded = useMemo(
    () =>
      filteredQuestions.length > 0 &&
      filteredQuestions.every((d) => expandedIndices.has(d.question_index)),
    [filteredQuestions, expandedIndices],
  )

  const handleToggleExpand = (idx: number) => {
    setExpandedIndices((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
  }

  const handleToggleExpandAll = () => {
    setExpandedIndices((prev) => {
      const next = new Set(prev)
      if (allFilteredExpanded) {
        filteredQuestions.forEach((d) => next.delete(d.question_index))
      } else {
        filteredQuestions.forEach((d) => next.add(d.question_index))
      }
      return next
    })
  }

  const handleJumpToQuestion = (idx: number, isCorrect: boolean) => {
    if (
      (activeFilter === 'WRONG' && isCorrect) ||
      (activeFilter === 'CORRECT' && !isCorrect)
    ) {
      setActiveFilter('ALL')
    }
    setActiveQuestionIndex(idx)
    setExpandedIndices((prev) => {
      if (prev.has(idx)) return prev
      const next = new Set(prev)
      next.add(idx)
      return next
    })
    window.setTimeout(() => {
      const el = document.getElementById(`grammar-result-question-${idx}`)
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 50)
  }

  const handleOpenMistakes = () => {
    navigate('/practice/mistakes')
  }

  return (
    <div className="w-full space-y-5">
      <GrammarResultHero
        session={session}
        result={result}
        totalSeconds={totalSeconds}
        backLabel={backLabel}
        onRetry={onRetry}
        onClose={onClose}
        onOpenMistakes={handleOpenMistakes}
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <section
          aria-label={tUi('Chi tiết từng câu hỏi đã làm')}
          className="space-y-4 lg:col-span-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/85 bg-card px-4 py-3 shadow-2xs">
            <div
              role="tablist"
              aria-label={tUi('Lọc danh sách câu hỏi')}
              className="flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === 'ALL'}
                onClick={() => setActiveFilter('ALL')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  activeFilter === 'ALL'
                    ? 'bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-xs'
                    : 'bg-surface-subtle text-text-secondary hover:text-text-primary'
                }`}
              >
                <span>{tUi('Tất cả')}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
                    activeFilter === 'ALL'
                      ? 'bg-white/20 text-white'
                      : 'bg-card text-text-primary'
                  }`}
                >
                  {result.total_questions}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === 'WRONG'}
                onClick={() => setActiveFilter('WRONG')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  activeFilter === 'WRONG'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-surface-subtle text-text-secondary hover:text-rose-600 dark:hover:text-rose-400'
                }`}
              >
                <span>{tUi('Câu sai')}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
                    activeFilter === 'WRONG'
                      ? 'bg-white/20 text-white'
                      : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                  }`}
                >
                  {wrongCount}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === 'CORRECT'}
                onClick={() => setActiveFilter('CORRECT')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  activeFilter === 'CORRECT'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-surface-subtle text-text-secondary hover:text-emerald-600 dark:hover:text-emerald-400'
                }`}
              >
                <span>{tUi('Câu đúng')}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
                    activeFilter === 'CORRECT'
                      ? 'bg-white/20 text-white'
                      : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  }`}
                >
                  {result.correct_count}
                </span>
              </button>
            </div>

            {filteredQuestions.length > 0 && (
              <button
                type="button"
                onClick={handleToggleExpandAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border/80 bg-surface px-3 py-1.5 text-xs font-semibold text-text-secondary transition hover:border-primary/40 hover:text-text-primary cursor-pointer"
              >
                {allFilteredExpanded ? (
                  <>
                    <ChevronsDownUp size={14} />
                    <span>{tUi('Thu gọn tất cả')}</span>
                  </>
                ) : (
                  <>
                    <ChevronsUpDown size={14} />
                    <span>{tUi('Mở rộng tất cả')}</span>
                  </>
                )}
              </button>
            )}
          </div>

          {filteredQuestions.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                <CheckCircle2 size={24} />
              </span>
              <h3 className="mt-3 text-sm font-extrabold text-text-primary">
                {activeFilter === 'WRONG'
                  ? tUi('Tuyệt vời! Bạn không có câu sai nào')
                  : tUi('Chưa có câu nào khớp bộ lọc hiện tại')}
              </h3>
              <p className="mt-1 text-xs text-text-secondary">
                {activeFilter === 'WRONG'
                  ? tUi('Tất cả câu hỏi trong phiên này đều được trả lời chính xác.')
                  : tUi('Hãy chuyển sang bộ lọc "Tất cả" để xem toàn bộ bài làm.')}
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredQuestions.map((detail) => (
                <GrammarResultQuestionCard
                  key={detail.question_index}
                  detail={detail}
                  question={session.questions[detail.question_index]}
                  isExpanded={expandedIndices.has(detail.question_index)}
                  isHighlighted={activeQuestionIndex === detail.question_index}
                  onToggleExpand={handleToggleExpand}
                />
              ))}
            </div>
          )}
        </section>

        <GrammarResultSidebar
          result={result}
          activeQuestionIndex={activeQuestionIndex}
          typeStats={typeStats}
          onJumpToQuestion={handleJumpToQuestion}
          onRetry={onRetry}
          onOpenMistakes={handleOpenMistakes}
        />
      </div>
    </div>
  )
}
