// Thanh bên phải hiển thị tiến độ học tập, danh sách chương bài học và tài liệu khóa học.
'use client'

import {
  BookOpen,
  CheckCircle2,
  FileText,
  PanelRightClose,
} from 'lucide-react'
import { CourseSidebarContent } from '@/features/courses/components/course.sidebar.content'
import { CourseSidebarDocuments } from '@/features/courses/components/course.sidebar.documents'
import type {
  Chapter,
  Course,
  CourseProgressDetailInfo,
  Lesson,
} from '@/features/courses/types/course'

export type SidebarTab = 'content' | 'documents' | 'ai'

interface CourseWorkspaceSidebarProps {
  isOpen: boolean
  course: Course
  currentLesson: Lesson | null
  activeTab: SidebarTab
  expandedChapters: string[]
  isEnrolled: boolean
  lockedChapterIds: Set<string>
  progressDetail: CourseProgressDetailInfo | null
  onTabChange: (tab: SidebarTab) => void
  onCloseSidebar: () => void
  onToggleChapter: (chapterId: string) => void
  onSelectLesson: (chapter: Chapter, lesson: Lesson) => void
  onToggleLessonComplete: (lessonId: string, e: React.MouseEvent) => void
  onTakeTest: (
    chapter: Chapter | null,
    testType: 'challenge' | 'exercise' | 'post-mini' | 'final-test',
    isRetry?: boolean,
  ) => void
  onOpenPracticeQuiz?: (chapter: Chapter, lesson: Lesson) => void
}

export function CourseWorkspaceSidebar({
  isOpen,
  course,
  currentLesson,
  activeTab,
  expandedChapters,
  isEnrolled,
  lockedChapterIds,
  progressDetail,
  onTabChange,
  onCloseSidebar,
  onToggleChapter,
  onSelectLesson,
  onToggleLessonComplete,
  onTakeTest,
  onOpenPracticeQuiz,
}: CourseWorkspaceSidebarProps) {
  if (!isOpen) return null

  const totalLessons = course.chapters.reduce(
    (acc, ch) => acc + ch.lessons.length,
    0,
  )
  const completedLessons = course.chapters.reduce(
    (acc, ch) =>
      acc + ch.lessons.filter((l) => l.status === 'completed').length,
    0,
  )
  const progressPercent = Math.round(
    (completedLessons / Math.max(totalLessons, 1)) * 100,
  )

  return (
    <aside className="flex w-full shrink-0 flex-col border-t border-border/85 bg-card shadow-lg animate-in slide-in-from-right-4 duration-200 lg:h-full lg:w-[400px] lg:border-l lg:border-t-0 xl:w-[430px]">
      <div className="space-y-3 border-b border-border/80 bg-gradient-to-b from-surface-subtle/70 to-card px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="grid flex-1 grid-cols-2 gap-1 rounded-xl border border-border/85 bg-surface-subtle/80 p-1">
            <button
              type="button"
              onClick={() => onTabChange('content')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs transition cursor-pointer ${
                activeTab === 'content'
                  ? 'bg-gradient-to-r from-[#232DC4] to-[#4f46e5] font-extrabold text-white shadow-sm'
                  : 'font-bold text-text-secondary hover:text-text-primary'
              }`}
            >
              <BookOpen size={13} />
              <span className="truncate">Nội dung khóa học</span>
            </button>
            <button
              type="button"
              onClick={() => onTabChange('documents')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs transition cursor-pointer ${
                activeTab === 'documents' || activeTab === 'ai'
                  ? 'bg-gradient-to-r from-[#232DC4] to-[#4f46e5] font-extrabold text-white shadow-sm'
                  : 'font-bold text-text-secondary hover:text-text-primary'
              }`}
            >
              <FileText size={13} />
              <span className="truncate">Tài liệu khóa học</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onCloseSidebar}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-card text-text-tertiary transition hover:border-border hover:bg-surface-subtle hover:text-text-primary cursor-pointer"
            title="Đóng thanh bên"
          >
            <PanelRightClose size={16} />
          </button>
        </div>

        <div className="space-y-2 rounded-xl border border-indigo-200/70 bg-gradient-to-r from-indigo-50/75 via-card to-sky-50/45 px-3.5 py-2.5 dark:border-indigo-800/50 dark:from-indigo-950/35 dark:via-card dark:to-sky-950/25">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-secondary">
              Tiến độ bài học
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200/90 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-700 tabular-nums dark:border-indigo-800/60 dark:bg-indigo-950/70 dark:text-indigo-300">
              <CheckCircle2 size={11} />
              <span>
                {completedLessons}/{totalLessons} bài ({progressPercent}%)
              </span>
            </span>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-indigo-100/90 dark:bg-indigo-950/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#232DC4] to-[#6366f1] transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {activeTab === 'content' ? (
        <CourseSidebarContent
          chapters={course.chapters}
          currentLesson={currentLesson}
          expandedChapters={expandedChapters}
          isEnrolled={isEnrolled}
          lockedChapterIds={lockedChapterIds}
          lockState={progressDetail?.course_progress?.lock_state}
          modulesProgress={progressDetail?.modules_progress}
          finalTestQuestionsCount={course.final_test_questions?.length || 0}
          finalTestScore={progressDetail?.course_progress?.final_test_score}
          finalTestAttempts={
            progressDetail?.course_progress?.final_test_attempts
          }
          finalTestAudioUrl={course.final_test_audio_url}
          finalTestSpeakingPrompt={course.final_test_speaking_prompt}
          finalTestSpeakingFileUrl={course.final_test_speaking_file_url}
          finalTestWritingPrompt={course.final_test_writing_prompt}
          finalTestWritingFileUrl={course.final_test_writing_file_url}
          onToggleChapter={onToggleChapter}
          onSelectLesson={onSelectLesson}
          onToggleLessonComplete={onToggleLessonComplete}
          onTakeTest={onTakeTest}
          onOpenPracticeQuiz={onOpenPracticeQuiz}
        />
      ) : (
        <CourseSidebarDocuments
          course={course}
          currentLesson={currentLesson}
          isEnrolled={isEnrolled}
          lockedChapterIds={lockedChapterIds}
          onSelectLesson={onSelectLesson}
          onOpenPracticeQuiz={onOpenPracticeQuiz}
        />
      )}
    </aside>
  )
}
