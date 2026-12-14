// Quản lý bộ lọc và danh sách câu hỏi xem lại sau khi hoàn thành bài thi TOEIC.

'use client'

import { useState, useMemo, useRef, useEffect } from 'react'
import { FileText, ListOrdered } from 'lucide-react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Card, CardContent } from '@/components/card'
import type { ToeicQuestion } from '@/features/toeic/types/toeic'
import type { AttemptAiFeedback } from '@/features/toeic/components/attempt.question.item'
import { ToeicReviewQuestionCard } from '@/features/toeic/components/toeic.review.question.card'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface ToeicQuestionsReviewProps {
  questions: ToeicQuestion[]
  userAnswers: Record<number, string>
  evaluatedAnswers?: Record<number, {
    whisper_transcript?: string
    ai_score?: number
    ai_feedback?: AttemptAiFeedback
    is_correct?: boolean
  }>
  isEvaluatingAI?: boolean
  correctCount: number
  incorrectCount: number
  isVietnamese: boolean
}

export function ToeicQuestionsReview({
  questions,
  userAnswers,
  evaluatedAnswers = {},
  isEvaluatingAI = false,
  isVietnamese,
}: ToeicQuestionsReviewProps) {
  useUiLanguage()
  const [reviewFilter, setReviewFilter] = useState<'ALL' | 'CORRECT' | 'WRONG'>('ALL')
  const [expandedQuestions, setExpandedQuestions] = useState<Record<number, boolean>>({})
  const parentRef = useRef<HTMLDivElement>(null)
  // Câu cần nhảy tới sau khi đổi bộ lọc (câu không nằm trong bộ lọc hiện tại)
  const pendingJumpRef = useRef<number | null>(null)

  const toggleQuestionExpand = (qNum: number) => {
    setExpandedQuestions((prev) => ({ ...prev, [qNum]: !prev[qNum] }))
  }

  const { correctList, incorrectList } = useMemo(() => {
    if (!questions || questions.length === 0) {
      return { correctList: [], incorrectList: [] }
    }

    const correct: ToeicQuestion[] = []
    const incorrect: ToeicQuestion[] = []

    questions.forEach((q) => {
      const isWriting =
        q.questionType === 'WRITING' ||
        q.skillType === 'WRITING' ||
        String(q.partNumber).toLowerCase().includes('writ')
      const isSpeaking =
        !isWriting &&
        (q.questionType === 'SPEAKING' ||
          q.skillType === 'SPEAKING' ||
          String(q.partNumber).toLowerCase().includes('speak'))

      const selected = userAnswers[q.questionNumber]
      const isAnswered = selected !== undefined && selected !== ''

      if (isWriting || isSpeaking) {
        const evalInfo = evaluatedAnswers[q.questionNumber]
        const isPass = evalInfo
          ? (evalInfo.is_correct ?? (evalInfo.ai_score !== undefined ? evalInfo.ai_score >= 50 : false))
          : false

        if (isPass) {
          correct.push(q)
        } else {
          incorrect.push(q)
        }
        return
      }

      const isCorrect = isAnswered && selected.trim().toUpperCase() === q.correctOption.trim().toUpperCase()
      if (isCorrect) {
        correct.push(q)
      } else {
        incorrect.push(q)
      }
    })

    return { correctList: correct, incorrectList: incorrect }
  }, [questions, userAnswers, evaluatedAnswers])

  const statusByNumber = useMemo(() => {
    const map: Record<number, 'correct' | 'wrong' | 'skipped'> = {}
    correctList.forEach((q) => {
      map[q.questionNumber] = 'correct'
    })
    incorrectList.forEach((q) => {
      const selected = userAnswers[q.questionNumber]
      const isAnswered = selected !== undefined && selected !== ''
      map[q.questionNumber] = isAnswered || evaluatedAnswers[q.questionNumber] ? 'wrong' : 'skipped'
    })
    return map
  }, [correctList, incorrectList, userAnswers, evaluatedAnswers])

  // Nhóm số câu theo Part để bảng điều hướng dễ dò
  const navGroups = useMemo(() => {
    const groups: { label: string; items: ToeicQuestion[] }[] = []
    ;(questions || []).forEach((q) => {
      const raw = String(q.partNumber ?? '').trim()
      const label = /^\d+$/.test(raw) ? `Part ${raw}` : raw || (isVietnamese ? 'Khác' : 'Other')
      const last = groups[groups.length - 1]
      if (last && last.label === label) last.items.push(q)
      else groups.push({ label, items: [q] })
    })
    return groups
  }, [questions, isVietnamese])

  const filteredQuestions = useMemo(() => {
    if (reviewFilter === 'CORRECT') return correctList
    if (reviewFilter === 'WRONG') return incorrectList
    return questions || []
  }, [reviewFilter, correctList, incorrectList, questions])

  const rowVirtualizer = useVirtualizer({
    count: filteredQuestions.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 180,
    overscan: 5,
  })

  useEffect(() => {
    const target = pendingJumpRef.current
    if (target === null) return
    const index = filteredQuestions.findIndex((q) => q.questionNumber === target)
    pendingJumpRef.current = null
    if (index >= 0) rowVirtualizer.scrollToIndex(index, { align: 'start' })
  }, [filteredQuestions, rowVirtualizer])

  const jumpToQuestion = (qNum: number) => {
    const index = filteredQuestions.findIndex((q) => q.questionNumber === qNum)
    if (index >= 0) {
      rowVirtualizer.scrollToIndex(index, { align: 'start', behavior: 'smooth' })
      return
    }
    // Câu không thuộc bộ lọc đang chọn: chuyển về "Tất cả" rồi nhảy tới
    pendingJumpRef.current = qNum
    setReviewFilter('ALL')
  }

  // Câu đang hiển thị ở đầu khung cuộn để tô sáng trên bảng số
  const scrollOffset = rowVirtualizer.scrollOffset ?? 0
  const activeVirtual = rowVirtualizer
    .getVirtualItems()
    .find((item) => item.end > scrollOffset + 24)
  const activeQuestionNumber =
    activeVirtual !== undefined ? filteredQuestions[activeVirtual.index]?.questionNumber : undefined

  if (!questions || questions.length === 0) return null

  const navTone: Record<'correct' | 'wrong' | 'skipped', string> = {
    correct:
      'bg-emerald-500/12 text-emerald-700 border-emerald-500/30 hover:bg-emerald-500/20 dark:text-emerald-400',
    wrong: 'bg-rose-500/12 text-rose-700 border-rose-500/30 hover:bg-rose-500/20 dark:text-rose-400',
    skipped:
      'bg-surface-subtle text-text-tertiary border-border hover:border-text-tertiary/50 hover:text-text-secondary',
  }

  return (
    <Card className="dashboard-card overflow-hidden border border-slate-200/80 dark:border-slate-800 bg-surface shadow-sm">
      <CardContent className="p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
              <FileText size={22} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-text-primary">
                {isVietnamese ? 'Đáp Án Chi Tiết Của Từng Câu Hỏi' : 'Detailed Question Review'}
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                {isVietnamese
                  ? 'Xem lại câu trả lời của bạn, đối chiếu đáp án chuẩn và đọc lời giải thích chi tiết.'
                  : 'Review your chosen answers, check correct keys, and study detailed explanations.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setReviewFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                reviewFilter === 'ALL'
                  ? 'bg-primary text-white shadow-xs'
                  : 'bg-surface-subtle text-text-secondary hover:text-text-primary'
              }`}
            >
              {tUi('Tất cả (')}{questions.length})
            </button>
            <button
              type="button"
              onClick={() => setReviewFilter('CORRECT')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                reviewFilter === 'CORRECT'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400'
              }`}
            >
              {tUi('Làm đúng (')}{correctList.length})
            </button>
            <button
              type="button"
              onClick={() => setReviewFilter('WRONG')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                reviewFilter === 'WRONG'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
              }`}
            >
              {tUi('Làm sai (')}{incorrectList.length})
            </button>
          </div>
        </div>

        {filteredQuestions.length === 0 ? (
          <div className="py-8 text-center text-xs text-text-tertiary">
            {isVietnamese
              ? 'Không có câu hỏi nào phù hợp với bộ lọc.'
              : 'No questions match the selected filter.'}
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_240px]">
          <div ref={parentRef} className="max-h-[750px] overflow-y-auto pr-1">
            <div
              style={{
                height: `${rowVirtualizer.getTotalSize()}px`,
                width: '100%',
                position: 'relative',
              }}
            >
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const q = filteredQuestions[virtualRow.index]
                return (
                  <div
                    key={virtualRow.key}
                    data-index={virtualRow.index}
                    ref={rowVirtualizer.measureElement}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                  >
                    <div className="pb-4">
                      <ToeicReviewQuestionCard
                        question={q}
                        userAnswer={userAnswers[q.questionNumber]}
                        isExpanded={Boolean(expandedQuestions[q.questionNumber])}
                        onToggleExpand={() => toggleQuestionExpand(q.questionNumber)}
                        whisperTranscript={evaluatedAnswers[q.questionNumber]?.whisper_transcript}
                        aiScore={evaluatedAnswers[q.questionNumber]?.ai_score}
                        aiFeedback={evaluatedAnswers[q.questionNumber]?.ai_feedback}
                        isEvaluatingAI={isEvaluatingAI}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <aside className="order-first lg:order-none rounded-2xl border border-border bg-surface-secondary/60 p-4 lg:max-h-[750px] flex flex-col min-h-0">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
              <div className="flex items-center gap-2 text-xs font-bold text-text-primary">
                <ListOrdered size={15} className="text-primary" />
                {isVietnamese ? 'Danh sách câu hỏi' : 'Question list'}
              </div>
              <span className="text-[11px] font-semibold text-text-tertiary tabular-nums">
                {questions.length} {isVietnamese ? 'câu' : 'items'}
              </span>
            </div>

            <div className="mt-3 min-h-0 flex-1 overflow-y-auto max-h-48 lg:max-h-none pr-1 space-y-3.5">
              {navGroups.map((group, groupIndex) => (
                <div key={`${group.label}-${groupIndex}`}>
                  <p className="mb-1.5 text-[10px] font-black uppercase tracking-wider text-text-tertiary">
                    {group.label}
                  </p>
                  <div className="grid grid-cols-6 lg:grid-cols-5 gap-1.5">
                    {group.items.map((q) => {
                      const status = statusByNumber[q.questionNumber] ?? 'skipped'
                      const isActive = q.questionNumber === activeQuestionNumber
                      return (
                        <button
                          key={q.questionNumber}
                          type="button"
                          onClick={() => jumpToQuestion(q.questionNumber)}
                          title={
                            isVietnamese
                              ? `Câu ${q.questionNumber}`
                              : `Question ${q.questionNumber}`
                          }
                          className={`h-8 rounded-lg border text-[11px] font-bold tabular-nums transition-all duration-150 cursor-pointer active:scale-95 ${navTone[status]} ${
                            isActive ? 'ring-2 ring-primary ring-offset-1 ring-offset-surface' : ''
                          }`}
                        >
                          {q.questionNumber}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 pt-3 border-t border-border flex flex-wrap gap-x-3 gap-y-1.5 text-[10px] font-semibold text-text-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/60" />
                {isVietnamese ? 'Đúng' : 'Correct'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-500/60" />
                {isVietnamese ? 'Sai' : 'Wrong'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm border border-border bg-surface-subtle" />
                {isVietnamese ? 'Bỏ trống' : 'Skipped'}
              </span>
            </div>
          </aside>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
