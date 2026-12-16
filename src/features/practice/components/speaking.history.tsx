import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Trophy } from 'lucide-react'
import { Button } from '@/components/button'
import { AppSelect } from '@/components/select'
import type { SpeakingAttempt, SpeakingExercise } from '@/features/practice/types/speaking'
import {
  PracticeHistorySection,
  PracticeHistoryItemCard,
  resolveHistoryScoreTone,
} from '@/features/practice/components/practice.history.shared'

interface SpeakingHistoryProps {
  embedded?: boolean
  attempts: SpeakingAttempt[]
  exercises: SpeakingExercise[]
  onBack: () => void
  onViewAttempt: (attempt: SpeakingAttempt) => void
  sortBy?: SpeakingSort
  onSortChange?: (sort: SpeakingSort) => void
  serverPagination?: {
    currentPage: number
    totalPages: number
    totalItems: number
    onPageChange: (page: number) => void
  }
}

export type SpeakingSort = 'recent' | 'highest' | 'lowest'

export function SpeakingHistory({
  embedded = false,
  attempts,
  exercises,
  onBack,
  onViewAttempt,
  sortBy: controlledSort,
  onSortChange,
  serverPagination,
}: SpeakingHistoryProps) {
  const { i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const [currentPage, setCurrentPage] = useState(1)
  const [localSort, setLocalSort] = useState<SpeakingSort>('recent')
  const sortBy = controlledSort ?? localSort
  const pageSize = 10
  const sorted = useMemo(() => {
    if (serverPagination) return attempts
    const list = [...attempts]
    if (sortBy === 'highest') return list.sort((a, b) => (b.overall_score || 0) - (a.overall_score || 0))
    if (sortBy === 'lowest') return list.sort((a, b) => (a.overall_score || 0) - (b.overall_score || 0))
    return list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }, [attempts, sortBy, serverPagination])
  const totalPages = serverPagination
    ? Math.max(1, serverPagination.totalPages)
    : Math.max(1, Math.ceil(sorted.length / pageSize))
  const page = serverPagination ? serverPagination.currentPage : Math.min(currentPage, totalPages)
  const visible = serverPagination ? sorted : sorted.slice((page - 1) * pageSize, page * pageSize)
  const totalCount = serverPagination ? serverPagination.totalItems : sorted.length

  return (
    <div className={embedded ? '' : 'w-full px-4 py-5 sm:px-6 sm:py-7 lg:px-8'}>
      {!embedded && (
        <Button variant="ghost" className="mb-4" onClick={onBack}>
          <ArrowLeft size={18} />
          {vi ? 'Quay lại' : 'Back'}
        </Button>
      )}
      <PracticeHistorySection
        skill="speaking"
        title={vi ? 'Lịch sử Speaking' : 'Speaking history'}
        totalCount={totalCount}
        countLabel={vi ? 'lần luyện' : 'attempts'}
        isVietnamese={vi}
        isEmpty={visible.length === 0}
        emptyMessage={vi ? 'Chưa có bài nói nào được nộp.' : 'No speaking submissions yet.'}
        emptyActionLabel={vi ? 'Chọn bài luyện nói' : 'Choose a speaking exercise'}
        onEmptyAction={onBack}
        filters={
          <AppSelect
            ariaLabel={vi ? 'Sắp xếp lịch sử nói' : 'Sort speaking history'}
            value={sortBy}
            onChange={(val) => {
              const nextSort = val as SpeakingSort
              if (onSortChange) onSortChange(nextSort)
              else {
                setLocalSort(nextSort)
                setCurrentPage(1)
              }
            }}
            size="sm"
            options={[
              { value: 'recent', label: vi ? 'Gần nhất' : 'Recent' },
              { value: 'highest', label: vi ? 'Điểm cao' : 'Highest score' },
              { value: 'lowest', label: vi ? 'Điểm thấp' : 'Lowest score' },
            ]}
          />
        }
        pagination={{
          currentPage: page,
          totalPages,
          totalItems: totalCount,
          itemsPerPage: pageSize,
          onPageChange: serverPagination ? serverPagination.onPageChange : setCurrentPage,
        }}
      >
        {visible.map(attempt => {
          const exercise = attempt.exercise || exercises.find(item => item.id === String(attempt.exercise_id))
          const title = vi ? exercise?.title_vi || exercise?.title : exercise?.title
          const subtitle = vi && exercise?.title_vi && exercise?.title && exercise.title_vi !== exercise.title ? exercise.title : undefined
          const score = attempt.overall_score
          const graded = typeof score === 'number' && Number.isFinite(score)
          const isModernScale = ['speaking-v2', 'azure-speaking-v1', 'speaking-v3', 'speaking-v4'].includes(attempt.grading_version || '')
          const duration = attempt.recording_duration_seconds ?? attempt.speaking_time_seconds

          return (
            <PracticeHistoryItemCard
              key={attempt.id}
              skill="speaking"
              teacherReview={attempt.teacher_review}
              title={title || (vi ? 'Bài luyện nói đã lưu' : 'Saved speaking task')}
              subtitle={subtitle}
              badges={[
                ...(exercise?.cefr_level ? [{ label: exercise.cefr_level }] : []),
                { label: `${vi ? 'Lần' : 'Attempt'} ${attempt.attempt_number ?? 1}` },
              ]}
              dateTime={attempt.created_at}
              durationSeconds={typeof duration === 'number' ? Math.round(duration) : undefined}
              metaItems={
                attempt.is_best_attempt
                  ? [{ icon: <Trophy className="h-3.5 w-3.5" />, text: vi ? 'Kết quả tốt nhất' : 'Best attempt', highlight: true }]
                  : []
              }
              scoreText={
                graded
                  ? `${Math.round(score)}${isModernScale ? '/100' : (vi ? ' · cũ' : ' · legacy')}`
                  : (vi ? 'Chưa có điểm' : 'Not graded')
              }
              scoreToneClass={resolveHistoryScoreTone(score, graded && isModernScale)}
              actionLabel={vi ? 'Xem kết quả' : 'View result'}
              onAction={() => onViewAttempt(attempt)}
              onCardClick={() => onViewAttempt(attempt)}
              isVietnamese={vi}
            />
          )
        })}
      </PracticeHistorySection>
    </div>
  )
}
