// Khung hiển thị câu hỏi Reading, danh sách lựa chọn A-D và thanh điều hướng câu hỏi neo đáy.
'use client'

import {
  Check,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  Tag,
} from 'lucide-react'
import { PracticeOptionKey } from '@/features/practice/components/practice.keyboard'
import { formatReadingSkillLabel } from '@/features/practice/lib/reading-display'
import { useLanguage } from '@/hooks/use.language'
import type { ReadingQuestion } from '@/features/practice/types/reading'

export interface ReadingQuestionPanelProps {
  questions: ReadingQuestion[]
  activeQuestionIndex: number
  userAnswers: Record<string, string>
  answeredCount: number
  isDisabled: boolean
  onSelectQuestion: (index: number) => void
  onSelectOption: (questionId: string, optionKey: string) => void
}

export function ReadingQuestionPanel({
  questions,
  activeQuestionIndex,
  userAnswers,
  answeredCount,
  isDisabled,
  onSelectQuestion,
  onSelectOption,
}: ReadingQuestionPanelProps) {
  const { isVietnamese: isVi } = useLanguage()
  const currentQuestion = questions[activeQuestionIndex]
  const currentQuestionId = currentQuestion
    ? currentQuestion._id || currentQuestion.id || ''
    : ''
  const options = currentQuestion
    ? currentQuestion.options || currentQuestion.question_data?.options || []
    : []

  return (
    <section
      aria-label={isVi ? 'Câu hỏi và lựa chọn đáp án' : 'Questions and answer choices'}
      className="flex min-h-[480px] flex-col overflow-hidden rounded-2xl border border-border/85 bg-card shadow-xs lg:col-span-5 lg:min-h-0"
    >
      <div className="shrink-0 space-y-2.5 border-b border-border/75 bg-surface-subtle/60 px-4 py-3 sm:px-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-200/70 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400">
              <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
              {isVi ? 'Danh sách câu hỏi' : 'Questions'}
            </h2>
          </div>

          <span className="rounded-full border border-border/80 bg-card px-2.5 py-0.5 text-[11px] font-bold text-text-secondary tabular-nums">
            {isVi ? 'Câu' : 'Q'}{' '}
            <span className="text-text-primary">
              {questions.length > 0 ? activeQuestionIndex + 1 : 0}
            </span>{' '}
            / {questions.length}
          </span>
        </div>

        {questions.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {questions.map((question, index) => {
              const questionId = question._id || question.id || ''
              const isAnswered = Boolean(userAnswers[questionId])
              const isActive = index === activeQuestionIndex

              return (
                <button
                  key={questionId || index}
                  type="button"
                  onClick={() => onSelectQuestion(index)}
                  className={`relative flex h-8 min-w-8 items-center justify-center rounded-xl px-2 text-xs font-extrabold transition-all tabular-nums cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-br from-[#232DC4] to-[#4F46E5] text-white ring-2 ring-indigo-500/20 shadow-sm'
                      : isAnswered
                        ? 'border border-emerald-300/90 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80 dark:border-emerald-700/60 dark:bg-emerald-950/45 dark:text-emerald-300'
                        : 'border border-border/85 bg-card text-text-secondary hover:border-indigo-300 hover:text-indigo-700'
                  }`}
                >
                  <span>{index + 1}</span>
                  {isAnswered && !isActive && (
                    <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-card bg-emerald-500" />
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {currentQuestion ? (
        <>
          <div
            data-practice-question
            tabIndex={-1}
            role="group"
            aria-label={`${isVi ? 'Câu' : 'Question'} ${activeQuestionIndex + 1}: ${currentQuestion.question_text_en}`}
            className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 space-y-5"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200/80 bg-indigo-50 px-2.5 py-1 text-[11px] font-extrabold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300">
                    <Tag size={11} />
                    <span>{formatReadingSkillLabel(currentQuestion.exercise_type, isVi)}</span>
                  </span>

                  {currentQuestion.line_start !== undefined && (
                    <span className="rounded-lg border border-border/80 bg-surface-subtle/70 px-2 py-0.5 text-[11px] font-semibold text-text-secondary">
                      {isVi ? 'Dòng' : 'Line'} {currentQuestion.line_start}
                      {currentQuestion.line_end !== undefined
                        ? ` – ${currentQuestion.line_end}`
                        : ''}
                    </span>
                  )}
                </div>

                {Boolean(userAnswers[currentQuestionId]) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                    <Check size={11} strokeWidth={3} />
                    <span>{isVi ? 'Đã chọn' : 'Selected'} {userAnswers[currentQuestionId]}</span>
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <h3 className="text-[15.5px] font-extrabold leading-snug text-text-primary sm:text-base">
                  <span className="mr-2 inline-flex items-center rounded-md bg-primary/12 px-2 py-0.5 text-xs font-black text-primary align-middle">
                    {isVi ? 'Câu' : 'Q'} {activeQuestionIndex + 1}
                  </span>
                  <span className="align-middle">
                    {currentQuestion.question_text_en}
                  </span>
                </h3>

                {isVi && currentQuestion.question_text_vi && (
                  <p className="text-xs italic leading-relaxed text-text-secondary">
                    {currentQuestion.question_text_vi}
                  </p>
                )}

                {(isVi
                  ? currentQuestion.instruction_vi || currentQuestion.instruction_en
                  : currentQuestion.instruction_en || currentQuestion.instruction_vi) && (
                  <p className="text-xs font-medium text-text-tertiary">
                    {isVi
                      ? currentQuestion.instruction_vi || currentQuestion.instruction_en
                      : currentQuestion.instruction_en || currentQuestion.instruction_vi}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              {options.map((option, optionIndex) => {
                const isSelected = userAnswers[currentQuestionId] === option.key

                return (
                  <button
                    key={option.key}
                    data-practice-option={option.key}
                    type="button"
                    onClick={() =>
                      onSelectOption(currentQuestionId, option.key)
                    }
                    disabled={isDisabled}
                    className={`group flex w-full items-center gap-3.5 rounded-2xl border p-3.5 sm:p-4 text-left transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50/75 ring-2 ring-indigo-500/15 shadow-xs dark:border-indigo-500/80 dark:bg-indigo-950/35'
                        : 'border-border/80 bg-card hover:border-indigo-300/90 hover:bg-surface-subtle/50 hover:shadow-2xs'
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold transition-all ${
                        isSelected
                          ? 'bg-gradient-to-br from-[#232DC4] to-[#4F46E5] text-white shadow-xs'
                          : 'border border-border/90 bg-surface-subtle text-text-secondary group-hover:border-indigo-300 group-hover:text-indigo-700'
                      }`}
                    >
                      {option.key}
                    </span>

                    <span
                      className={`flex-1 text-[13.5px] leading-relaxed ${
                        isSelected
                          ? 'font-semibold text-text-primary'
                          : 'font-medium text-text-primary/90'
                      }`}
                    >
                      {option.text}
                    </span>

                    {isSelected && (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
                        <Check size={12} strokeWidth={3} />
                      </span>
                    )}

                    <PracticeOptionKey index={optionIndex} />
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border/80 bg-card/95 px-4 py-3.5 sm:px-5">
            <button
              type="button"
              data-practice-action="previous"
              onClick={() =>
                onSelectQuestion(Math.max(0, activeQuestionIndex - 1))
              }
              disabled={activeQuestionIndex === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/90 bg-surface px-3.5 text-xs font-bold text-text-secondary shadow-2xs transition hover:border-primary/40 hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <ChevronLeft size={15} />
              <span>{isVi ? 'Câu trước' : 'Previous'}</span>
            </button>

            <span className="text-[11.5px] font-semibold text-text-tertiary tabular-nums">
              {isVi ? 'Đã chọn' : 'Answered'} {answeredCount}/{questions.length}
            </span>

            <button
              type="button"
              data-practice-action="next"
              onClick={() =>
                onSelectQuestion(
                  Math.min(questions.length - 1, activeQuestionIndex + 1),
                )
              }
              disabled={activeQuestionIndex === questions.length - 1}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-indigo-200/90 bg-indigo-50 px-3.5 text-xs font-extrabold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:border-border disabled:bg-surface disabled:text-text-tertiary disabled:opacity-45 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
            >
              <span>{isVi ? 'Câu tiếp' : 'Next'}</span>
              <ChevronRight size={15} />
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-1 items-center justify-center p-6 text-xs font-medium text-text-tertiary">
          {isVi ? 'Chưa có câu hỏi cho bài đọc này.' : 'No questions available for this passage.'}
        </div>
      )}
    </section>
  )
}
