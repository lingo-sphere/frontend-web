// Modal xác nhận bắt đầu bài kiểm tra hiển thị ngay tại trang học, trước khi chuyển sang trang làm bài.
'use client'

import { TestRunnerStartConfirmModal } from '@/features/courses/components/test.runner.confirm.modal'
import {
  resolveCourseTestDurationMinutes,
  resolveCourseTestPassingScore,
} from '@/features/courses/lib/course-test-sync'
import type { Course } from '@/features/courses/types/course'
import type { PendingTestStart } from '@/features/courses/hooks/use.course.tests'
import { useLanguage } from '@/hooks/use.language'

interface CourseTestStartPromptProps {
  course: Course
  pending: PendingTestStart | null
  onCancel: () => void
  onConfirm: () => void
}

const FOUR_SKILL_CATEGORIES = new Set(['TOEIC_4_SKILLS', 'IELTS_4_SKILLS', '4_SKILLS'])

export function CourseTestStartPrompt({ course, pending, onCancel, onConfirm }: CourseTestStartPromptProps) {
  const { isVietnamese: isVi } = useLanguage()
  if (!pending) return null

  const { chapter, testType } = pending
  const chapterTitle = chapter?.title || ''

  const title =
    testType === 'challenge'
      ? isVi ? `Bài test thử thách cuối chương - ${chapterTitle}` : `Chapter Challenge Test - ${chapterTitle}`
      : testType === 'post-mini'
        ? isVi ? `Bài kiểm tra cuối chương - ${chapterTitle}` : `Chapter End Test - ${chapterTitle}`
        : testType === 'final-test'
          ? isVi ? 'Bài thi tốt nghiệp khóa học (Exit Test)' : 'Course Final Graduation Test (Exit Test)'
          : isVi ? `Bài luyện tập trắc nghiệm (${chapterTitle})` : `Multiple Choice Practice (${chapterTitle})`

  const questions =
    testType === 'final-test'
      ? course.final_test_questions
      : testType === 'challenge'
        ? chapter?.challenge_questions
        : testType === 'post-mini'
          ? chapter?.post_mini_questions
          : chapter?.test_questions
  const totalQuestions = Array.isArray(questions) ? questions.length : undefined

  const passingScore = resolveCourseTestPassingScore({
    testType,
    challengePassingScore: chapter?.challengeTest?.passingScore ?? chapter?.challenge_passing_score,
    postMiniPassingScore: chapter?.post_mini_passing_score,
    finalTestPassingScore: course.final_test_passing_score,
  })

  const durationMinutes = resolveCourseTestDurationMinutes({
    testType,
    assessmentConfig: testType === 'final-test' ? course.assessment_config : chapter?.assessment_config,
    finalTestDurationMinutes: course.final_test_duration_minutes,
    challengeDurationMinutes: chapter?.challenge_duration_minutes,
  })

  const skills = Array.isArray(course.skills) ? course.skills : []
  const is4Skills =
    FOUR_SKILL_CATEGORIES.has(String(course.category || '')) ||
    skills.includes('SPEAKING') ||
    skills.includes('WRITING') ||
    skills.length >= 4

  return (
    <TestRunnerStartConfirmModal
      isOpen
      title={title}
      description={
        isVi
          ? `${course.title} • Điểm đạt yêu cầu: ${passingScore}%`
          : `${course.title} • Passing score: ${passingScore}%`
      }
      durationMinutes={durationMinutes}
      totalQuestions={totalQuestions}
      is4Skills={is4Skills}
      skillsText={
        is4Skills
          ? isVi ? '4 Kỹ năng (Nghe, Đọc, Nói, Viết)' : '4 Skills (L, R, S, W)'
          : isVi ? '2 Kỹ năng (Nghe & Đọc)' : '2 Skills (Listening & Reading)'
      }
      onCancel={onCancel}
      onConfirmStart={onConfirm}
    />
  )
}
