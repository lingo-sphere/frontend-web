'use client'
import { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { practiceService } from '../services/practice.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { Button } from '@/components/button'
import { toast } from '@/store/toast.store'
import { gradingJobsRefreshInterval } from '../lib/grading-jobs-polling'
import { refreshGamificationAfterActivity } from '@/features/progress/utils/gamification-refresh'

export function PracticeGradingJobs({
  skill
}: {
  skill: 'SPEAKING' | 'WRITING'
}) {
  const userId = useAuthStore((state) => state.user?.user_id)
  const client = useQueryClient()
  const observed = useRef(new Map<string, string>())
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(false)
  const query = useQuery({
    queryKey: ['practice-grading-jobs', userId, skill],
    enabled: Boolean(userId),
    queryFn: () => practiceService.getGradingJobs(skill),
    refetchInterval: query => gradingJobsRefreshInterval(query.state.data),
    refetchIntervalInBackground: false,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always'
  })
  useEffect(() => {
    for (const row of query.data || []) {
      const previous = observed.current.get(row.id)
      if (previous && previous !== 'COMPLETED' && row.status === 'COMPLETED') {
        toast.info(
          `Bài ${
            skill === 'SPEAKING' ? 'nói' : 'viết'
          } đã có kết quả. Bạn có thể xem trong lịch sử.`
        )
        void client.invalidateQueries({ queryKey: ['writing', 'history'] })
        void client.invalidateQueries({
          queryKey: ['speaking', 'attempts', 'my']
        })
        for (const queryKey of [['practice'], ['speaking', 'profile', 'my'], ['writing-srs'], ['practice-dashboard'], ['practice-calendar'], ['practice-analytics']]) void client.invalidateQueries({ queryKey })
        refreshGamificationAfterActivity(client)
      }
      observed.current.set(row.id, row.status)
    }
  }, [query.data, client, skill])
  const rows = (query.data || []).filter((row) => row.status !== 'COMPLETED')
  const act = async (id: string, action: 'retry' | 'support') => {
    setBusy(id)
    setError('')
    try {
      await practiceService.gradingJobAction(skill, id, action)
      await query.refetch()
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Chưa thể xử lý yêu cầu. Hãy thử lại.'
      )
    } finally {
      setBusy('')
    }
  }
  if (!userId || (!rows.length && !query.error)) return null
  const pendingCount = rows.filter((r) => r.status !== 'FAILED').length
  const failedCount = rows.filter((r) => r.status === 'FAILED').length
  const visibleRows = expanded ? rows : rows.slice(0, 2)
  const hiddenCount = rows.length - visibleRows.length
  const summaryParts = [
    pendingCount ? `Đang chấm ${pendingCount} bài` : '',
    failedCount ? `${failedCount} bài chưa chấm được` : '',
  ].filter(Boolean)

  return (
    <section
      aria-label="Bài nộp đang xử lý"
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
            {summaryParts.join(' · ') || 'Bài nộp đang xử lý'}
          </span>
          <span className="hidden text-xs text-text-secondary sm:inline">
            — Bài đã lưu, bạn có thể luyện bài khác trong lúc chờ
          </span>
        </div>
        {rows.length > 2 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="text-xs font-medium text-primary hover:underline"
          >
            {expanded ? 'Thu gọn' : `Xem tất cả (${rows.length})`}
          </button>
        )}
      </div>

      {(error || query.error) && (
        <p role="alert" className="mt-1.5 text-xs text-red-600">
          {error || 'Chưa tải được trạng thái bài nộp.'}{' '}
          <button onClick={() => void query.refetch()} className="underline">
            Tải lại
          </button>
        </p>
      )}

      <div className="mt-2 divide-y divide-border/70">
        {visibleRows.map((row) => {
          const isFailed = row.status === 'FAILED'
          const supportActive = ['REQUESTED', 'CLAIMED'].includes(
            row.support_status || ''
          )
          const statusLabel =
            row.support_status === 'CLAIMED'
              ? 'Giáo viên đang hỗ trợ'
              : row.support_status === 'REQUESTED'
              ? 'Đã gửi giáo viên hỗ trợ'
              : isFailed
              ? 'Chưa chấm được'
              : row.next_retry_at ? 'Đang chờ thử chấm lại' : 'AI đang chấm...'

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
                    {new Date(row.submitted_at).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                {!!row.pending_turns?.length && <p className="text-xs text-text-secondary">Đã kiểm tra {row.completed_turns?.length || 0} lượt; cần xử lý lượt {row.pending_turns.join(', ')}. Chưa có điểm tổng chính thức.</p>}
                {(isFailed || row.next_retry_at) && (
                  <p className="whitespace-normal break-words text-xs text-text-secondary">
                    {row.next_retry_at ? 'Dịch vụ chấm tạm thời bận. Hệ thống sẽ thử lại; bạn không cần nộp lại bản thu.' : row.error || 'Nội dung vẫn được giữ để thử chấm lại.'}
                  </p>
                )}
              </div>

              {isFailed && !supportActive && (
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2.5 text-xs"
                    disabled={Boolean(busy)}
                    onClick={() => void act(row.id, 'retry')}
                  >
                    Thử chấm lại
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2.5 text-xs"
                    disabled={Boolean(busy)}
                    onClick={() => void act(row.id, 'support')}
                  >
                    Nhờ giáo viên
                  </Button>
                </div>
              )}
            </article>
          )
        })}
      </div>

      {!expanded && hiddenCount > 0 && (
        <p className="mt-1.5 text-xs text-text-secondary">
          Còn {hiddenCount} bài nữa trong hàng đợi.
        </p>
      )}
    </section>
  )
}
