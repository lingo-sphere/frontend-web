// Khối hiển thị trạng thái phúc khảo, kết quả chấm điểm của giáo viên và biểu mẫu gửi yêu cầu phúc khảo.
'use client'

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ShieldCheck,
  Clock,
  ChevronDown,
  AlertCircle,
  MessageSquareQuote,
  FileCheck2,
  Send,
} from 'lucide-react'
import type { usePracticeReview } from '@/features/practice/hooks/use.practice.review'
import { formatDimensionName } from '@/features/progress/components/progress.helpers'

export function PracticeReviewPanel({
  state,
  className,
}: {
  state: ReturnType<typeof usePracticeReview>
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const { i18n } = useTranslation()
  const vi = i18n.language.startsWith('vi')

  if (!state.enabled) return null

  const data = state.query.data
  const review = data?.review
  const cleanReviewerName =
    review?.reviewer_name && review.reviewer_name.trim() !== '-'
      ? review.reviewer_name.trim()
      : ''
  const reviewedAtFormatted = review?.reviewed_at
    ? new Date(review.reviewed_at).toLocaleString(vi ? 'vi-VN' : 'en-US', {
        timeZone: 'Asia/Ho_Chi_Minh',
        hour12: false,
      })
    : ''

  const originalAiScoreText =
    data?.grading_standard === 'TOEIC'
      ? typeof data.original_ai_raw_score === 'number'
        ? `${data.original_ai_raw_score}/${data.max_score}`
        : vi
          ? 'Chưa có điểm AI'
          : 'No AI score'
      : typeof data?.ai_score === 'number'
        ? `${data.ai_score}/100`
        : vi
          ? 'Chưa có điểm AI'
          : 'No AI score'

  return (
    <section
      aria-label={vi ? 'Phúc khảo điểm luyện tập' : 'Practice score review'}
      className={
        className ??
        'mb-5 space-y-3 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-gradient-to-br from-indigo-50/55 via-surface to-surface dark:from-indigo-950/25 dark:via-surface dark:to-surface p-5 text-sm shadow-xs'
      }
    >
      {state.query.isPending && (
        <p className="text-xs font-medium text-text-secondary">
          {vi ? 'Đang tải trạng thái phúc khảo…' : 'Loading review status…'}
        </p>
      )}

      {state.query.isError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
            <AlertCircle size={15} className="shrink-0" />
            <span>
              {vi
                ? 'Chưa tải được trạng thái phúc khảo.'
                : 'Unable to load review status.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void state.query.refetch()}
            className="rounded-lg border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-bold text-primary transition hover:bg-primary hover:text-white cursor-pointer"
          >
            {vi ? 'Thử lại' : 'Retry'}
          </button>
        </div>
      )}

      {['REQUESTED', 'CLAIMED'].includes(review?.status || '') && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-100/90 px-3 py-1 text-xs font-bold text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-200">
              <Clock size={13} />
              <span>
                {vi
                  ? review?.status === 'CLAIMED'
                    ? 'Giáo viên đang xử lý phúc khảo'
                    : 'Đã yêu cầu phúc khảo — Chờ giáo viên'
                  : 'Review requested — Awaiting teacher'}
              </span>
            </span>
          </div>
          {review?.reason && (
            <p className="whitespace-pre-wrap rounded-xl border border-border/70 bg-surface px-3.5 py-2.5 text-xs sm:text-sm text-text-primary">
              {review.reason}
            </p>
          )}
          <p className="text-xs text-text-secondary">
            {vi
              ? 'Bài được ưu tiên kiểm tra. Điểm hiện tại được giữ trong khi chờ.'
              : 'Your submission is prioritized. Your current score remains while waiting.'}
          </p>
        </div>
      )}

      {review?.status === 'RESOLVED' && (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                <ShieldCheck size={18} />
              </div>
              <div>
                <strong className="block text-sm font-extrabold text-text-primary">
                  {vi ? 'Giáo viên đã kiểm tra bài' : 'Teacher review completed'}
                </strong>
                {(cleanReviewerName || reviewedAtFormatted) && (
                  <p className="text-xs text-text-tertiary">
                    {[cleanReviewerName, reviewedAtFormatted].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-border/80 bg-surface px-3 py-1.5 font-semibold text-text-secondary">
                <span>{vi ? 'Điểm AI ban đầu:' : 'Original AI score:'}</span>
                <strong className="font-extrabold text-text-primary tabular-nums">
                  {originalAiScoreText}
                </strong>
              </span>
              {review.teacher_grading && (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 font-bold text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/50 dark:text-indigo-300">
                  <FileCheck2 size={13} />
                  <span>
                    {vi ? 'Điểm giáo viên:' : 'Teacher score:'}{' '}
                    <span className="tabular-nums">
                      {review.teacher_grading.raw_score}/{review.teacher_grading.max_score}
                    </span>
                  </span>
                </span>
              )}
            </div>
          </div>

          {review.feedback && (
            <div className="flex items-start gap-2.5 rounded-xl border border-border/75 bg-surface px-4 py-3 text-xs sm:text-sm leading-relaxed text-text-primary shadow-2xs">
              <MessageSquareQuote size={16} className="mt-0.5 shrink-0 text-indigo-500" />
              <p className="whitespace-pre-wrap">{review.feedback}</p>
            </div>
          )}

          {review.teacher_grading && (
            <details className="group rounded-xl border border-border/80 bg-surface/80 overflow-hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-bold text-text-primary transition hover:bg-surface-subtle/60 [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-2">
                  <FileCheck2 size={14} className="text-primary" />
                  <span>
                    {vi ? 'Phiếu chấm của giáo viên' : 'Teacher grading sheet'}:{' '}
                    <span className="text-primary tabular-nums">
                      {review.teacher_grading.raw_score}/{review.teacher_grading.max_score}
                    </span>
                  </span>
                </span>
                <ChevronDown
                  size={15}
                  className="text-text-tertiary transition-transform group-open:rotate-180"
                />
              </summary>
              <ul className="grid grid-cols-1 gap-2 border-t border-border/60 bg-surface-subtle/30 p-3 sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries(review.teacher_grading.criteria_scores).map(
                  ([key, score]) => {
                    const criterionLabel =
                      review.teacher_grading!.rubric_snapshot.criteria.find(
                        (c) => c.key === key
                      )?.label || formatDimensionName(key, vi)
                    return (
                      <li
                        key={key}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-surface px-3 py-2 text-xs"
                      >
                        <span className="font-semibold text-text-secondary">
                          {criterionLabel}
                        </span>
                        <span className="shrink-0 font-extrabold text-text-primary tabular-nums">
                          {score == null
                            ? vi
                              ? 'Không áp dụng'
                              : 'Not applicable'
                            : `${score}/100`}
                        </span>
                      </li>
                    )
                  }
                )}
              </ul>
            </details>
          )}
        </div>
      )}

      {data?.can_request && !open && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-text-secondary">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShieldCheck size={16} />
            </div>
            <span>
              {vi
                ? 'Bạn thấy điểm hoặc nhận xét AI chưa sát? Gửi yêu cầu để giáo viên kiểm tra lại.'
                : 'Think the AI score or feedback missed something? Ask a teacher to review.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-xl border border-primary bg-surface px-4 py-2 text-xs font-bold text-primary shadow-2xs transition-all duration-150 hover:bg-primary hover:text-white active:scale-[0.98] cursor-pointer"
          >
            {vi ? 'Yêu cầu phúc khảo điểm' : 'Request a score review'}
          </button>
        </div>
      )}

      {data?.can_request && open && (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            state.request.mutate(reason, { onSuccess: () => setOpen(false) })
          }}
          className="space-y-3"
        >
          <label
            className="block text-xs sm:text-sm font-bold text-text-primary"
            htmlFor={`review-reason-${data.id}`}
          >
            {vi
              ? 'Bạn muốn giáo viên kiểm tra lại điều gì?'
              : 'What would you like the teacher to review?'}
          </label>
          <textarea
            id={`review-reason-${data.id}`}
            maxLength={2000}
            required
            rows={3}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={
              vi
                ? 'Nêu tiêu chí hoặc nhận xét AI bạn thấy chưa phù hợp…'
                : 'Describe the score or AI feedback you would like reviewed…'
            }
            className="w-full rounded-xl border border-border bg-surface p-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          {state.request.isError && (
            <p role="alert" className="text-xs font-semibold text-rose-600">
              {state.request.error.message}
            </p>
          )}
          <div className="flex flex-wrap gap-2.5">
            <button
              type="submit"
              disabled={state.request.isPending || !reason.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-xs transition-all duration-150 hover:bg-primary-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <Send size={13} />
              <span>
                {state.request.isPending
                  ? vi
                    ? 'Đang gửi…'
                    : 'Submitting…'
                  : vi
                    ? 'Gửi yêu cầu phúc khảo'
                    : 'Submit review request'}
              </span>
            </button>
            <button
              type="button"
              disabled={state.request.isPending}
              onClick={() => setOpen(false)}
              className="rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-text-secondary transition-colors hover:bg-surface-subtle hover:text-text-primary active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              {vi ? 'Hủy' : 'Cancel'}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
