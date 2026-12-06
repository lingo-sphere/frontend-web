// Thẻ hiển thị chi tiết từng câu hỏi đã chấm trong màn hình kết quả Ngữ pháp kèm tô sáng chỗ trống, so sánh đáp án và giải thích quy tắc.
'use client'

import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MinusCircle,
  XCircle,
} from 'lucide-react'
import { GrammarMedia } from '@/features/practice/components/grammar.media'
import {
  extractGrammarOptionKey,
  isGrammarOptionCorrect,
} from '@/features/practice/lib/grammar.helpers'
import {
  cleanGrammarExplanation,
  extractInlineBlankFill,
  formatGrammarOptionAnswer,
  getGrammarQuestionTypeLabel,
} from '@/features/practice/lib/grammar.result.helpers'
import type {
  GrammarQuestionItem,
  GrammarSessionResultDetail,
} from '@/features/practice/types/grammar-practice'

export interface GrammarResultQuestionCardProps {
  detail: GrammarSessionResultDetail
  question?: GrammarQuestionItem
  isExpanded: boolean
  isHighlighted: boolean
  onToggleExpand: (index: number) => void
}

function renderQuestionPrompt(
  text: string,
  inlineFill: string,
  isCorrect: boolean,
) {
  const blankMatches = text.match(/_{2,}/g)
  if (!blankMatches || blankMatches.length !== 1 || !inlineFill) {
    return <span>{text}</span>
  }

  const [before, after] = text.split(/_{2,}/)
  return (
    <>
      <span>{before}</span>
      <span
        className={`mx-1 inline-flex items-center rounded-lg border px-2 py-0.5 font-extrabold align-baseline ${
          isCorrect
            ? 'border-emerald-300/90 bg-emerald-100/80 text-emerald-800 dark:border-emerald-700/70 dark:bg-emerald-950/70 dark:text-emerald-300'
            : 'border-indigo-300/90 bg-indigo-100/80 text-indigo-800 dark:border-indigo-700/70 dark:bg-indigo-950/70 dark:text-indigo-200'
        }`}
      >
        {inlineFill}
      </span>
      <span>{after}</span>
    </>
  )
}

export function GrammarResultQuestionCard({
  detail,
  question,
  isExpanded,
  isHighlighted,
  onToggleExpand,
}: GrammarResultQuestionCardProps) {
  const isSkipped = !(detail.user_answer || '').trim()
  const qText = detail.question_text_en || question?.question_text_en || ''
  const userAnswerDisplay = formatGrammarOptionAnswer(detail.user_answer, question)
  const correctAnswerDisplay = formatGrammarOptionAnswer(
    detail.correct_answer,
    question,
  )
  const inlineFill = extractInlineBlankFill(detail.correct_answer, question)
  const explanation = cleanGrammarExplanation(
    detail.explanation_vi || detail.explanation,
    detail.correct_answer,
  )
  const questionTypeLabel = getGrammarQuestionTypeLabel(question?.question_type)
  const options =
    question?.question_type === 'MULTIPLE_CHOICE' && question.options?.length
      ? question.options
      : []
  const userOptionKey = extractGrammarOptionKey(detail.user_answer)
  const targetVocabularies =
    detail.target_vocabularies?.length
      ? detail.target_vocabularies
      : question?.target_vocabularies || []

  const accentBorderClass = detail.is_correct
    ? 'border-emerald-200/85 dark:border-emerald-900/45'
    : isSkipped
      ? 'border-border/90'
      : 'border-rose-200/90 dark:border-rose-900/50'

  const leftStripClass = detail.is_correct
    ? 'bg-emerald-500'
    : isSkipped
      ? 'bg-slate-400'
      : 'bg-rose-500'

  const numberBadgeClass = detail.is_correct
    ? 'bg-emerald-100 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800/60'
    : isSkipped
      ? 'bg-surface-subtle text-text-secondary border-border'
      : 'bg-rose-100 text-rose-800 border-rose-200/80 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800/60'

  return (
    <article
      id={`grammar-result-question-${detail.question_index}`}
      className={`relative scroll-mt-24 overflow-hidden rounded-2xl border bg-card shadow-2xs transition-all duration-200 ${accentBorderClass} ${
        isHighlighted
          ? 'ring-2 ring-indigo-500/40 border-indigo-400 dark:border-indigo-500 shadow-md'
          : 'hover:shadow-xs'
      }`}
    >
      <div
        aria-hidden="true"
        className={`absolute bottom-0 left-0 top-0 w-1 ${leftStripClass}`}
      />

      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={() => onToggleExpand(detail.question_index)}
        className={`flex w-full items-center justify-between gap-3 py-3.5 pl-5 pr-4 text-left transition-colors cursor-pointer ${
          isExpanded ? 'border-b border-border/65' : ''
        } ${
          detail.is_correct
            ? 'bg-emerald-50/45 hover:bg-emerald-50/75 dark:bg-emerald-950/15 dark:hover:bg-emerald-950/25'
            : isSkipped
              ? 'bg-surface-subtle/50 hover:bg-surface-subtle/80'
              : 'bg-rose-50/45 hover:bg-rose-50/75 dark:bg-rose-950/15 dark:hover:bg-rose-950/25'
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span
            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-extrabold tabular-nums ${numberBadgeClass}`}
          >
            {String(detail.question_index + 1).padStart(2, '0')}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-extrabold text-text-primary">
                Câu {detail.question_index + 1}
              </span>
              <span className="rounded-md border border-border/75 bg-card/85 px-2 py-0.5 text-[10.5px] font-bold text-text-secondary">
                {questionTypeLabel}
              </span>
            </div>
            {!isExpanded && qText && (
              <p className="mt-0.5 truncate text-xs text-text-secondary">
                {qText}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {detail.is_correct ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/90 bg-emerald-100/90 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/70 dark:text-emerald-300">
              <Check size={12} strokeWidth={3} />
              <span>Đúng</span>
            </span>
          ) : isSkipped ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-xs font-bold text-text-secondary">
              <MinusCircle size={12} />
              <span>Bỏ qua</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200/90 bg-rose-100/90 px-2.5 py-0.5 text-xs font-bold text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/70 dark:text-rose-300">
              <XCircle size={12} strokeWidth={2.5} />
              <span>Chưa đúng</span>
            </span>
          )}

          <span className="flex h-7 w-7 items-center justify-center rounded-lg text-text-secondary transition hover:bg-card/80">
            {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </span>
        </div>
      </button>

      {isExpanded && (
        <div className="space-y-4 p-5 pl-6">
          <div className="space-y-1.5 rounded-xl border border-border/75 bg-surface-subtle/40 p-4">
            <h4 className="text-[15px] font-bold leading-relaxed text-text-primary sm:text-base">
              {renderQuestionPrompt(qText, inlineFill, detail.is_correct)}
            </h4>
            {question?.question_text_vi && (
              <p className="text-xs leading-relaxed text-text-secondary sm:text-[13px]">
                {question.question_text_vi}
              </p>
            )}
          </div>

          {question?.media_id && (
            <div className="overflow-hidden rounded-xl border border-border/75 bg-surface-subtle/30 p-3">
              <GrammarMedia id={question.media_id} />
            </div>
          )}

          {options.length > 0 && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {options.map((opt) => {
                const isOptCorrect = isGrammarOptionCorrect(
                  detail.correct_answer,
                  opt,
                )
                const isUserChoice =
                  Boolean(userOptionKey) &&
                  userOptionKey === opt.key.trim().toUpperCase()
                const isWrongPick = isUserChoice && !isOptCorrect

                return (
                  <div
                    key={opt.key}
                    className={`flex items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs sm:text-[13px] transition ${
                      isOptCorrect
                        ? 'border-emerald-300/90 bg-emerald-50/75 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/35 dark:text-emerald-200'
                        : isWrongPick
                          ? 'border-rose-300/90 bg-rose-50/75 text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/35 dark:text-rose-200'
                          : 'border-border/70 bg-surface-subtle/30 text-text-secondary'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold ${
                          isOptCorrect
                            ? 'bg-emerald-600 text-white'
                            : isWrongPick
                              ? 'bg-rose-600 text-white'
                              : 'border border-border bg-card text-text-secondary'
                        }`}
                      >
                        {opt.key}
                      </span>
                      <span
                        className={`truncate ${
                          isOptCorrect || isWrongPick ? 'font-bold' : 'font-medium'
                        }`}
                      >
                        {opt.text}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {isWrongPick && (
                        <span className="rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-900/60 dark:text-rose-200">
                          Bạn chọn
                        </span>
                      )}
                      {isOptCorrect && (
                        <CheckCircle2
                          size={15}
                          className="text-emerald-600 dark:text-emerald-400"
                        />
                      )}
                      {isWrongPick && (
                        <XCircle
                          size={15}
                          className="text-rose-600 dark:text-rose-400"
                        />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {detail.is_correct ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-4 py-2.5 text-xs sm:text-sm dark:border-emerald-900/50 dark:bg-emerald-950/25">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 size={15} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span className="font-semibold">Đáp án của bạn:</span>
              </div>
              <span className="rounded-lg bg-emerald-100/90 px-2.5 py-0.5 font-extrabold text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200">
                {userAnswerDisplay}
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-xl border border-rose-200/85 bg-rose-50/55 px-4 py-3 dark:border-rose-900/50 dark:bg-rose-950/25">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                  <XCircle size={13} />
                  <span>Đáp án của bạn</span>
                </div>
                <p
                  className={`mt-1.5 text-sm font-bold ${
                    isSkipped
                      ? 'italic text-text-tertiary'
                      : 'text-rose-700 line-through decoration-rose-400/80 dark:text-rose-300'
                  }`}
                >
                  {userAnswerDisplay}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-200/85 bg-emerald-50/55 px-4 py-3 dark:border-emerald-900/50 dark:bg-emerald-950/25">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 size={13} />
                  <span>Đáp án đúng</span>
                </div>
                <p className="mt-1.5 text-sm font-extrabold text-emerald-800 dark:text-emerald-200">
                  {correctAnswerDisplay}
                </p>
              </div>
            </div>
          )}

          {explanation && (
            <div className="relative overflow-hidden rounded-xl border border-indigo-200/75 bg-indigo-50/45 p-4 pl-5 dark:border-indigo-900/50 dark:bg-indigo-950/25 space-y-1.5">
              <div
                aria-hidden="true"
                className="absolute bottom-0 left-0 top-0 w-1 bg-gradient-to-b from-[#232DC4] to-[#4f46e5]"
              />
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-800 dark:text-indigo-300">
                <BookOpen
                  size={14}
                  className="shrink-0 text-indigo-600 dark:text-indigo-400"
                />
                <span>Quy tắc ngữ pháp & Giải thích</span>
              </div>
              <p className="text-xs leading-relaxed text-text-secondary sm:text-[13.5px]">
                {explanation}
              </p>
            </div>
          )}

          {targetVocabularies.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
                Từ vựng trọng tâm:
              </span>
              {targetVocabularies.map((vocab, idx) => (
                <span
                  key={vocab.vocabulary_id || `${vocab.word}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border/75 bg-surface-subtle/60 px-2.5 py-1 text-xs"
                >
                  <span className="font-bold text-text-primary">{vocab.word}</span>
                  {vocab.pos && (
                    <span className="text-[10.5px] font-semibold text-indigo-600 dark:text-indigo-400">
                      ({vocab.pos})
                    </span>
                  )}
                  <span className="text-text-secondary">— {vocab.meaning_vi}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  )
}
