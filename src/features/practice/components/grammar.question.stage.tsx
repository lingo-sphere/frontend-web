// Khu vực hiển thị câu hỏi Ngữ pháp tương tác chính hỗ trợ trắc nghiệm, điền chỗ trống, sắp xếp câu và phản hồi tức thì.
'use client'

import {
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ListChecks,
  Loader2,
  PenLine,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react'
import { PracticeOptionKey } from '@/features/practice/components/practice.keyboard'
import { GrammarMedia } from '@/features/practice/components/grammar.media'
import { isGrammarOptionCorrect } from '@/features/practice/lib/grammar.helpers'
import type {
  GrammarFeedback,
  GrammarQuestionItem,
} from '@/features/practice/types/grammar-practice'
import { tUi } from '@/i18n/ui.text'

export interface GrammarQuestionStageProps {
  currentIndex: number
  totalQuestions: number
  currentQuestion: GrammarQuestionItem
  currentAnswer: string
  reorderSelectedWords: string[]
  checked: GrammarFeedback | undefined
  cleanedExplanation: string
  locked: boolean
  isReady: boolean
  isChecking: boolean
  isSubmitting: boolean
  isPending: boolean
  onChangeAnswer: (answer: string) => void
  onSelectWord: (word: string) => void
  onRemoveWord: (wordIndex: number) => void
  onResetReorder: () => void
  onCheckAnswer: () => void
  onNextOrFinish: () => void
  onRetrySubmit: () => void
}

function getQuestionTypeMeta(type: GrammarQuestionItem['question_type']) {
  switch (type) {
    case 'MULTIPLE_CHOICE':
      return {
        label: 'Trắc nghiệm',
        icon: ListChecks,
        badgeClass:
          'border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300',
      }
    case 'FILL_BLANK':
      return {
        label: 'Điền vào chỗ trống',
        icon: PenLine,
        badgeClass:
          'border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-300',
      }
    case 'ORDERING':
      return {
        label: 'Sắp xếp câu',
        icon: ArrowLeftRight,
        badgeClass:
          'border-violet-200/80 bg-violet-50 text-violet-700 dark:border-violet-800/60 dark:bg-violet-950/60 dark:text-violet-300',
      }
    default:
      return {
        label: tUi('Trả lời ngắn'),
        icon: PenLine,
        badgeClass:
          'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300',
      }
  }
}

export function GrammarQuestionStage({
  currentIndex,
  totalQuestions,
  currentQuestion,
  currentAnswer,
  reorderSelectedWords,
  checked,
  cleanedExplanation,
  locked,
  isReady,
  isChecking,
  isSubmitting,
  isPending,
  onChangeAnswer,
  onSelectWord,
  onRemoveWord,
  onResetReorder,
  onCheckAnswer,
  onNextOrFinish,
  onRetrySubmit,
}: GrammarQuestionStageProps) {
  const isChecked = Boolean(checked)
  const isCorrect = checked?.is_correct || false
  const progressPercent =
    totalQuestions > 0
      ? Math.round(((currentIndex + 1) / totalQuestions) * 100)
      : 0
  const typeMeta = getQuestionTypeMeta(currentQuestion.question_type)
  const TypeIcon = typeMeta.icon
  const orderingItems = currentQuestion.ordering_items || []

  return (
    <section
      aria-label={tUi('Khu vực làm bài ngữ pháp')}
      className="overflow-hidden rounded-[24px] border border-border/85 bg-card shadow-sm lg:col-span-8"
    >
      <div className="h-1.5 w-full bg-surface-subtle">
        <div
          className="h-full bg-gradient-to-r from-[#232DC4] via-[#3441DC] to-[#4F46E5] transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div
        data-practice-question
        tabIndex={-1}
        role="group"
        aria-label={tUi('Câu {{v0}}: {{v1}}', { v0: currentIndex + 1, v1: currentQuestion.question_text_en })}
        className="space-y-6 p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-lg bg-primary/12 px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider text-primary tabular-nums">
              {tUi('Câu')} {currentIndex + 1} / {totalQuestions}
            </span>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-bold ${typeMeta.badgeClass}`}
          >
            <TypeIcon size={13} />
            <span>{typeMeta.label}</span>
          </span>
        </div>

        <div className="rounded-2xl border border-border/75 bg-surface-subtle/45 p-5 sm:p-6 space-y-2">
          <p className="text-lg font-extrabold leading-relaxed tracking-tight text-text-primary sm:text-[21px]">
            {currentQuestion.question_text_en}
          </p>
          {currentQuestion.question_text_vi && (
            <p className="text-sm leading-relaxed text-text-secondary">
              {currentQuestion.question_text_vi}
            </p>
          )}
          {(currentQuestion.instruction_vi || currentQuestion.instruction_en) && (
            <p className="text-xs font-medium text-text-tertiary">
              {currentQuestion.instruction_vi || currentQuestion.instruction_en}
            </p>
          )}
        </div>

        {currentQuestion.media_id && (
          <GrammarMedia
            key={currentQuestion.media_id}
            id={currentQuestion.media_id}
          />
        )}

        {currentQuestion.question_type === 'MULTIPLE_CHOICE' &&
          currentQuestion.options && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {currentQuestion.options.map((opt, optionIndex) => {
                const isSelected =
                  currentAnswer.toUpperCase() === opt.key.toUpperCase()
                const isOptionCorrect =
                  isChecked &&
                  Boolean(checked) &&
                  isGrammarOptionCorrect(checked?.correct_answer, opt)
                const isWrongSelection =
                  isChecked && isSelected && !isCorrect

                return (
                  <button
                    key={opt.key}
                    data-practice-option={opt.key}
                    type="button"
                    disabled={locked}
                    onClick={() => onChangeAnswer(opt.key)}
                    className={`group flex items-center gap-3.5 rounded-2xl border p-4 text-left transition-all cursor-pointer disabled:cursor-default ${
                      isOptionCorrect
                        ? 'border-emerald-500 bg-emerald-50/75 ring-2 ring-emerald-500/15 dark:bg-emerald-950/35'
                        : isWrongSelection
                          ? 'border-rose-500 bg-rose-50/75 ring-2 ring-rose-500/15 dark:bg-rose-950/35'
                          : isSelected
                            ? 'border-indigo-500 bg-indigo-50/75 ring-2 ring-indigo-500/15 shadow-xs dark:bg-indigo-950/35'
                            : 'border-border/85 bg-card hover:border-indigo-300/90 hover:bg-surface-subtle/50 hover:shadow-2xs'
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold transition-all ${
                        isOptionCorrect
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : isWrongSelection
                            ? 'bg-rose-600 text-white shadow-xs'
                            : isSelected
                              ? 'bg-gradient-to-br from-[#232DC4] to-[#4F46E5] text-white shadow-xs'
                              : 'border border-border/85 bg-surface-subtle text-text-secondary group-hover:border-indigo-300 group-hover:text-indigo-700'
                      }`}
                    >
                      {opt.key}
                    </span>

                    <span className="flex-1 text-sm font-semibold leading-snug text-text-primary sm:text-[15px]">
                      {opt.text}
                    </span>

                    {isOptionCorrect && (
                      <CheckCircle2
                        size={18}
                        className="shrink-0 text-emerald-600"
                      />
                    )}
                    {isWrongSelection && (
                      <XCircle size={18} className="shrink-0 text-rose-600" />
                    )}

                    <PracticeOptionKey index={optionIndex} />
                  </button>
                )
              })}
            </div>
          )}

        {(currentQuestion.question_type === 'FILL_BLANK' ||
          currentQuestion.question_type === 'SHORT_ANSWER') && (
          <div className="space-y-2.5">
            <label className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-text-secondary">
              <span>{tUi('Nhập câu trả lời chính xác')}</span>
              <span className="font-medium normal-case text-text-tertiary">
                {tUi('Nhấn Enter để kiểm tra')}
              </span>
            </label>
            <div className="relative">
              <PenLine
                size={17}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-tertiary"
              />
              <input
                type="text"
                disabled={locked}
                value={currentAnswer}
                onChange={(event) => onChangeAnswer(event.target.value)}
                onKeyDown={(event) => {
                  if (
                    event.key === 'Enter' &&
                    !locked &&
                    currentAnswer.trim()
                  ) {
                    onCheckAnswer()
                  }
                }}
                placeholder={tUi('Nhập từ hoặc cụm từ tiếng Anh...')}
                className={`w-full rounded-2xl border bg-surface-subtle/50 py-3.5 pl-11 pr-4 text-base font-semibold text-text-primary placeholder:font-normal placeholder:text-text-tertiary transition focus:bg-card focus:outline-none focus:ring-2 ${
                  isChecked
                    ? isCorrect
                      ? 'border-emerald-500 ring-emerald-500/20'
                      : 'border-rose-500 ring-rose-500/20'
                    : 'border-border/90 focus:border-indigo-500 focus:ring-indigo-500/20'
                }`}
              />
            </div>
          </div>
        )}

        {currentQuestion.question_type === 'ORDERING' &&
          orderingItems.length > 0 && (
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
                    {tUi('Câu bạn ghép (')}{reorderSelectedWords.length}/
                    {orderingItems.length})
                  </span>
                  {reorderSelectedWords.length > 0 && !isChecked && (
                    <button
                      type="button"
                      disabled={locked}
                      onClick={onResetReorder}
                      className="inline-flex items-center gap-1 rounded-lg border border-border/80 bg-surface px-2.5 py-1 text-xs font-semibold text-text-secondary transition hover:border-rose-300 hover:text-rose-600 cursor-pointer"
                    >
                      <RotateCcw size={12} />
                      <span>{tUi('Đặt lại')}</span>
                    </button>
                  )}
                </div>

                <div
                  className={`flex min-h-[86px] flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed p-4 transition-colors ${
                    isChecked
                      ? isCorrect
                        ? 'border-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/20'
                        : 'border-rose-400 bg-rose-50/40 dark:bg-rose-950/20'
                      : reorderSelectedWords.length > 0
                        ? 'border-indigo-300 bg-indigo-50/35 dark:border-indigo-700/60 dark:bg-indigo-950/20'
                        : 'border-border bg-surface-subtle/50'
                  }`}
                >
                  {reorderSelectedWords.length === 0 ? (
                    <span className="select-none text-sm text-text-tertiary">
                      {tUi('Nhấp vào các khối từ bên dưới theo đúng thứ tự để ghép thành câu hoàn chỉnh...')}
                    </span>
                  ) : (
                    reorderSelectedWords.map((word, wordIdx) => (
                      <button
                        key={`${word}-${wordIdx}`}
                        type="button"
                        disabled={locked}
                        onClick={() => onRemoveWord(wordIdx)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4F46E5] px-3.5 py-2 text-sm font-bold text-white shadow-sm transition-all hover:brightness-110 active:scale-95 disabled:opacity-90 cursor-pointer"
                      >
                        <span>{word}</span>
                        {!locked && <X size={13} className="opacity-80" />}
                      </button>
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-2.5">
                <span className="block text-xs font-extrabold uppercase tracking-wider text-text-tertiary">
                  {tUi('Ngân hàng từ')}
                </span>

                <div className="flex flex-wrap gap-2.5">
                  {orderingItems.map((word, wordIdx) => {
                    const timesUsed = reorderSelectedWords.filter(
                      (item) => item === word,
                    ).length
                    const timesInSource = orderingItems.filter(
                      (item) => item === word,
                    ).length
                    const isExhausted = timesUsed >= timesInSource

                    return (
                      <button
                        key={`${word}-${wordIdx}`}
                        type="button"
                        disabled={isExhausted || locked}
                        onClick={() => onSelectWord(word)}
                        className={`rounded-xl border px-4 py-2.5 text-sm font-bold transition-all ${
                          isExhausted
                            ? 'cursor-not-allowed border-dashed border-border/80 bg-surface-subtle/60 text-text-tertiary/45'
                            : 'cursor-pointer border-border/90 bg-card text-text-primary shadow-2xs hover:-translate-y-0.5 hover:border-indigo-400 hover:bg-indigo-50/55 hover:text-indigo-700 hover:shadow-xs active:scale-95 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300'
                        }`}
                      >
                        {word}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

        {isChecked && checked && (
          <div
            className={`rounded-2xl border p-4 sm:p-5 animate-in fade-in duration-200 space-y-3 ${
              isCorrect
                ? 'border-emerald-300/80 bg-emerald-50/65 dark:border-emerald-800/60 dark:bg-emerald-950/30'
                : 'border-rose-300/80 bg-rose-50/65 dark:border-rose-800/60 dark:bg-rose-950/30'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white ${
                    isCorrect ? 'bg-emerald-600' : 'bg-rose-600'
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 size={18} />
                  ) : (
                    <XCircle size={18} />
                  )}
                </span>
                <p
                  className={`text-sm font-extrabold ${
                    isCorrect
                      ? 'text-emerald-800 dark:text-emerald-300'
                      : 'text-rose-800 dark:text-rose-300'
                  }`}
                >
                  {isCorrect
                    ? tUi('Chính xác! Làm rất tốt!')
                    : tUi('Chưa chính xác! Hãy xem lại quy tắc bên dưới.')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-text-secondary">
                  {tUi('Đáp án đúng:')}
                </span>
                <span
                  className={`inline-flex items-center rounded-xl border bg-card px-3 py-1 text-sm font-extrabold shadow-2xs ${
                    isCorrect
                      ? 'border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-300'
                      : 'border-rose-300 text-rose-700 dark:border-rose-700 dark:text-rose-300'
                  }`}
                >
                  {checked.correct_answer}
                </span>
              </div>
            </div>

            {cleanedExplanation && (
              <div className="flex items-start gap-2.5 rounded-xl border border-border/60 bg-card/85 p-3.5 text-sm leading-relaxed text-text-secondary">
                <BookOpen
                  size={15}
                  className="mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-400"
                />
                <p>{cleanedExplanation}</p>
              </div>
            )}

            {!isCorrect && (
              <p className="text-xs font-medium text-text-tertiary">
                {tUi('Câu sai sẽ được tự động lưu vào Sổ tay lỗi sai khi bạn nộp cả bài.')}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/75 pt-5">
          <div className="flex items-center gap-2 text-xs font-medium text-text-tertiary">
            <Sparkles size={14} className="text-indigo-500" />
            <span>
              {!isChecked
                ? tUi('Hoàn thành câu trả lời rồi bấm Kiểm tra để xem giải thích ngay.')
                : currentIndex < totalQuestions - 1
                  ? tUi('Sẵn sàng chuyển sang câu hỏi tiếp theo.')
                  : tUi('Bạn đã hoàn tất câu cuối cùng, bấm Xem kết quả để tổng kết.')}
            </span>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            {!isChecked && !isPending ? (
              <button
                type="button"
                disabled={!currentAnswer.trim() || locked}
                data-practice-action="check"
                onClick={onCheckAnswer}
                className="inline-flex h-11 min-w-[144px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4F46E5] px-6 text-sm font-extrabold text-white shadow-md shadow-indigo-600/20 transition-all hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                {isChecking ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>{tUi('Đang kiểm tra…')}</span>
                  </>
                ) : (
                  <span>{tUi('Kiểm tra')}</span>
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled={isSubmitting || isChecking || !isReady}
                data-practice-action={
                  isPending || currentIndex === totalQuestions - 1
                    ? 'submit'
                    : 'next'
                }
                onClick={isPending ? onRetrySubmit : onNextOrFinish}
                className="inline-flex h-11 min-w-[164px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4F46E5] px-6 text-sm font-extrabold text-white shadow-md shadow-indigo-600/20 transition-all hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>{tUi('Đang nộp bài…')}</span>
                  </>
                ) : (
                  <>
                    <span>
                      {isPending
                        ? tUi('Thử nộp lại')
                        : currentIndex < totalQuestions - 1
                          ? tUi('Câu tiếp theo')
                          : tUi('Xem kết quả')}
                    </span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
