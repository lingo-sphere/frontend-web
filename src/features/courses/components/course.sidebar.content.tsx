// Thanh danh sách các chương học, bài giảng và đề thi đánh giá trong giao diện học tập khóa học.
'use client'

import { useState } from 'react'
import { hasGrantedChapterAccess } from '@/features/courses/lib/chapter-access'
import type { Chapter, Lesson, FinalTestAttemptItem, ModuleProgressInfo } from '@/features/courses/types/course'
import type { CourseChapterLockState } from '@/features/courses/types/schedule.types'
import { CourseSidebarChapterItem } from '@/features/courses/components/course.sidebar.chapter.item'
import { CourseSidebarFinalExamCard } from '@/features/courses/components/course.sidebar.final.exam.card'

interface CourseSidebarContentProps {
  chapters: Chapter[]
  currentLesson: Lesson | null
  expandedChapters: string[]
  isEnrolled?: boolean
  lockedChapterIds?: Set<string>
  lockState?: CourseChapterLockState | null
  modulesProgress?: ModuleProgressInfo[]
  finalTestQuestionsCount?: number
  finalTestScore?: number
  finalTestAttempts?: FinalTestAttemptItem[]
  finalTestAudioUrl?: string
  finalTestSpeakingPrompt?: string
  finalTestSpeakingFileUrl?: string
  finalTestWritingPrompt?: string
  finalTestWritingFileUrl?: string
  testEditLocks?: {
    all?: boolean
    final?: boolean
    modules?: Record<string, boolean>
  }
  onToggleChapter: (chapterId: string) => void
  onSelectLesson: (chapter: Chapter, lesson: Lesson) => void
  onToggleLessonComplete: (lessonId: string, e: React.MouseEvent) => void
  onTakeTest?: (
    chapter: Chapter | null,
    testType: 'challenge' | 'exercise' | 'post-mini' | 'final-test',
    isRetry?: boolean
  ) => void
}

export function CourseSidebarContent({
  chapters,
  currentLesson,
  expandedChapters,
  isEnrolled = true,
  lockedChapterIds,
  lockState,
  modulesProgress,
  finalTestQuestionsCount = 0,
  finalTestScore,
  finalTestAttempts = [],
  finalTestAudioUrl,
  finalTestSpeakingPrompt,
  finalTestSpeakingFileUrl,
  finalTestWritingPrompt,
  finalTestWritingFileUrl,
  testEditLocks,
  onToggleChapter,
  onSelectLesson,
  onToggleLessonComplete,
  onTakeTest,
}: CourseSidebarContentProps) {
  const [activeResourceDropdown, setActiveResourceDropdown] = useState<string | null>(null)

  const allChaptersPassed =
    chapters.length > 0 &&
    chapters.every((ch, idx) => {
      const currentOrder = Number(ch.order || idx + 1)
      const modProg = modulesProgress?.find(
        (m) =>
          m.module_id === ch.id ||
          String(m.module_id) === String(ch.id) ||
          Number(m.order_index) === currentOrder ||
          Number(m.order_index) === idx + 1
      )
      const passScore =
        ch.challengeTest?.passingScore || ch.challenge_passing_score || 80
      const chScore = Number(modProg?.challenge_score ?? modProg?.post_mini_score ?? 0)
      const qCount = Number(
        ch.challengeTest?.questionsCount ||
          ch.challenge_questions?.length ||
          0
      )
      const chLessons = ch.lessons || []
      const chComp = chLessons.filter((l) => l.status === 'completed').length
      const isAllLessonsComp = chLessons.length > 0 && chComp === chLessons.length
      return Boolean(
        modProg?.is_passed_by_challenge ||
          modProg?.status === 'COMPLETED' ||
          modProg?.status === 'SKIPPED_BY_CHALLENGE' ||
          (Boolean(modProg?.challenge_taken) && chScore >= passScore) ||
          (qCount === 0 && isAllLessonsComp)
      )
    })

  return (
    <div className="flex-1 space-y-3 overflow-y-auto bg-surface-subtle/30 p-3 scrollbar-thin">
      {chapters.map((chapter, chIdx) => {
        const isExpanded = expandedChapters.includes(chapter.id)
        const currentOrder = Number(chapter.order || chIdx + 1)
        const modProgress = modulesProgress?.find(
          (m) =>
            m.module_id === chapter.id ||
            String(m.module_id) === String(chapter.id) ||
            Number(m.order_index) === currentOrder ||
            Number(m.order_index) === chIdx + 1
        )

        const chapterQuestions =
          (Array.isArray(chapter.challenge_questions) &&
          chapter.challenge_questions.length > 0
            ? chapter.challenge_questions
            : null) ||
          (Array.isArray(chapter.test_questions) && chapter.test_questions.length > 0
            ? chapter.test_questions
            : null) ||
          (Array.isArray(chapter.post_mini_questions) &&
          chapter.post_mini_questions.length > 0
            ? chapter.post_mini_questions
            : null) ||
          []
        const questionsCount = chapterQuestions.length
        const passingScore =
          chapter.challengeTest?.passingScore ||
          chapter.challenge_passing_score ||
          80

        const challengeScore = Number(
          modProgress?.challenge_score ?? modProgress?.post_mini_score ?? 0
        )


        const isPassedChallenge = Boolean(
          modProgress?.is_passed_by_challenge ||
            modProgress?.status === 'COMPLETED' ||
            modProgress?.status === 'SKIPPED_BY_CHALLENGE' ||
            (Boolean(modProgress?.challenge_taken) && challengeScore >= passingScore)
        )

        const hasTakenChallenge = Boolean(
          modProgress?.challenge_taken ||
            (Array.isArray(modProgress?.attempts) && modProgress.attempts.length > 0) ||
            challengeScore > 0
        )

        const prevChapter = chIdx > 0 ? chapters[chIdx - 1] : null
        const prevCompleted = prevChapter?.lessons.filter((l) => l.status === 'completed').length || 0
        const prevTotal = prevChapter?.lessons.length || 0
        const prevAllDone = prevTotal > 0 && prevCompleted === prevTotal
        const prevOrder = Number(prevChapter?.order || chIdx)
        const prevModProgress = prevChapter
          ? modulesProgress?.find(
              (m) =>
                m.module_id === prevChapter.id ||
                String(m.module_id) === String(prevChapter.id) ||
                Number(m.order_index) === prevOrder ||
                Number(m.order_index) === chIdx
            )
          : null
        const prevQuestionsCount = Number(
          prevChapter?.challengeTest?.questionsCount ||
            prevChapter?.challenge_questions?.length ||
            0
        )
        const prevPassedChallenge = Boolean(
          prevModProgress?.is_passed_by_challenge ||
            prevModProgress?.status === 'COMPLETED' ||
            prevModProgress?.status === 'SKIPPED_BY_CHALLENGE' ||
            (Boolean(prevModProgress?.challenge_taken) &&
              (prevModProgress?.challenge_score || 0) >=
                (prevChapter?.challengeTest?.passingScore ||
                  prevChapter?.challenge_passing_score ||
                  80)) ||
            (prevQuestionsCount === 0 && prevAllDone)
        )
        const isLockedByReminder = Boolean(
          modProgress?.is_locked_by_reminder ||
            (lockState?.is_locked &&
              (lockState.locked_module_id === chapter.id ||
                lockState.locked_chapter_order === currentOrder))
        )
        const isChapterLocked = lockedChapterIds
          ? lockedChapterIds.has(chapter.id)
          : isEnrolled && chIdx > 0 && !prevPassedChallenge && !hasGrantedChapterAccess(modProgress, prevModProgress || undefined)

        return (
          <CourseSidebarChapterItem
            key={chapter.id}
            chapter={chapter}
            chIdx={chIdx}
            isExpanded={isExpanded}
            isEnrolled={isEnrolled}
            isChapterLocked={isChapterLocked}
            isLockedByReminder={isLockedByReminder}
            violationCount={lockState?.violation_count || 0}
            isPassedChallenge={isPassedChallenge}
            hasTakenChallenge={hasTakenChallenge}
            challengeScore={challengeScore}
            passingScore={passingScore}
            questionsCount={questionsCount}
            currentLesson={currentLesson}
            activeResourceDropdown={activeResourceDropdown}
            prevChapter={prevChapter}
            isTestBeingEdited={Boolean(
              testEditLocks?.all || testEditLocks?.modules?.[chapter.id]
            )}
            onToggleChapter={() => onToggleChapter(chapter.id)}
            onSelectLesson={(les) => onSelectLesson(chapter, les)}
            onToggleLessonComplete={onToggleLessonComplete}
            onToggleResource={(lesId) =>
              setActiveResourceDropdown(activeResourceDropdown === lesId ? null : lesId)
            }
            onTakeTest={(isRetry) => onTakeTest?.(chapter, 'challenge', isRetry)}
          />
        )
      })}

      <CourseSidebarFinalExamCard
        finalTestQuestionsCount={finalTestQuestionsCount}
        finalTestScore={finalTestScore}
        finalTestAttempts={finalTestAttempts}
        finalTestAudioUrl={finalTestAudioUrl}
        finalTestSpeakingPrompt={finalTestSpeakingPrompt}
        finalTestSpeakingFileUrl={finalTestSpeakingFileUrl}
        finalTestWritingPrompt={finalTestWritingPrompt}
        finalTestWritingFileUrl={finalTestWritingFileUrl}
        allChaptersPassed={allChaptersPassed}
        isEnrolled={isEnrolled}
        isBeingEdited={Boolean(testEditLocks?.all || testEditLocks?.final)}
        onTakeTest={() => {
          const hasFinalCompleted =
            Boolean(finalTestScore !== undefined && finalTestScore !== null && finalTestScore > 0) ||
            (Array.isArray(finalTestAttempts) && finalTestAttempts.length > 0)
          onTakeTest?.(null, 'final-test', hasFinalCompleted)
        }}
      />
    </div>
  )
}
