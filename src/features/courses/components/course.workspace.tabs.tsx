// Hiển thị các tab nội dung phòng học: Tổng quan, Luyện tập, Tài liệu, Hỏi đáp, Ghi chú và Đánh giá.
'use client'

import {
  BookOpen,
  FolderDown,
  HelpCircle,
  MessageSquare,
  Star,
  StickyNote,
} from 'lucide-react'
import { CourseOverviewTab } from '@/features/courses/components/course.overview.tab'
import { CourseResourcesTab } from '@/features/courses/components/course.resources.tab'
import { CourseQnATab } from '@/features/courses/components/course.qna.tab'
import { CourseNotesTab } from '@/features/courses/components/course.notes.tab'
import { CourseReviewsTab } from '@/features/courses/components/course.reviews.tab'
import { LessonPracticeQuizView } from '@/features/courses/components/lesson.practice.quiz.view'
import { KeepAliveTabPanels, TabIndicator } from '@/components/motion/tab.transition'
import { useLanguage } from '@/hooks/use.language'
import type {
  Course,
  Lesson,
} from '@/features/courses/types/course'

export type BottomTab =
  | 'overview'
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
  const quizCount = currentLesson?.questions?.length ?? 0
  const qnaCount = course.qna?.length ?? 0
  const notesCount = course.notes?.length ?? 0

  const tabsList = [
    { id: 'overview' as const, label: isVi ? 'Tổng quan' : 'Overview', icon: BookOpen, count: 0 },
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
    <div className="mx-auto w-full max-w-[1440px] space-y-5 p-4 sm:p-6">
      <div
        role="tablist"
        aria-label={isVi ? 'Nội dung bài học' : 'Lesson content'}
        className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-border/80 bg-card p-2 shadow-sm no-scrollbar"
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
              className={`relative inline-flex min-h-11 flex-1 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-bold transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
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
