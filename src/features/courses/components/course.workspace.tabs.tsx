// Hiển thị các tab nội dung phòng học: Tổng quan, Tài liệu, Hỏi đáp, Ghi chú và Đánh giá.
'use client'

import {
  BookOpen,
  FolderDown,
  MessageSquare,
  Star,
  StickyNote,
} from 'lucide-react'
import { CourseOverviewTab } from '@/features/courses/components/course.overview.tab'
import { CourseResourcesTab } from '@/features/courses/components/course.resources.tab'
import { CourseQnATab } from '@/features/courses/components/course.qna.tab'
import { CourseNotesTab } from '@/features/courses/components/course.notes.tab'
import { CourseReviewsTab } from '@/features/courses/components/course.reviews.tab'
import { KeepAliveTabPanels, TabIndicator } from '@/components/motion/tab.transition'
import { useLanguage } from '@/hooks/use.language'
import type {
  Course,
  Lesson,
} from '@/features/courses/types/course'

export type BottomTab =
  | 'overview'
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
  const qnaCount = course.qna?.length ?? 0
  const notesCount = course.notes?.length ?? 0
  const reviewsCount = course.reviews?.length ?? course.ratingCount ?? 0

  const tabsList = [
    { id: 'overview' as const, label: isVi ? 'Tổng quan' : 'Overview', icon: BookOpen, count: 0 },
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
    {
      id: 'reviews' as const,
      label: isVi ? 'Đánh giá' : 'Reviews',
      icon: Star,
      count: reviewsCount,
    },
  ]

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5 p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/80 pb-3.5">
        <div
          role="tablist"
          aria-label={isVi ? 'Nội dung bài học' : 'Lesson content'}
          className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-border/80 bg-surface-subtle/80 p-1.5 shadow-2xs no-scrollbar"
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
                className={`group relative inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-xs sm:text-[13px] font-bold transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isActive
                    ? 'text-primary'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {isActive && (
                  <TabIndicator
                    layoutId="course-workspace-tab"
                    className="rounded-xl bg-surface shadow-sm ring-1 ring-primary/15 dark:bg-card dark:ring-primary/30"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-lg transition-colors ${
                      isActive
                        ? 'bg-primary/12 text-primary'
                        : 'bg-transparent text-text-tertiary group-hover:text-text-secondary'
                    }`}
                  >
                    <TabIcon size={14} />
                  </span>
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums transition-colors ${
                        isActive
                          ? 'bg-primary text-white shadow-2xs'
                          : 'bg-border/70 text-text-secondary'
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

        {currentLesson?.title && (
          <div className="hidden xl:inline-flex items-center gap-2 rounded-xl border border-border/70 bg-surface px-3 py-2 text-xs text-text-secondary max-w-xs shadow-2xs">
            <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
            <span className="truncate font-medium">{currentLesson.title}</span>
          </div>
        )}
      </div>

      <KeepAliveTabPanels
        activeKey={activeTab}
        panels={[
          {
            key: 'overview',
            render: () => <CourseOverviewTab course={course} />,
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
                currentUserId={currentUserId}
                onAddReview={onAddReview}
              />
            ),
          },
        ]}
      />
    </div>
  )
}
