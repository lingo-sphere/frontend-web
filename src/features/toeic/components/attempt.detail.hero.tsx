// Khối đầu trang chi tiết kết quả bài thi với nhãn trạng thái và các thao tác nhanh.
'use client'

import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  FileCheck2,
  Hash,
  RotateCcw,
} from 'lucide-react'
import { tUi } from '@/i18n/ui.text'

interface AttemptDetailHeroProps {
  title: string
  attemptId: string
  isCourseTest: boolean
  isProfilePlacement: boolean
  isPassed: boolean
  isPending?: boolean
  hasMistakes: boolean
  onBack: () => void
  onReviewMistakes: () => void
  onRetry: () => void
}

export function AttemptDetailHero({
  title,
  attemptId,
  isCourseTest,
  isProfilePlacement,
  isPassed,
  isPending = false,
  hasMistakes,
  onBack,
  onReviewMistakes,
  onRetry,
}: AttemptDetailHeroProps) {
  return (
    <section className="relative overflow-hidden rounded-[28px] border border-border/85 bg-card shadow-sm">
      <div className="h-1 w-full bg-gradient-to-r from-[#232DC4] via-[#4f46e5] to-[#0ea5e9]" />

      <div className="relative flex flex-col justify-between gap-5 bg-gradient-to-r from-indigo-50/75 via-card to-sky-50/55 px-5 py-5 sm:px-7 sm:py-6 xl:flex-row xl:items-center dark:from-indigo-950/35 dark:via-card dark:to-sky-950/25">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-indigo-400/15 blur-3xl" />

        <div className="relative flex items-start gap-3.5 sm:gap-4">
          <button
            type="button"
            onClick={onBack}
            title={tUi('Quay lại lịch sử bài làm')}
            className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-border/90 bg-card text-text-secondary shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300 cursor-pointer"
          >
            <ArrowLeft size={18} />
          </button>

          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300">
                <FileCheck2 size={12} />
                <span>{isCourseTest ? tUi('Bài kiểm tra khóa học') : tUi('Luyện thi TOEIC')}</span>
              </span>

              {isPending ? (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-700">{tUi('Đang chờ chấm')}</span>
              ) : isPassed ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/90 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <CheckCircle2 size={12} />
                  <span>{tUi('Đạt chuẩn')}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/90 bg-amber-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
                  <AlertCircle size={12} />
                  <span>{tUi('Cần cải thiện')}</span>
                </span>
              )}

              <span
                title={attemptId}
                className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-surface-subtle/80 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-text-tertiary"
              >
                <Hash size={10} />
                <span className="max-w-[180px] truncate">{attemptId}</span>
              </span>
            </div>

            <h1 className="text-xl font-black tracking-tight text-text-primary sm:text-2xl">
              {title}
            </h1>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center gap-2.5 sm:pl-15 xl:pl-0">
          {!isProfilePlacement && hasMistakes && (
            <button
              type="button"
              onClick={onReviewMistakes}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-indigo-200/90 bg-indigo-50/80 px-4 text-xs font-extrabold text-indigo-700 shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-100/80 dark:border-indigo-800/60 dark:bg-indigo-950/50 dark:text-indigo-300 cursor-pointer"
            >
              <BookOpen size={14} />
              <span>{tUi('Ôn câu sai (SRS)')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4f46e5] px-4 text-xs font-extrabold text-white shadow-md shadow-indigo-600/20 transition hover:brightness-105 cursor-pointer"
          >
            <RotateCcw size={14} />
            <span>{isCourseTest ? tUi('Làm lại bài') : tUi('Làm lại đề thi')}</span>
          </button>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-10 items-center rounded-xl border border-border/90 bg-card px-4 text-xs font-bold text-text-secondary shadow-2xs transition hover:border-border hover:bg-surface-subtle hover:text-text-primary cursor-pointer"
          >
            {tUi('Quay lại')}
          </button>
        </div>
      </div>
    </section>
  )
}
