// Cột thông tin đồng hành phiên luyện Ngữ pháp hiển thị lộ trình câu hỏi, thống kê trực tiếp, cơ cấu dạng bài và từ vựng trọng tâm.
'use client'

import {
  BookOpen,
  Check,
  CheckCircle2,
  Layers,
  ListChecks,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react'
import type {
  GrammarFeedback,
  GrammarQuestionItem,
  GrammarSession,
} from '@/features/practice/types/grammar-practice'
import { tUi } from '@/i18n/ui.text'

export interface GrammarSessionSidebarProps {
  session: GrammarSession
  currentIndex: number
  currentQuestion: GrammarQuestionItem
  checkedMap: Record<string, GrammarFeedback>
}

const QUESTION_TYPE_LABELS: Record<
  GrammarQuestionItem['question_type'],
  string
> = {
  get MULTIPLE_CHOICE() { return tUi('Trắc nghiệm') },
  get FILL_BLANK() { return tUi('Điền vào chỗ trống') },
  get ORDERING() { return tUi('Sắp xếp câu') },
  get SHORT_ANSWER() { return tUi('Trả lời ngắn') },
}

export function GrammarSessionSidebar({
  session,
  currentIndex,
  currentQuestion,
  checkedMap,
}: GrammarSessionSidebarProps) {
  const checkedEntries = Object.values(checkedMap)
  const checkedCount = checkedEntries.length
  const correctCount = checkedEntries.filter((item) => item.is_correct).length
  const incorrectCount = checkedCount - correctCount
  const accuracyRate =
    checkedCount > 0 ? Math.round((correctCount / checkedCount) * 100) : null

  const typeDistribution = session.questions.reduce<
    Partial<Record<GrammarQuestionItem['question_type'], number>>
  >((acc, question) => {
    acc[question.question_type] = (acc[question.question_type] || 0) + 1
    return acc
  }, {})

  const distributionEntries = (
    Object.entries(typeDistribution) as Array<
      [GrammarQuestionItem['question_type'], number]
    >
  ).filter(([, count]) => count > 0)

  const targetVocabularies = currentQuestion.target_vocabularies || []

  return (
    <aside
      aria-label={tUi('Tiến độ và thông tin phiên luyện ngữ pháp')}
      className="space-y-4 lg:col-span-4 lg:sticky lg:top-20"
    >
      <div className="rounded-[22px] border border-border/85 bg-card p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-200/70 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400">
              <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
              {tUi('Lộ trình câu hỏi')}
            </h2>
          </div>

          <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-bold text-text-secondary tabular-nums">
            {checkedCount}/{session.total_questions} {tUi('đã chấm')}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-border/75 bg-surface-subtle/50 p-2.5 text-center">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-text-tertiary">
              {tUi('Chính xác')}
            </p>
            <p className="mt-1 text-lg font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
              {correctCount}
            </p>
          </div>

          <div className="rounded-xl border border-border/75 bg-surface-subtle/50 p-2.5 text-center">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-text-tertiary">
              {tUi('Chưa đúng')}
            </p>
            <p className="mt-1 text-lg font-black text-rose-600 dark:text-rose-400 tabular-nums">
              {incorrectCount}
            </p>
          </div>

          <div className="rounded-xl border border-border/75 bg-surface-subtle/50 p-2.5 text-center">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-text-tertiary">
              {tUi('Tỉ lệ đúng')}
            </p>
            <p className="mt-1 text-lg font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
              {accuracyRate !== null ? `${accuracyRate}%` : '—'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {session.questions.map((question, idx) => {
            const feedback = checkedMap[String(idx)]
            const isCurrent = idx === currentIndex
            const isCorrect = feedback?.is_correct === true
            const isWrong = Boolean(feedback) && !feedback.is_correct

            return (
              <div
                key={question.question_id || idx}
                aria-current={isCurrent ? 'step' : undefined}
                className={`flex h-9 items-center justify-center gap-1 rounded-xl border text-xs font-extrabold transition-all tabular-nums ${
                  isCurrent
                    ? 'border-indigo-600 bg-gradient-to-br from-[#232DC4] to-[#4F46E5] text-white ring-2 ring-indigo-500/20 shadow-sm'
                    : isCorrect
                      ? 'border-emerald-300/90 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : isWrong
                        ? 'border-rose-300/90 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300'
                        : 'border-border/75 bg-surface-subtle/40 text-text-tertiary'
                }`}
              >
                {isCorrect ? (
                  <Check size={13} strokeWidth={3} />
                ) : isWrong ? (
                  <X size={13} strokeWidth={3} />
                ) : (
                  <span>{idx + 1}</span>
                )}
              </div>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-border/60 pt-3 text-[11px] font-medium text-text-tertiary">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
            <span>{tUi('Đang làm')}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 size={12} className="text-emerald-600" />
            <span>{tUi('Đúng')}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <XCircle size={12} className="text-rose-600" />
            <span>Sai</span>
          </span>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-[22px] border border-border/85 bg-card p-5 pl-6 shadow-xs space-y-3.5">
        <div className="absolute bottom-0 left-0 top-0 w-1 bg-gradient-to-b from-[#232DC4] to-[#4F46E5]" />

        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-sky-200/70 bg-sky-50 text-sky-600 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-400">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
            {tUi('Cấu trúc phiên luyện tập')}
          </h3>
        </div>

        <div className="space-y-1">
          <p className="text-sm font-bold text-text-primary">
            {session.topic_name_vi || session.topic_name_en}
          </p>
          {session.topic_name_en &&
            session.topic_name_vi &&
            session.topic_name_en !== session.topic_name_vi && (
              <p className="text-xs text-text-tertiary">
                {session.topic_name_en}
              </p>
            )}
        </div>

        {distributionEntries.length > 0 && (
          <div className="space-y-1.5 pt-1">
            {distributionEntries.map(([type, count]) => (
              <div
                key={type}
                className="flex items-center justify-between rounded-xl border border-border/70 bg-surface-subtle/45 px-3 py-2 text-xs"
              >
                <span className="font-semibold text-text-secondary">
                  {QUESTION_TYPE_LABELS[type]}
                </span>
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-extrabold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 tabular-nums">
                  {count} {tUi('câu')}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/45 p-3 text-[11.5px] leading-relaxed text-text-secondary dark:border-indigo-800/50 dark:bg-indigo-950/25">
          <div className="mb-1 flex items-center gap-1.5 font-bold text-indigo-700 dark:text-indigo-300">
            <Sparkles size={12} />
            <span>{tUi('Chấm tức thì & Lưu lỗi sai')}</span>
          </div>
          {tUi('Mỗi câu được chấm ngay kèm giải thích quy tắc. Các câu chưa chính xác sẽ tự động lưu vào Sổ tay lỗi sai khi bạn hoàn tất phiên.')}
        </div>
      </div>

      {targetVocabularies.length > 0 && (
        <div className="rounded-[22px] border border-border/85 bg-card p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-200/70 bg-emerald-50 text-emerald-600 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-400">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
              {tUi('Từ vựng xuất hiện trong câu')}
            </h3>
          </div>

          <div className="space-y-2">
            {targetVocabularies.map((vocab, idx) => (
              <div
                key={vocab.vocabulary_id || `${vocab.word}-${idx}`}
                className="rounded-xl border border-border/70 bg-surface-subtle/40 px-3 py-2.5 text-xs"
              >
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <span className="font-extrabold text-text-primary">
                    {vocab.word}
                  </span>
                  {vocab.pos && (
                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {vocab.pos}
                    </span>
                  )}
                  {vocab.ipa && (
                    <span className="font-mono text-[11px] text-text-tertiary">
                      {vocab.ipa}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-text-secondary">{vocab.meaning_vi}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  )
}
