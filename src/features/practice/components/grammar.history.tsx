'use client'

import { useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { CheckCircle2 } from 'lucide-react'
import { AppSelect } from '@/components/select'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { grammarPracticeService } from '@/features/practice/services/grammar-practice.service'
import {
  PracticeHistorySection,
  PracticeHistoryItemCard,
  resolveHistoryScoreTone,
} from '@/features/practice/components/practice.history.shared'

const PAGE_SIZE = 10
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
const STATUSES = ['COMPLETED', 'IN_PROGRESS', 'ABANDONED'] as const

export function GrammarHistory({ navigate, onOpenSession }: {
  navigate: (patch: Record<string, string | null>) => void
  onOpenSession: (id: string) => void
}) {
  const { i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const userId = useAuthStore(state => state.user?.user_id)
  const params = useSearchParams()
  const requestedPage = Number(params.get('history_page') || 1)
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1
  const requestedStatus = params.get('history_status')
  const status = STATUSES.find(value => value === requestedStatus) || 'COMPLETED'
  const requestedLevel = params.get('history_level') || ''
  const level = LEVELS.includes(requestedLevel) ? requestedLevel : undefined
  const query = useQuery({
    queryKey: ['grammar-sessions', userId, 'history', page, status, level],
    queryFn: () => grammarPracticeService.getSessions(page, { limit: PAGE_SIZE, status, level }),
    enabled: Boolean(userId),
    staleTime: 0,
  })
  const totalPages = Math.max(1, Math.ceil((query.data?.total || 0) / PAGE_SIZE))
  useEffect(() => {
    if (query.data && !query.isFetching && page > totalPages) {
      navigate({ history_page: totalPages > 1 ? String(totalPages) : null })
    }
  }, [query.data, query.isFetching, page, totalPages, navigate])
  const statusLabel = {
    COMPLETED: vi ? 'Đã hoàn thành' : 'Completed',
    IN_PROGRESS: vi ? 'Đang làm' : 'In progress',
    ABANDONED: vi ? 'Đã dừng' : 'Abandoned',
  }

  if (!userId) return <p>{vi ? 'Đăng nhập để xem lịch sử làm bài của bạn.' : 'Sign in to see your practice history.'}</p>
  return (
    <PracticeHistorySection
      title={vi ? 'Lịch sử Ngữ pháp' : 'Grammar history'}
      totalCount={query.data?.total}
      countLabel={vi ? 'bài làm' : 'sessions'}
      isVietnamese={vi}
      isLoading={query.isPending}
      errorMessage={query.error?.message}
      onRetry={() => void query.refetch()}
      isEmpty={!query.data?.items.length}
      emptyMessage={vi ? 'Chưa có bài ngữ pháp phù hợp bộ lọc.' : 'No grammar sessions match these filters.'}
      emptyActionLabel={vi ? 'Chọn bài ngữ pháp' : 'Choose a grammar exercise'}
      onEmptyAction={() => navigate({ view: 'practice', history_page: null, history_level: null, history_status: null })}
      className="mt-6"
      filters={
        <>
          <AppSelect
            ariaLabel={vi ? 'Lọc cấp độ ngữ pháp' : 'Filter grammar level'}
            value={level || 'all'}
            onChange={value => navigate({ history_level: value === 'all' ? null : value, history_page: null })}
            options={[{ value: 'all', label: vi ? 'Tất cả cấp độ' : 'All levels' }, ...LEVELS.map(value => ({ value, label: value }))]}
          />
          <AppSelect
            ariaLabel={vi ? 'Lọc trạng thái bài làm' : 'Filter session status'}
            value={status}
            onChange={value => navigate({ history_status: value === 'COMPLETED' ? null : value, history_page: null })}
            options={STATUSES.map(value => ({ value, label: statusLabel[value] }))}
          />
        </>
      }
      pagination={
        query.data
          ? {
              currentPage: page,
              totalPages,
              totalItems: query.data.total,
              itemsPerPage: PAGE_SIZE,
              onPageChange: next => navigate({ history_page: next > 1 ? String(next) : null }),
            }
          : undefined
      }
    >
      {query.data?.items.map(row => {
        const completed = row.status === 'COMPLETED'
        const date = completed ? row.completed_at : row.started_at
        const seconds = row.total_time_seconds || 0

        return (
          <PracticeHistoryItemCard
            key={row.session_id}
            title={vi ? row.topic_name_vi : row.topic_name_en || row.topic_name_vi}
            badges={[
              ...(row.cefr_level ? [{ label: row.cefr_level }] : []),
              { label: statusLabel[row.status as typeof status] || row.status },
            ]}
            dateTime={date}
            durationSeconds={seconds}
            metaItems={[
              {
                icon: <CheckCircle2 className="h-3.5 w-3.5" />,
                text: completed
                  ? `${row.correct_count ?? 0}/${row.total_questions} ${vi ? 'câu đúng' : 'correct'}`
                  : `${row.answered_questions}/${row.total_questions} ${vi ? 'câu đã trả lời' : 'answered'}`,
              },
            ]}
            scoreText={completed ? `${row.score_percent}%` : statusLabel[row.status as typeof status] || row.status}
            scoreToneClass={completed ? resolveHistoryScoreTone(row.score_percent) : undefined}
            actionLabel={completed ? (vi ? 'Xem kết quả' : 'View result') : (vi ? 'Tiếp tục' : 'Continue')}
            actionDisabled={row.status === 'ABANDONED'}
            onAction={() => onOpenSession(row.session_id)}
            isVietnamese={vi}
          />
        )
      })}
    </PracticeHistorySection>
  )
}
