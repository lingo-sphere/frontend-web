'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarClock, Crown, Sparkles } from 'lucide-react'
import { practiceService } from '../services/practice.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { Button } from '@/components/button'
import { UpgradeModal } from '@/features/upgrade/components/upgrade.modal'
import { toast } from '@/store/toast.store'
import { gradingJobsRefreshInterval } from '../lib/grading-jobs-polling'
import {
  formatDailyAiResetDate,
  isFreeAiQuotaError,
} from '../lib/ai-quota-message'
import { refreshGamificationAfterActivity } from '@/features/progress/utils/gamification-refresh'
import { useLanguage } from '@/hooks/use.language'

export function PracticeGradingJobs({
  skill
}: {
  skill: 'SPEAKING' | 'WRITING'
}) {
  const { isVietnamese: isVi } = useLanguage()
  const router = useRouter()
  const userId = useAuthStore((state) => state.user?.user_id)
  const client = useQueryClient()
  const observed = useRef(new Map<string, string>())
  const retryingIdsRef = useRef(new Set<string>())
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [upgradeOpen, setUpgradeOpen] = useState(false)
  const query = useQuery({
    queryKey: ['practice-grading-jobs', userId, skill],
    enabled: Boolean(userId),
    queryFn: () => practiceService.getGradingJobs(skill),
    refetchInterval: query => {
      const base = gradingJobsRefreshInterval(query.state.data)
      if (base && retryingIdsRef.current.size > 0) return 2500
      return base
    },
    refetchIntervalInBackground: false,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always'
  })
  useEffect(() => {
    let redirectResultId: string | null = null
    for (const row of query.data || []) {
      const previous = observed.current.get(row.id)
      const wasRetried = retryingIdsRef.current.has(row.id)
      if (previous && previous !== 'COMPLETED' && row.status === 'COMPLETED') {
        void client.invalidateQueries({ queryKey: ['writing', 'history'] })
        void client.invalidateQueries({ queryKey: ['speaking', 'history'] })
        void client.invalidateQueries({
          queryKey: ['speaking', 'attempts', 'my']
        })
        void client.invalidateQueries({ queryKey: ['speaking', 'cefr'] })
        for (const queryKey of [['ai', 'quota'], ['practice'], ['speaking', 'profile', 'my'], ['writing-srs'], ['practice-dashboard'], ['practice-calendar'], ['practice-analytics']]) void client.invalidateQueries({ queryKey })
        refreshGamificationAfterActivity(client)
        if (wasRetried) {
          retryingIdsRef.current.delete(row.id)
          toast.success(
            isVi
              ? `Chấm lại bài ${skill === 'SPEAKING' ? 'nói' : 'viết'} thành công!`
              : `${skill === 'SPEAKING' ? 'Speaking' : 'Writing'} re-grading succeeded!`
          )
          if (row.result_id && !redirectResultId) {
            redirectResultId = row.result_id
          }
        } else {
          toast.info(
            isVi
              ? `Bài ${
                  skill === 'SPEAKING' ? 'nói' : 'viết'
                } đã có kết quả. Bạn có thể xem trong lịch sử.`
              : `Your ${
                  skill === 'SPEAKING' ? 'speaking' : 'writing'
                } submission has been graded. You can view it in your history.`
          )
        }
      } else if (wasRetried && previous && previous !== 'FAILED' && row.status === 'FAILED') {
        void client.invalidateQueries({ queryKey: ['ai', 'quota'] })
        retryingIdsRef.current.delete(row.id)
        toast.error(
          row.error ||
            (isVi
              ? `AI chấm lại bài ${skill === 'SPEAKING' ? 'nói' : 'viết'} thất bại.`
              : `AI re-grading for your ${skill === 'SPEAKING' ? 'speaking' : 'writing'} submission failed.`)
        )
      }
      observed.current.set(row.id, row.status)
    }
    if (redirectResultId) {
      const segment = skill === 'SPEAKING' ? 'speaking' : 'writing'
      router.push(`/${segment}/result/${encodeURIComponent(redirectResultId)}`)
    }
  }, [query.data, client, skill, isVi, router])
  const rows = (query.data || []).filter((row) => row.status !== 'COMPLETED')
  const act = async (id: string, action: 'retry') => {
    setBusy(id)
    setError('')
    try {
      await practiceService.gradingJobAction(skill, id, action)
      void client.invalidateQueries({ queryKey: ['ai', 'quota'] })
      retryingIdsRef.current.add(id)
      observed.current.set(id, 'PENDING')
      await query.refetch()
    } catch (cause) {
      retryingIdsRef.current.delete(id)
      const msg =
        cause instanceof Error
          ? cause.message
          : isVi
            ? 'Chưa thể xử lý yêu cầu. Hãy thử lại.'
            : 'Could not process request. Please try again.'
      setError(msg)
      toast.error(msg)
    } finally {
      setBusy('')
    }
  }
  if (!userId || (!rows.length && !query.error)) return null
  const pendingCount = rows.filter((r) => r.status !== 'FAILED').length
  const failedCount = rows.filter((r) => r.status === 'FAILED').length
  const quotaExceededRow = rows.find(
    (r) =>
      r.status === 'FAILED' &&
      !['REQUESTED', 'CLAIMED'].includes(r.support_status || '') &&
      isFreeAiQuotaError(r.error_code, r.error),
  )
  const quotaResetText = quotaExceededRow
    ? formatDailyAiResetDate(quotaExceededRow.quota_resets_at, isVi)
    : null
  const visibleRows = expanded ? rows : rows.slice(0, 2)
  const hiddenCount = rows.length - visibleRows.length
  const summaryParts = [
    pendingCount
      ? isVi
        ? `Đang chấm ${pendingCount} bài`
        : `Grading ${pendingCount} ${pendingCount === 1 ? 'submission' : 'submissions'}`
      : '',
    failedCount
      ? isVi
        ? `${failedCount} bài chưa chấm được`
        : `${failedCount} failed to grade`
      : '',
  ].filter(Boolean)

  return (
    <section
      aria-label={isVi ? 'Bài nộp đang xử lý' : 'Submissions in progress'}
      className="rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              pendingCount
                ? 'animate-pulse bg-primary'
                : 'bg-amber-500'
            }`}
          />
          <span className="font-semibold text-text-primary">
            {summaryParts.join(' · ') || (isVi ? 'Bài nộp đang xử lý' : 'Submissions in progress')}
          </span>
          <span className="hidden text-xs text-text-secondary sm:inline">
            {isVi
              ? '— Bài đã lưu, bạn có thể luyện bài khác trong lúc chờ'
              : '— Saved; you can practice another exercise while waiting'}
          </span>
        </div>
        {rows.length > 2 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="text-xs font-medium text-primary hover:underline"
          >
            {expanded
              ? isVi
                ? 'Thu gọn'
                : 'Collapse'
              : isVi
                ? `Xem tất cả (${rows.length})`
                : `View all (${rows.length})`}
          </button>
        )}
      </div>

      {(error || query.error) && (
        <p role="alert" className="mt-1.5 text-xs text-red-600">
          {error || (isVi ? 'Chưa tải được trạng thái bài nộp.' : 'Could not load submission status.')}{' '}
          <button onClick={() => void query.refetch()} className="underline">
            {isVi ? 'Tải lại' : 'Reload'}
          </button>
        </p>
      )}

      {quotaExceededRow && quotaResetText && (
        <div className="mt-2.5 flex flex-col gap-2.5 rounded-xl border border-amber-200/90 bg-gradient-to-r from-amber-50/85 via-surface to-indigo-50/40 p-3 dark:border-amber-800/60 dark:from-amber-950/35 dark:via-surface dark:to-indigo-950/20 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Crown className="h-3.5 w-3.5" />
            </span>
            <div className="space-y-1 text-xs text-text-secondary">
              <p className="font-bold text-text-primary">
                {isVi
                  ? 'Đã hết lượt chấm AI gói Miễn phí hôm nay'
                  : 'Daily Free AI Grading Quota Reached'}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                  {isVi ? (
                    <>
                      1. Chờ đợt reset tiếp theo: <strong className="text-text-primary">{quotaResetText}</strong>
                    </>
                  ) : (
                    <>
                      1. Next reset: <strong className="text-text-primary">{quotaResetText}</strong>
                    </>
                  )}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  {isVi ? (
                    <>
                      2. <strong className="text-text-primary">Đăng ký gói VIP</strong> để chấm AI không giới hạn
                    </>
                  ) : (
                    <>
                      2. <strong className="text-text-primary">Upgrade to VIP</strong> for unlimited AI grading
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => setUpgradeOpen(true)}
            className="h-7 shrink-0 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 px-3 text-xs font-bold text-white hover:brightness-105 gap-1 cursor-pointer shadow-xs"
          >
            <Crown className="h-3.5 w-3.5" />
            <span>{isVi ? 'Đăng ký gói VIP' : 'Upgrade to VIP'}</span>
          </Button>
        </div>
      )}

      <div className="mt-2 divide-y divide-border/70">
        {visibleRows.map((row) => {
          const isFailed = row.status === 'FAILED'
          const supportActive = ['REQUESTED', 'CLAIMED'].includes(
            row.support_status || ''
          )
          const statusLabel =
            row.support_status === 'CLAIMED'
              ? isVi
                ? 'Giáo viên đang hỗ trợ'
                : 'Teacher reviewing'
              : row.support_status === 'REQUESTED'
              ? isVi
                ? 'Đã gửi giáo viên hỗ trợ'
                : 'Sent to teacher for review'
              : isFailed
              ? isVi
                ? 'Chưa chấm được'
                : 'Grading failed'
              : row.next_retry_at
              ? isVi
                ? 'Đang chờ thử chấm lại'
                : 'Waiting to retry grading'
              : isVi
                ? 'AI đang chấm...'
                : 'AI grading...'

          return (
            <article
              key={row.id}
              className="flex flex-col gap-1.5 py-2 first:pt-1 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <p className="truncate font-medium text-text-primary">
                    {row.title}
                  </p>
                  <span
                    className={`text-xs ${
                      isFailed && !supportActive
                        ? 'font-medium text-amber-600'
                        : 'text-text-secondary'
                    }`}
                  >
                    · {statusLabel}
                  </span>
                  <span className="text-xs text-text-secondary">
                    ·{' '}
                    {new Date(row.submitted_at).toLocaleTimeString(isVi ? 'vi-VN' : 'en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                {!!row.pending_turns?.length && (
                  <p className="text-xs text-text-secondary">
                    {isVi
                      ? `Đã kiểm tra ${row.completed_turns?.length || 0} lượt; cần xử lý lượt ${row.pending_turns.join(', ')}. Chưa có điểm tổng chính thức.`
                      : `Checked ${row.completed_turns?.length || 0} turns; pending turns ${row.pending_turns.join(', ')}. Final score is not ready yet.`}
                  </p>
                )}
                {(isFailed || row.next_retry_at) && (
                  <p className="whitespace-normal break-words text-xs text-text-secondary">
                    {row.next_retry_at
                      ? isVi
                        ? 'Dịch vụ chấm tạm thời bận. Hệ thống sẽ thử lại; bạn không cần nộp lại bản thu.'
                        : 'Grading service is temporarily busy. The system will retry automatically; no need to resubmit.'
                      : row.error ||
                        (isVi
                          ? 'Nội dung vẫn được giữ để thử chấm lại.'
                          : 'Your submission is saved for retrying.')}
                  </p>
                )}
              </div>

              {isFailed && row.support_status !== 'CLAIMED' && (
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 gap-1 px-2.5 text-xs font-semibold cursor-pointer"
                    disabled={Boolean(busy) || row.retryable === false}
                    onClick={() => void act(row.id, 'retry')}
                  >
                    <Sparkles className="h-3 w-3 text-primary" />
                    <span>
                      {busy === row.id
                        ? isVi
                          ? 'Đang gửi lại...'
                          : 'Retrying...'
                        : isVi
                          ? 'AI chấm lại'
                          : 'Retry AI grading'}
                    </span>
                  </Button>
                </div>
              )}
            </article>
          )
        })}
      </div>

      {!expanded && hiddenCount > 0 && (
        <p className="mt-1.5 text-xs text-text-secondary">
          {isVi
            ? `Còn ${hiddenCount} bài nữa trong hàng đợi.`
            : `${hiddenCount} more ${hiddenCount === 1 ? 'submission' : 'submissions'} in queue.`}
        </p>
      )}

      <UpgradeModal open={upgradeOpen} onOpenChange={setUpgradeOpen} />
    </section>
  )
}
