// Thành phần hiển thị thẻ chương học dạng đóng mở trong thanh mục lục bài giảng.
'use client'

import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lock,
  RotateCcw,
} from 'lucide-react'
import type { Chapter, Lesson } from '@/features/courses/types/course'
import { toast } from '@/store/toast.store'
import { CourseSidebarLessonRow } from '@/features/courses/components/course.sidebar.lesson.row'
import { CourseSidebarChallengeTestCard } from '@/features/courses/components/course.sidebar.challenge.test.card'
import { tUi } from '@/i18n/ui.text'

interface CourseSidebarChapterItemProps {
  chapter: Chapter
  chIdx: number
  isExpanded: boolean
  isEnrolled: boolean
  isChapterLocked: boolean
  isLockedByReminder?: boolean
  violationCount?: number
  isPassedChallenge: boolean
  hasTakenChallenge: boolean
  challengeScore: number
  passingScore: number
  questionsCount: number
  currentLesson: Lesson | null
  activeResourceDropdown: string | null
  prevChapter: Chapter | null
  isTestBeingEdited?: boolean
  onToggleChapter: () => void
  onSelectLesson: (lesson: Lesson) => void
  onToggleLessonComplete: (lessonId: string, e: React.MouseEvent) => void
  onToggleResource: (lessonId: string, e: React.MouseEvent) => void
  onTakeTest?: (isRetry?: boolean) => void
}

export function CourseSidebarChapterItem({
  chapter,
  chIdx,
  isExpanded,
  isEnrolled,
  isChapterLocked,
  isLockedByReminder = false,
  violationCount = 0,
  isPassedChallenge,
  hasTakenChallenge,
  challengeScore,
  passingScore,
  questionsCount,
  currentLesson,
  activeResourceDropdown,
  prevChapter,
  isTestBeingEdited = false,
  onToggleChapter,
  onSelectLesson,
  onToggleLessonComplete,
  onToggleResource,
  onTakeTest,
}: CourseSidebarChapterItemProps) {
  const chCompleted = chapter.lessons.filter(
    (l) => l.status === 'completed',
  ).length
  const chTotal = chapter.lessons.length
  const isAllLessonsCompleted = chTotal > 0 && chCompleted === chTotal
  const hasChallenge = questionsCount > 0
  const isChapterCompleted = hasChallenge
    ? isPassedChallenge && isAllLessonsCompleted
    : isAllLessonsCompleted
  const isLocked = isChapterLocked || isLockedByReminder

  return (
    <div
      className={`overflow-hidden rounded-2xl border transition-all ${
        isLocked
          ? 'border-amber-200/80 bg-surface-subtle/60 dark:border-amber-900/50 dark:bg-slate-900/55'
          : isExpanded
            ? 'border-indigo-200/85 bg-card shadow-xs dark:border-indigo-800/50'
            : 'border-border/80 bg-card hover:border-border'
      }`}
    >
      <button
        type="button"
        onClick={onToggleChapter}
        className={`group flex w-full items-center justify-between gap-2 p-3.5 text-left transition cursor-pointer ${
          isLocked
            ? 'hover:bg-surface-subtle'
            : 'hover:bg-indigo-50/35 dark:hover:bg-indigo-950/20'
        }`}
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-md px-2 py-0.5 text-[10.5px] font-black uppercase tracking-wider ${
                isLocked
                  ? 'bg-surface-subtle text-text-tertiary border border-border/70'
                  : 'bg-indigo-50 text-indigo-700 border border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60'
              }`}
            >
              {tUi('Chương')} {chapter.order || chIdx + 1}
            </span>

            {isLockedByReminder ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300">
                <Lock size={10} />
                <span>{tUi('Khóa do vắng (')}{violationCount || 5}/5)</span>
              </span>
            ) : isChapterLocked ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
                <Lock size={10} />
                <span>{tUi('Đang khóa')}</span>
              </span>
            ) : isChapterCompleted ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                <CheckCircle2 size={10} />
                <span>
                  {tUi('Hoàn thành')}
                  {challengeScore >= passingScore ? ` (${challengeScore}%)` : ''}
                </span>
              </span>
            ) : hasTakenChallenge ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
                <RotateCcw size={10} />
                <span>{tUi('Chưa đạt (')}{challengeScore}%)</span>
              </span>
            ) : (
              <span className="inline-flex items-center rounded-md border border-sky-200/90 bg-sky-50 px-1.5 py-0.5 text-[10px] font-extrabold text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-300">
                {tUi('Đang học')}
              </span>
            )}
          </div>

          <div
            className={`line-clamp-1 text-xs font-extrabold leading-snug transition-colors ${
              isLocked
                ? 'text-text-secondary'
                : 'text-text-primary group-hover:text-indigo-700 dark:group-hover:text-indigo-300'
            }`}
          >
            {chapter.title}
          </div>

          <div className="text-[11px] font-semibold text-text-tertiary tabular-nums">
            {chCompleted}/{chTotal} {tUi('bài • ~')}{Math.round(chTotal * 8)} {tUi('phút')}
          </div>
        </div>

        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-surface-subtle/60 text-text-tertiary transition group-hover:bg-card group-hover:text-text-primary">
          {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </span>
      </button>

      {isExpanded && (
        <div className="space-y-2 border-t border-border/70 bg-surface-subtle/35 p-2.5">
          <div className="space-y-2">
            {chapter.lessons.map((lesson) => (
              <CourseSidebarLessonRow
                key={lesson.id}
                lesson={lesson}
                isActive={currentLesson?.id === lesson.id}
                isEnrolled={isEnrolled}
                isChapterLocked={isChapterLocked}
                isResourceOpen={activeResourceDropdown === lesson.id}
                onSelect={() => {
                  if (isLockedByReminder) {
                    toast.error(
                      tUi('Chương này đang bị khóa do bạn đã vắng mặt 5 lần nhắc học. Vui lòng thi lại bài kiểm tra của chương trước để mở khóa!'),
                      tUi('Chương bị khóa'),
                    )
                    return
                  }
                  if (isChapterLocked) {
                    toast.warning(
                      tUi('Chương này đang bị khóa! Bạn cần làm bài test thử thách của Chương {{v0}} (đạt tối thiểu {{v1}}%) để mở khóa nhé.', { v0: prevChapter?.order || chIdx, v1: prevChapter?.challengeTest?.passingScore || 80 }),
                      tUi('Chương đang khóa'),
                    )
                    return
                  }
                  onSelectLesson(lesson)
                }}
                onToggleComplete={(e) => {
                  if (!isEnrolled) {
                    e.stopPropagation()
                    toast.warning(
                      tUi('Vui lòng mua khóa học để ghi nhận tiến độ bài học!'),
                    )
                    return
                  }
                  if (isChapterLocked) {
                    e.stopPropagation()
                    toast.warning(tUi('Chương này đang bị khóa!'))
                    return
                  }
                  onToggleLessonComplete(lesson.id, e)
                }}
                onToggleResource={(e) => {
                  e.stopPropagation()
                  if (!isEnrolled) {
                    toast.warning(
                      tUi('Vui lòng mua khóa học để tải tài liệu!'),
                      tUi('Yêu cầu mở khóa'),
                    )
                    return
                  }
                  onToggleResource(lesson.id, e)
                }}
              />
            ))}
          </div>

          <CourseSidebarChallengeTestCard
            chapter={chapter}
            chIdx={chIdx}
            questionsCount={questionsCount}
            passingScore={passingScore}
            challengeScore={challengeScore}
            isPassedChallenge={isPassedChallenge}
            hasTakenChallenge={hasTakenChallenge}
            isChapterLocked={isChapterLocked}
            isBeingEdited={isTestBeingEdited}
            isEnrolled={isEnrolled}
            prevChapterOrder={prevChapter?.order || chIdx}
            onTakeTest={() => {
              if (isTestBeingEdited) {
                toast.warning(
                  tUi('Bài thi này chưa sẵn sàng vì đang được chỉnh sửa bởi quản trị viên. Vui lòng thử lại sau.'),
                )
                return
              }
              if (isChapterLocked) {
                toast.warning(
                  tUi('Chương này đang bị khóa! Bạn cần vượt qua bài test thử thách của Chương {{v0}} (đạt tối thiểu {{v1}}%) để mở khóa nhé.', { v0: prevChapter?.order || chIdx, v1: prevChapter?.challengeTest?.passingScore || 80 }),
                  tUi('Chương đang khóa'),
                )
                return
              }
              onTakeTest?.(isPassedChallenge || hasTakenChallenge)
            }}
          />
        </div>
      )}
    </div>
  )
}
