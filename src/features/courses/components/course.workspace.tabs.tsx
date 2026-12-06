// Quản lý thanh tab nội dung bài học: Tổng quan, Tiến độ, Luyện tập, Tài liệu, Hỏi đáp, Ghi chú và Đánh giá.
'use client'

import {
  BookOpen,
  FolderDown,
  HelpCircle,
  MessageSquare,
  Star,
  StickyNote,
  Target,
  TrendingUp,
} from 'lucide-react'
import { CourseOverviewTab } from '@/features/courses/components/course.overview.tab'
import { CourseGrowthChart } from '@/features/courses/components/course.growth.chart'
import { CourseResourcesTab } from '@/features/courses/components/course.resources.tab'
import { CourseQnATab } from '@/features/courses/components/course.qna.tab'
import { CourseNotesTab } from '@/features/courses/components/course.notes.tab'
import { CourseReviewsTab } from '@/features/courses/components/course.reviews.tab'
import { LessonPracticeQuizView } from '@/features/courses/components/lesson.practice.quiz.view'
import { KeepAliveTabPanels, TabIndicator } from '@/components/motion/tab.transition'
import { useLanguage } from '@/hooks/use.language'
import type {
  Course,
  CourseProgressDetailInfo,
  Lesson,
} from '@/features/courses/types/course'

export type BottomTab =
  | 'overview'
  | 'progress'
  | 'quiz'
  | 'resources'
  | 'qna'
  | 'notes'
  | 'reviews'

interface CourseWorkspaceTabsProps {
  course: Course
  currentLesson: Lesson | null
  activeTab: BottomTab
  isEnrolled: boolean
  isAuthenticated: boolean
  currentUserId?: string
  currentUserRole?: string
  playerCurrentTime: number
  progressDetail: CourseProgressDetailInfo | null
  onTabChange: (tab: BottomTab) => void
  onInitiateEnrollOrBuy: () => void
  onCreateQnA: (title: string, body: string, isAnonymous?: boolean) => void
  onAddQnAAnswer: (qnaId: string, body: string) => void
  onUpvoteQnA: (qnaId: string) => void
  onAddNote: (timestamp: number, content?: string) => void
  onDeleteNote: (noteId: string) => void
  onAddReview: (rating: number, content: string) => Promise<void>
}

export function CourseWorkspaceTabs({
  course,
  currentLesson,
  activeTab,
  isEnrolled,
  isAuthenticated,
  currentUserId,
  currentUserRole,
  playerCurrentTime,
  progressDetail,
  onTabChange,
  onInitiateEnrollOrBuy,
  onCreateQnA,
  onAddQnAAnswer,
  onUpvoteQnA,
  onAddNote,
  onDeleteNote,
  onAddReview,
}: CourseWorkspaceTabsProps) {
  const { isVietnamese: isVi } = useLanguage()
  const quizCount = currentLesson?.questions?.length ?? 0
  const qnaCount = course.qna?.length ?? 0
  const notesCount = course.notes?.length ?? 0

  const tabsList = [
    { id: 'overview' as const, label: isVi ? 'Tổng quan' : 'Overview', icon: BookOpen, count: 0 },
    { id: 'progress' as const, label: isVi ? 'Tiến độ' : 'Progress', icon: TrendingUp, count: 0 },
    {
      id: 'quiz' as const,
      label: isVi ? 'Luyện tập' : 'Practice',
      icon: HelpCircle,
      count: quizCount,
    },
    { id: 'resources' as const, label: isVi ? 'Tài liệu' : 'Resources', icon: FolderDown, count: 0 },
    {
      id: 'qna' as const,
      label: isVi ? 'Hỏi & Đáp' : 'Q&A',
      icon: MessageSquare,
      count: qnaCount,
    },
    {
      id: 'notes' as const,
      label: isVi ? 'Ghi chú' : 'Notes',
      icon: StickyNote,
      count: notesCount,
    },
    { id: 'reviews' as const, label: isVi ? 'Đánh giá' : 'Reviews', icon: Star, count: 0 },
  ]

  return (
    <div className="w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {isEnrolled &&
        progressDetail &&
        !progressDetail.course_progress?.is_baseline_established && (
          <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-amber-300/80 bg-gradient-to-r from-amber-50/85 via-card to-card p-4 shadow-2xs sm:flex-row sm:items-center dark:border-amber-800/60 dark:from-amber-950/35">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm">
                <Target size={17} />
              </span>
              <div className="space-y-0.5 text-xs">
                <p className="text-sm font-extrabold text-amber-900 dark:text-amber-200">
                  {isVi
                    ? 'Thiết lập mốc năng lực ban đầu (Baseline)'
                    : 'Set your initial proficiency baseline'}
                </p>
                <p className="leading-relaxed text-text-secondary">
                  {isVi
                    ? 'Ghi nhận bài thi đầu vào trong mục Tiến độ trước khi bắt đầu học để theo dõi mức độ tăng trưởng điểm số chuẩn xác hơn.'
                    : 'Record your placement test score in the Progress tab before starting to track your score growth more accurately.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onTabChange('progress')}
              className="inline-flex h-9 shrink-0 items-center rounded-xl border border-amber-300 bg-amber-50 px-3.5 text-xs font-extrabold text-amber-800 transition hover:bg-amber-100 dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-200 cursor-pointer"
            >
              {isVi ? 'Thiết lập trong Tiến độ' : 'Set up in Progress'}
            </button>
          </div>
        )}

      <div
        role="tablist"
        aria-label={isVi ? 'Nội dung bài học' : 'Lesson content'}
        className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-border/85 bg-card p-1.5 shadow-2xs no-scrollbar"
      >
        {tabsList.map((tab) => {
          const isActive = activeTab === tab.id
          const TabIcon = tab.icon
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(tab.id)}
              className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors duration-150 cursor-pointer ${
                isActive
                  ? 'text-white'
                  : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
              }`}
            >
              {isActive && (
                <TabIndicator
                  layoutId="course-workspace-tab"
                  className="bg-gradient-to-r from-[#232DC4] to-[#4f46e5] shadow-sm shadow-indigo-600/20"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                <TabIcon size={14} />
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-surface-subtle text-text-tertiary'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>

      <KeepAliveTabPanels
        activeKey={activeTab}
        panels={[
          {
            key: 'overview',
            render: () => <CourseOverviewTab course={course} />,
          },
          {
            key: 'progress',
            render: () => (
              <div className="space-y-6">
                <CourseGrowthChart courseId={course._id || course.id} />
              </div>
            ),
          },
          {
            key: 'quiz',
            render: () => (
              <LessonPracticeQuizView
                questions={currentLesson?.questions}
                lessonTitle={currentLesson?.title}
              />
            ),
          },
          {
            key: 'resources',
            render: () => (
              <CourseResourcesTab
                currentLesson={currentLesson}
                course={course}
                isEnrolled={isEnrolled}
                onOpenCheckout={onInitiateEnrollOrBuy}
              />
            ),
          },
          {
            key: 'qna',
            render: () => (
              <CourseQnATab
                qnaList={course.qna || []}
                currentLessonTitle={currentLesson?.title || ''}
                isEnrolled={isEnrolled}
                isAuthenticated={isAuthenticated}
                currentUserRole={currentUserRole}
                currentUserId={currentUserId}
                onCreateQuestion={onCreateQnA}
                onAddAnswer={onAddQnAAnswer}
                onUpvote={onUpvoteQnA}
              />
            ),
          },
          {
            key: 'notes',
            render: () => (
              <CourseNotesTab
                notesList={course.notes || []}
                currentLessonId={currentLesson?.id || ''}
                currentLessonTitle={currentLesson?.title || ''}
                currentTime={playerCurrentTime}
                isEnrolled={isEnrolled}
                isAuthenticated={isAuthenticated}
                onSeekTo={(time) => {
                  window.dispatchEvent(
                    new CustomEvent('lingosphere:seek-video', { detail: { time } }),
                  )
                }}
                onAddNote={(content, timestamp) => onAddNote(timestamp, content)}
                onDeleteNote={onDeleteNote}
              />
            ),
          },
          {
            key: 'reviews',
            render: () => (
              <CourseReviewsTab
                reviewsList={course.reviews || []}
                rating={course.rating}
                ratingCount={course.ratingCount}
                isEnrolled={isEnrolled}
                isAuthenticated={isAuthenticated}
                onAddReview={onAddReview}
              />
            ),
          },
        ]}
      />
    </div>
  )
}
