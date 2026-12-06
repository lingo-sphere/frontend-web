// Cột bên phải cố định cho màn hình kết quả Ngữ pháp gồm bản đồ điều hướng câu hỏi, phân tích theo dạng bài và hành động ôn tập.
'use client'

import {
  BookOpen,
  Check,
  CheckCircle2,
  Layers,
  ListChecks,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react'
import { Button } from '@/components/button'
import type { GrammarQuestionTypeStat } from '@/features/practice/lib/grammar.result.helpers'
import type { GrammarSessionResult } from '@/features/practice/types/grammar-practice'

export interface GrammarResultSidebarProps {
  result: GrammarSessionResult
  activeQuestionIndex: number | null
  typeStats: GrammarQuestionTypeStat[]
  onJumpToQuestion: (index: number, isCorrect: boolean) => void
  onRetry: () => void
  onOpenMistakes: () => void
}

function getStatBarColor(percent: number): string {
  if (percent >= 80) return 'bg-emerald-500'
  if (percent >= 50) return 'bg-amber-500'
  return 'bg-rose-500'
}

function getStatTextColor(percent: number): string {
  if (percent >= 80) return 'text-emerald-600 dark:text-emerald-400'
  if (percent >= 50) return 'text-amber-600 dark:text-amber-400'
  return 'text-rose-600 dark:text-rose-400'
}

export function GrammarResultSidebar({
  result,
  activeQuestionIndex,
  typeStats,
  onJumpToQuestion,
  onRetry,
  onOpenMistakes,
}: GrammarResultSidebarProps) {
  const wrongCount = result.incorrect_count + result.skipped_count

  return (
    <aside
      aria-label="Điều hướng câu hỏi và phân tích kết quả"
      className="space-y-4 lg:col-span-4 lg:sticky lg:top-20"
    >
      <div className="rounded-[22px] border border-border/85 bg-card p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-200/70 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400">
              <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
              Bản đồ câu hỏi
            </h2>
          </div>

          <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-bold text-text-secondary tabular-nums">
            {result.correct_count}/{result.total_questions} đúng
          </span>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {result.details.map((detail) => {
            const isSkipped = !(detail.user_answer || '').trim()
            const isActive = activeQuestionIndex === detail.question_index

            const tileStyle = detail.is_correct
              ? 'border-emerald-300/90 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/90 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300'
              : isSkipped
                ? 'border-border bg-surface-subtle text-text-tertiary hover:border-border-hover hover:text-text-primary'
                : 'border-rose-300/90 bg-rose-50 text-rose-700 hover:bg-rose-100/90 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300'

            return (
              <button
                key={detail.question_index}
                type="button"
                onClick={() =>
                  onJumpToQuestion(detail.question_index, detail.is_correct)
                }
                aria-label={`Đi tới câu ${detail.question_index + 1}`}
                className={`relative flex h-10 items-center justify-center rounded-xl border text-xs font-extrabold transition-all cursor-pointer tabular-nums ${tileStyle} ${
                  isActive
                    ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-card scale-[1.03]'
                    : ''
                }`}
              >
                <span>{detail.question_index + 1}</span>
                <span
                  aria-hidden="true"
                  className={`absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full text-white shadow-2xs ${
                    detail.is_correct
                      ? 'bg-emerald-500'
                      : isSkipped
                        ? 'bg-slate-400'
                        : 'bg-rose-500'
                  }`}
                >
                  {detail.is_correct ? (
                    <Check size={9} strokeWidth={3.5} />
                  ) : (
                    <X size={9} strokeWidth={3.5} />
                  )}
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-border/60 pt-3 text-[11px] font-medium text-text-tertiary">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 size={12} className="text-emerald-600" />
            <span>Đúng ({result.correct_count})</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <XCircle size={12} className="text-rose-600" />
            <span>Sai ({result.incorrect_count})</span>
          </span>
          {result.skipped_count > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
              <span>Bỏ qua ({result.skipped_count})</span>
            </span>
          )}
        </div>
      </div>

      {typeStats.length > 0 && (
        <div className="relative overflow-hidden rounded-[22px] border border-border/85 bg-card p-5 pl-6 shadow-xs space-y-3.5">
          <div className="absolute bottom-0 left-0 top-0 w-1 bg-gradient-to-b from-[#232DC4] to-[#4F46E5]" />

          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-sky-200/70 bg-sky-50 text-sky-600 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-400">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
              Phân tích theo dạng bài
            </h3>
          </div>

          <div className="space-y-3">
            {typeStats.map((stat) => (
              <div
                key={stat.type}
                className="space-y-1.5 rounded-xl border border-border/70 bg-surface-subtle/45 p-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-text-primary">
                    {stat.label}
                  </span>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="text-[11px] font-medium text-text-tertiary">
                      {stat.correct}/{stat.total}
                    </span>
                    <span
                      className={`font-extrabold ${getStatTextColor(stat.percent)}`}
                    >
                      {stat.percent}%
                    </span>
                  </div>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-border/70">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${getStatBarColor(stat.percent)}`}
                    style={{ width: `${stat.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-[22px] border border-indigo-200/75 bg-gradient-to-br from-indigo-50/60 via-card to-card p-5 shadow-xs dark:border-indigo-900/50 dark:from-indigo-950/35 space-y-3">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
          <Sparkles size={14} />
          <span>Bước ôn tập tiếp theo</span>
        </div>
        <p className="text-xs leading-relaxed text-text-secondary">
          {wrongCount > 0
            ? `Hệ thống đã tự động ghi nhận ${wrongCount} câu chưa chính xác vào Sổ tay lỗi sai để bạn ôn tập lặp lại ngắt quãng (SRS).`
            : 'Bạn đã hoàn thành chính xác tất cả câu hỏi trong phiên này. Có thể luyện lại để tăng tốc độ phản xạ.'}
        </p>
        <div className="flex flex-col gap-2 pt-1">
          {wrongCount > 0 && (
            <Button
              size="sm"
              onClick={onOpenMistakes}
              className="w-full justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-xs hover:brightness-105 cursor-pointer"
            >
              <BookOpen size={14} />
              <span>Ôn {wrongCount} câu sai ngay (SRS)</span>
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="w-full justify-center gap-1.5 rounded-xl cursor-pointer"
          >
            <RotateCcw size={14} />
            <span>Làm bộ đề mới cùng chủ đề</span>
          </Button>
        </div>
      </div>
    </aside>
  )
}
