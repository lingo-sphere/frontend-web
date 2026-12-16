// Component giao diện WritingHistory hiển thị lịch sử bài làm cho học viên.
import { writingScoreLabel } from '@/features/practice/lib/writing-score'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Trophy, Layers } from 'lucide-react'
import { Button } from '@/components/button'
import { AppSelect } from '@/components/select'
import type { WritingSubmission, WritingExercise, WritingLevel } from '@/features/practice/types/writing'
import {
  PracticeHistorySection,
  PracticeHistoryItemCard,
  resolveHistoryScoreTone,
} from '@/features/practice/components/practice.history.shared'

const PAGE_SIZE = 10

interface WritingHistoryProps {
  submissions: WritingSubmission[]
  exercises: WritingExercise[]
  onBack: () => void
  onViewSubmission: (submission: WritingSubmission) => void
  embedded?: boolean
  standardFilter?: 'all' | 'TOEIC' | 'PRACTICAL'
  onStandardFilterChange?: (val: 'all' | 'TOEIC' | 'PRACTICAL') => void
  levelFilter?: LevelFilter
  onLevelFilterChange?: (val: LevelFilter) => void
  sortBy?: SortOption
  onSortChange?: (val: SortOption) => void
  serverPagination?: {
    currentPage: number
    totalPages: number
    totalItems: number
    onPageChange: (page: number) => void
  }
}

type LevelFilter = 'all' | WritingLevel
type SortOption = 'recent' | 'highest_score' | 'lowest_score'

export function WritingHistory({
  submissions,
  exercises,
  onBack,
  onViewSubmission,
  embedded = false,
  standardFilter: controlledStandard,
  onStandardFilterChange,
  levelFilter: controlledLevel,
  onLevelFilterChange,
  sortBy: controlledSort,
  onSortChange,
  serverPagination,
}: WritingHistoryProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'

  const [localStandard, setLocalStandard] = useState<'all' | 'TOEIC' | 'PRACTICAL'>('all')
  const [localSort, setLocalSort] = useState<SortOption>('recent')
  const [localLevel, setLocalLevel] = useState<LevelFilter>('all')
  const [currentPage, setCurrentPage] = useState(1)

  const standardFilter = controlledStandard ?? localStandard
  const sortBy = controlledSort ?? localSort
  const levelFilter = controlledLevel ?? localLevel

  const getExercise = (exerciseId: string) => {
    return exercises.find((ex) => ex.id === exerciseId)
  }

  const filteredSubmissions = serverPagination
    ? submissions
    : submissions
        .filter(sub => standardFilter === 'all' || (sub.grading_standard || 'PRACTICAL') === standardFilter)
        .filter((sub) => {
          if (levelFilter === 'all') return true
          const exercise = sub.exercise || getExercise(sub.exercise_id)
          if (exercise && exercise.writing_level === levelFilter) return true
          return false
        })
        .sort((a, b) => {
          switch (sortBy) {
            case 'recent':
              return new Date(b.submitted_at || b.created_at).getTime() -
                     new Date(a.submitted_at || a.created_at).getTime()
            case 'highest_score':
              return (b.overall_score || 0) - (a.overall_score || 0)
            case 'lowest_score':
              return (a.overall_score || 0) - (b.overall_score || 0)
            default:
              return 0
          }
        })

  const totalPages = serverPagination
    ? Math.max(1, serverPagination.totalPages)
    : Math.max(1, Math.ceil(filteredSubmissions.length / PAGE_SIZE))
  const safePage = serverPagination ? serverPagination.currentPage : Math.min(currentPage, totalPages)
  const pagedSubmissions = serverPagination
    ? filteredSubmissions
    : filteredSubmissions.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const sortOptions = [
    { value: 'recent', label: isVietnamese ? 'Gần nhất' : 'Recent' },
    { value: 'highest_score', label: isVietnamese ? 'Điểm cao' : 'Highest' },
    { value: 'lowest_score', label: isVietnamese ? 'Điểm thấp' : 'Lowest' },
  ]

  const levelOptions = [
    { value: 'all', label: isVietnamese ? 'Tất cả cấp độ' : 'All levels' },
    { value: 'BASIC', label: isVietnamese ? 'Cơ bản' : 'Basic' },
    { value: 'INTERMEDIATE', label: isVietnamese ? 'Trung bình' : 'Intermediate' },
    { value: 'ADVANCED', label: isVietnamese ? 'Nâng cao' : 'Advanced' },
  ]

  return (
    <div className={embedded ? 'w-full' : 'mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 sm:py-7 lg:px-8'}>
      {!embedded && (
        <Button variant="ghost" className="mb-4" onClick={onBack}>
          <ArrowLeft size={18} />
          {isVietnamese ? 'Quay lại' : 'Back'}
        </Button>
      )}
      <PracticeHistorySection
        skill="writing"
        title={isVietnamese ? 'Lịch sử Writing' : 'Writing History'}
        totalCount={serverPagination ? serverPagination.totalItems : filteredSubmissions.length}
        countLabel={isVietnamese ? 'bài đã nộp' : 'submissions'}
        isVietnamese={isVietnamese}
        isEmpty={filteredSubmissions.length === 0}
        emptyMessage={isVietnamese ? 'Chưa có bài nộp nào phù hợp bộ lọc.' : 'No matching submissions yet.'}
        emptyActionLabel={isVietnamese ? 'Chọn bài luyện viết' : 'Choose a writing exercise'}
        onEmptyAction={onBack}
        filters={
          <>
            <AppSelect
              value={standardFilter}
              onChange={(val) => {
                const next = (val || 'all') as typeof standardFilter
                if (onStandardFilterChange) onStandardFilterChange(next)
                else {
                  setLocalStandard(next)
                  setCurrentPage(1)
                }
              }}
              placeholder={isVietnamese ? 'Chuẩn chấm' : 'Standards'}
              options={[
                { value: 'all', label: isVietnamese ? 'Tất cả chuẩn chấm' : 'All standards' },
                { value: 'PRACTICAL', label: isVietnamese ? 'Giao tiếp thực tế' : 'Practical' },
                { value: 'TOEIC', label: 'TOEIC' },
              ]}
              size="sm"
              ariaLabel={isVietnamese ? 'Lọc chuẩn chấm' : 'Filter grading standard'}
            />
            <AppSelect
              value={levelFilter}
              onChange={(val) => {
                const next = (val || 'all') as LevelFilter
                if (onLevelFilterChange) onLevelFilterChange(next)
                else {
                  setLocalLevel(next)
                  setCurrentPage(1)
                }
              }}
              placeholder={isVietnamese ? 'Cấp độ' : 'Levels'}
              options={levelOptions}
              size="sm"
              ariaLabel={isVietnamese ? 'Cấp độ' : 'Level'}
            />
            <AppSelect
              value={sortBy}
              onChange={(val) => {
                const next = val as SortOption
                if (onSortChange) onSortChange(next)
                else {
                  setLocalSort(next)
                  setCurrentPage(1)
                }
              }}
              options={sortOptions}
              size="sm"
              ariaLabel={isVietnamese ? 'Sắp xếp' : 'Sort by'}
            />
          </>
        }
        pagination={{
          currentPage: safePage,
          totalPages,
          totalItems: serverPagination ? serverPagination.totalItems : filteredSubmissions.length,
          itemsPerPage: PAGE_SIZE,
          onPageChange: serverPagination ? serverPagination.onPageChange : setCurrentPage,
        }}
      >
        {pagedSubmissions.map((submission) => {
          const exercise = submission.exercise || getExercise(submission.exercise_id)
          const displayTitle = exercise
            ? isVietnamese && exercise.title_vi
              ? exercise.title_vi
              : exercise.title
            : submission.exercise_id
          const displaySubtitle =
            isVietnamese && exercise?.title_vi && exercise?.title && exercise.title_vi !== exercise.title
              ? exercise.title
              : undefined

          const hasScore = submission.overall_score !== undefined
          const scoreText = hasScore
            ? writingScoreLabel(submission)
            : submission.is_correct !== undefined
            ? submission.is_correct
              ? '✓'
              : '✗'
            : isVietnamese
            ? 'Chưa chấm'
            : 'Ungraded'
          const scoreTone = hasScore
            ? resolveHistoryScoreTone(submission.overall_score)
            : submission.is_correct !== undefined
            ? resolveHistoryScoreTone(submission.is_correct ? 100 : 0)
            : undefined

          return (
            <PracticeHistoryItemCard
              key={submission.id}
              skill="writing"
              teacherReview={submission.teacher_review}
              title={displayTitle}
              subtitle={displaySubtitle}
              badges={[
                ...(exercise?.cefr_level ? [{ label: exercise.cefr_level }] : []),
                { label: isVietnamese ? `Lần ${submission.version_number}` : `Attempt ${submission.version_number}` },
              ]}
              dateTime={submission.submitted_at || submission.created_at}
              durationSeconds={submission.writing_time_seconds || undefined}
              metaItems={[
                {
                  icon: <Trophy className="h-3.5 w-3.5" />,
                  text: `${submission.word_count} ${isVietnamese ? 'từ' : 'words'}`,
                },
                ...(submission.drafts && submission.drafts.length > 0
                  ? [
                      {
                        icon: <Layers className="h-3.5 w-3.5" />,
                        text: `${submission.drafts.length + 1} ${isVietnamese ? 'phiên bản' : 'versions'}`,
                        highlight: true,
                      },
                    ]
                  : []),
              ]}
              scoreText={scoreText}
              scoreToneClass={scoreTone}
              actionLabel={isVietnamese ? 'Xem kết quả' : 'View result'}
              onAction={() => onViewSubmission(submission)}
              onCardClick={() => onViewSubmission(submission)}
              isVietnamese={isVietnamese}
            />
          )
        })}
      </PracticeHistorySection>
    </div>
  )
}
