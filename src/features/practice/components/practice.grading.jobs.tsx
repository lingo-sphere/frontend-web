'use client'
import { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { practiceService } from '../services/practice.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { Button } from '@/components/button'
import { toast } from '@/store/toast.store'
import { gradingJobsRefreshInterval } from '../lib/grading-jobs-polling'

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
  return (
    <section
      aria-label="Bài nộp đang xử lý"
      className="space-y-3 rounded-2xl border border-border bg-surface p-4"
    >
      <h2 className="font-semibold text-text-primary">Bài nộp đang xử lý</h2>
      <p className="text-sm text-text-secondary">
        Bài đã lưu. Bạn có thể luyện bài khác hoặc rời trang; hệ thống sẽ thông
        báo khi có kết quả.
      </p>
      {(error || query.error) && (
        <p role="alert" className="text-sm text-red-600">
          {error || 'Chưa tải được trạng thái bài nộp.'}{' '}
          <button onClick={() => void query.refetch()} className="underline">
            Tải lại
          </button>
        </p>
      )}
      {rows.map((row) => (
        <article key={row.id} className="space-y-2 border-t border-border pt-3">
          <p className="font-medium text-text-primary">{row.title}</p>
          <p className="text-sm text-text-secondary">
            {new Date(row.submitted_at).toLocaleString('vi-VN')} ·{' '}
            {row.support_status === 'CLAIMED'
              ? 'Giáo viên đang hỗ trợ'
              : row.support_status === 'REQUESTED'
              ? 'Đã yêu cầu giáo viên hỗ trợ'
              : row.status === 'FAILED'
              ? 'Chưa chấm được — chưa ghi điểm'
              : 'AI đang chấm — chưa có điểm'}
          </p>
          {row.status === 'FAILED' &&
            !['REQUESTED', 'CLAIMED'].includes(row.support_status || '') && (
              <>
                <p className="text-sm text-text-secondary">
                  {row.error || 'Nội dung vẫn được lưu để thử chấm lại.'}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={Boolean(busy)}
                    onClick={() => void act(row.id, 'retry')}
                  >
                    Thử chấm lại bài đã lưu
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={Boolean(busy)}
                    onClick={() => void act(row.id, 'support')}
                  >
                    Yêu cầu giáo viên hỗ trợ
                  </Button>
                </div>
              </>
            )}
        </article>
      ))}
    </section>
  )
}
