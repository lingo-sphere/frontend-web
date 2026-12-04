// Cột đồng hành phiên học từ vựng hiển thị tiến độ ghi nhớ, chuỗi đúng, từ đã làm và thao tác lưu sổ tay.
'use client'

import {
  Bookmark,
  BookOpen,
  Check,
  Flame,
  History,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react'

export interface VocabularyAnsweredCardSummary {
  questionId: string
  word: string
  meaningVi?: string
  isCorrect: boolean
}

export interface VocabularySessionSidebarProps {
  deckTitle?: string
  deckDescription?: string
  mode: string
  modeLabel: string
  displayCardNumber: number
  totalCount: number
  resolvedCount: number
  correctStreak: number
  isRelearning: boolean
  answeredCards: VocabularyAnsweredCardSummary[]
  reviewIndex: number | null
  canBookmarkCurrentWord: boolean
  isSaved: boolean
  isSaving: boolean
  isVietnamese: boolean
  onReviewCard: (index: number) => void
  onToggleSave: () => void
}

export function VocabularySessionSidebar({
  deckTitle,
  deckDescription,
  mode,
  modeLabel,
  displayCardNumber,
  totalCount,
  resolvedCount,
  correctStreak,
  isRelearning,
  answeredCards,
  reviewIndex,
  canBookmarkCurrentWord,
  isSaved,
  isSaving,
  isVietnamese,
  onReviewCard,
  onToggleSave,
}: VocabularySessionSidebarProps) {
  const safeTotal = Math.max(totalCount, 1)
  const masteryPercent = Math.min(
    100,
    Math.round((resolvedCount / safeTotal) * 100),
  )

  return (
    <aside
      aria-label={
        isVietnamese ? 'Tiến độ phiên học từ vựng' : 'Vocabulary session progress'
      }
      className="hidden flex-col gap-4 lg:col-span-4 lg:flex lg:sticky lg:top-20"
    >
      <div className="relative overflow-hidden rounded-[22px] border border-border/85 bg-card p-5 pl-6 shadow-xs space-y-4">
        <div className="absolute bottom-0 left-0 top-0 w-1 bg-gradient-to-b from-[#232DC4] to-[#4f46e5]" />

        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-200/70 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400">
              <BookOpen size={14} />
            </span>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
              {isVietnamese ? 'Tiến độ phiên học' : 'Session Progress'}
            </h2>
          </div>

          <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300">
            {modeLabel}
          </span>
        </div>

        {(deckTitle || deckDescription) && (
          <div className="space-y-1">
            {deckTitle && (
              <p className="text-sm font-extrabold text-text-primary">
                {deckTitle}
              </p>
            )}
            {deckDescription && (
              <p className="text-xs leading-relaxed text-text-secondary">
                {deckDescription}
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-border/75 bg-surface-subtle/50 p-2.5 text-center">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-text-tertiary">
              {isVietnamese ? 'Đã thuộc' : 'Mastered'}
            </p>
            <p className="mt-1 text-lg font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
              {resolvedCount}
              <span className="text-xs font-semibold text-text-tertiary">
                /{totalCount}
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-border/75 bg-surface-subtle/50 p-2.5 text-center">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-text-tertiary">
              {isVietnamese ? 'Chuỗi đúng' : 'Streak'}
            </p>
            <p className="mt-1 inline-flex items-center justify-center gap-1 text-lg font-black text-amber-600 dark:text-amber-400 tabular-nums">
              {correctStreak >= 2 && <Flame size={15} className="fill-amber-500 text-amber-500" />}
              <span>{correctStreak}</span>
            </p>
          </div>

          <div className="rounded-xl border border-border/75 bg-surface-subtle/50 p-2.5 text-center">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-text-tertiary">
              {isVietnamese ? 'Đang làm' : 'Current'}
            </p>
            <p className="mt-1 text-lg font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
              #{displayCardNumber}
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11.5px]">
            <span className="font-semibold text-text-secondary">
              {isRelearning
                ? isVietnamese
                  ? 'Chặng phục hồi từ chưa thuộc'
                  : 'Recovery round'
                : isVietnamese
                  ? 'Tỷ lệ hoàn thành mục tiêu'
                  : 'Goal completion'}
            </span>
            <span className="font-extrabold text-primary tabular-nums">
              {masteryPercent}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isRelearning
                  ? 'bg-amber-500'
                  : 'bg-gradient-to-r from-[#232DC4] to-[#4f46e5]'
              }`}
              style={{ width: `${masteryPercent}%` }}
            />
          </div>
        </div>

        {canBookmarkCurrentWord && mode !== 'FLASHCARD' && (
          <button
            type="button"
            disabled={isSaving}
            onClick={onToggleSave}
            className={`flex w-full items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
              isSaved
                ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                : 'border-border/85 bg-surface-subtle/55 text-text-secondary hover:border-indigo-300 hover:bg-card hover:text-indigo-700'
            }`}
          >
            <Bookmark
              size={14}
              className={isSaved ? 'fill-amber-500 text-amber-500' : ''}
            />
            <span>
              {isSaved
                ? isVietnamese
                  ? 'Đã lưu vào Sổ tay từ vựng'
                  : 'Saved to Notebook'
                : isVietnamese
                  ? 'Lưu từ này vào Sổ tay'
                  : 'Save word to Notebook'}
            </span>
          </button>
        )}
      </div>

      <div className="rounded-[22px] border border-border/85 bg-card p-5 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-sky-200/70 bg-sky-50 text-sky-600 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-400">
              <History size={14} />
            </span>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
              {isVietnamese ? 'Từ đã trả lời trong phiên' : 'Answered in session'}
            </h3>
          </div>
          <span className="rounded-full border border-border bg-surface-subtle px-2 py-0.5 text-[11px] font-bold text-text-secondary tabular-nums">
            {answeredCards.length}
          </span>
        </div>

        {answeredCards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/85 bg-surface-subtle/40 p-4 text-center space-y-1.5">
            <Sparkles size={18} className="mx-auto text-indigo-500" />
            <p className="text-xs font-bold text-text-primary">
              {isVietnamese ? 'Chưa có câu trả lời nào' : 'No answered cards yet'}
            </p>
            <p className="text-[11.5px] leading-relaxed text-text-tertiary">
              {isVietnamese
                ? 'Các từ bạn vừa làm sẽ hiện tại đây để bạn bấm xem lại nhanh bất cứ lúc nào.'
                : 'Answered words will appear here so you can click to review anytime.'}
            </p>
          </div>
        ) : (
          <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
            {[...answeredCards].reverse().map((item, reverseIdx) => {
              const originalIndex = answeredCards.length - 1 - reverseIdx
              const isSelected = reviewIndex === originalIndex
              return (
                <button
                  key={`${item.questionId}-${originalIndex}`}
                  type="button"
                  onClick={() => onReviewCard(originalIndex)}
                  className={`flex w-full items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                    isSelected
                      ? 'border-indigo-400 bg-indigo-50/75 ring-2 ring-indigo-500/15 dark:border-indigo-600 dark:bg-indigo-950/40'
                      : 'border-border/75 bg-surface-subtle/40 hover:border-indigo-300/80 hover:bg-card'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-text-primary">
                      {item.word}
                    </p>
                    {item.meaningVi && (
                      <p className="truncate text-[11px] text-text-tertiary">
                        {item.meaningVi}
                      </p>
                    )}
                  </div>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                      item.isCorrect
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    }`}
                  >
                    {item.isCorrect ? (
                      <Check size={13} strokeWidth={3} />
                    ) : (
                      <X size={13} strokeWidth={3} />
                    )}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {isRelearning && (
          <div className="flex items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-[11.5px] font-semibold text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/35 dark:text-amber-200">
            <RotateCcw size={13} className="shrink-0" />
            <span>
              {isVietnamese
                ? 'Hoàn thành chính xác các từ chưa thuộc để chốt phiên học.'
                : 'Answer missed words accurately to finish this session.'}
            </span>
          </div>
        )}
      </div>
    </aside>
  )
}
