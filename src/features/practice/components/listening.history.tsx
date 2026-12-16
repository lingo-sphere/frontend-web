// Trang lịch sử các phiên luyện nghe đã hoàn thành và xem chi tiết kết quả đã lưu.
'use client'

import { useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/button'
import { AppSelect } from '@/components/select'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { listeningLifecycleService } from '@/features/practice/services/listening-lifecycle.service'
import type { ListeningKind } from '@/features/practice/types/listening-lifecycle'
import { ListeningSavedResult } from '@/features/practice/components/listening.saved.result'
import {
  PracticeHistorySection,
  PracticeHistoryItemCard,
  resolveHistoryScoreTone,
} from '@/features/practice/components/practice.history.shared'

const KINDS: ListeningKind[] = ['part1', 'part2', 'part3', 'part4', 'dictation']
const PAGE_SIZE = 10

export function ListeningHistory({ navigate }: {
  navigate: (patch: Record<string, string | null>) => void
}) {
  const { i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const userId = useAuthStore(state => state.user?.user_id)
  const params = useSearchParams()
  const pageValue = Number(params.get('history_page') || 1)
  const page = Number.isSafeInteger(pageValue) && pageValue > 0 ? pageValue : 1
  const requestedKinds = (params.get('history_kind') || '')
    .split(',')
    .map((item) => item.trim())
    .filter((item): item is ListeningKind => KINDS.includes(item as ListeningKind))
  const kindQuery = requestedKinds.length > 0 ? requestedKinds.join(',') : undefined
  const resultId = params.get('result_id')
  const resultKind = params.get('result_kind') as ListeningKind | null
  const validResultKind = resultKind && KINDS.includes(resultKind) ? resultKind : null
  const back = () => navigate({ result_id: null, result_kind: null })
  const history = useQuery({
    queryKey: ['listening-history', userId, page, kindQuery],
    queryFn: () => listeningLifecycleService.history(page, PAGE_SIZE, kindQuery),
    enabled: Boolean(userId) && !resultId,
    staleTime: 0,
  })
  const review = useQuery({
    queryKey: ['listening-history-result', userId, resultKind, resultId],
    queryFn: async () => {
      const progress = await listeningLifecycleService.progress(validResultKind!, resultId!)
      if (progress.status !== 'COMPLETED' || !progress.result) {
        throw new Error(vi ? 'Phiên này chưa có kết quả hoàn tất để xem lại.' : 'This session has no completed result to review.')
      }
      return progress.result
    },
    enabled: Boolean(userId && resultId && validResultKind),
    retry: false,
  })
  useEffect(() => {
    if (!history.data || history.isFetching || resultId) return
    const lastPage = Math.max(1, history.data.total_pages)
    if (page > lastPage) navigate({ history_page: lastPage > 1 ? String(lastPage) : null })
  }, [history.data, history.isFetching, page, resultId, navigate])

  if (!userId) return <p>{vi ? 'Đăng nhập để xem lịch sử làm bài của bạn.' : 'Sign in to see your practice history.'}</p>
  if (resultId) return (
    <section className="flex flex-1 min-h-0 flex-col" aria-label={vi ? 'Kết quả bài nghe' : 'Listening result'}>
      {!validResultKind ? <p role="alert">{vi ? 'Đường dẫn kết quả không hợp lệ.' : 'Invalid result link.'}</p>
        : review.isPending ? <p role="status">{vi ? 'Đang tải kết quả…' : 'Loading result…'}</p>
        : review.error ? <div role="alert" className="space-y-3"><p>{review.error.message}</p><Button variant="outline" onClick={() => void review.refetch()}>{vi ? 'Thử lại' : 'Retry'}</Button></div>
        : review.data && <ListeningSavedResult result={review.data} vi={vi} onBack={back} backLabel={vi ? 'Về lịch sử làm bài' : 'Back to history'} kind={validResultKind || undefined} />}
    </section>
  )

  return (
    <PracticeHistorySection
      skill="listening"
      title={vi ? 'Lịch sử Listening' : 'Listening history'}
      totalCount={history.data?.total}
      countLabel={vi ? 'bài đã hoàn thành' : 'completed sessions'}
      isVietnamese={vi}
      isLoading={history.isPending}
      errorMessage={history.error?.message}
      onRetry={() => void history.refetch()}
      isEmpty={!history.data?.items.length}
      emptyMessage={vi ? 'Chưa có bài nghe đã hoàn thành phù hợp.' : 'No completed listening sessions match this filter.'}
      emptyActionLabel={vi ? 'Chọn bài luyện nghe' : 'Choose a listening exercise'}
      onEmptyAction={() => navigate({ view: null, result_id: null, result_kind: null, history_page: null })}
      filters={
        <AppSelect
          multiple
          allowClear
          size="sm"
          ariaLabel={vi ? 'Lọc dạng bài nghe' : 'Filter listening type'}
          placeholder={vi ? 'Dạng bài nghe' : 'Practice types'}
          values={requestedKinds}
          onValuesChange={nextKinds =>
            navigate({
              history_kind: nextKinds.length > 0 ? nextKinds.join(',') : null,
              history_page: null,
            })
          }
          options={KINDS.map(value => ({
            value,
            label: value === 'dictation' ? (vi ? 'Nghe chép chính tả' : 'Dictation') : value.replace('part', 'TOEIC Part '),
          }))}
        />
      }
      pagination={
        history.data
          ? {
              currentPage: page,
              totalPages: history.data.total_pages,
              totalItems: history.data.total,
              itemsPerPage: PAGE_SIZE,
              onPageChange: next => navigate({ history_page: next > 1 ? String(next) : null }),
            }
          : undefined
      }
    >
      {history.data?.items.map(row => (
        <PracticeHistoryItemCard
          key={`${row.kind}:${row.session_id}`}
          skill="listening"
          title={row.title === 'Dictation' && vi ? 'Nghe chép chính tả' : row.title}
          badges={[
            {
              label: row.kind === 'dictation' ? (vi ? 'Chép chính tả' : 'Dictation') : row.kind.toUpperCase(),
            },
          ]}
          dateTime={row.completed_at}
          durationSeconds={row.total_time_seconds}
          metaItems={[
            {
              icon: <CheckCircle2 className="h-3.5 w-3.5" />,
              text: `${row.correct_count}/${row.total} ${vi ? 'câu/ô đúng' : 'correct'}`,
            },
          ]}
          scoreText={`${row.score_percent}%`}
          scoreToneClass={resolveHistoryScoreTone(row.score_percent)}
          actionLabel={vi ? 'Xem kết quả' : 'View result'}
          actionDisabled={!row.result_available}
          onAction={() => navigate({ result_id: row.session_id, result_kind: row.kind })}
          footerNote={!row.result_available ? (vi ? 'Bài cũ chưa lưu chi tiết đáp án để xem lại.' : 'Answer details were not saved for this older session.') : undefined}
          isVietnamese={vi}
        />
      ))}
    </PracticeHistorySection>
  )
}
