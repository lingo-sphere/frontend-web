// Phần bổ sung cho trang xem lại bài kiểm tra khóa học: lịch sử các lần làm, ôn tập theo kỹ năng và gợi ý khóa học tiếp theo.
'use client'

import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { History } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import { useNavigate } from '@/lib/navigation'
import { courseService } from '@/features/courses/services/course.service'
import { useCourseDetailQuery, useCourseProgressQuery } from '@/features/courses/hooks/use.courses.query'
import { filterModuleAttemptsByType, resolveModuleHighestScore } from '@/features/courses/lib/course-test-sync'
import { courseMistakeDomain, courseSkillPracticeUrl } from '@/features/courses/lib/mistake-domain'
import type { CourseTestQuestion, TestAttemptItem, WrongQuestionItem } from '@/features/courses/types/test.runner.types'
import { TestRunnerHistoryModal } from '@/features/courses/components/test.runner.history.modal'
import { TestRunnerNextCourses } from '@/features/courses/components/test.runner.next.courses'
import { TestRunnerSkillReview } from '@/features/courses/components/test.runner.skill.review'

interface AttemptQuestion {
  question_number: number
  question_text: string
  options?: string[]
  correct_answer?: string
  correct_index?: number
  selected_index?: number
  selected_option?: string
  is_correct?: boolean
  media_url?: string
}

interface CourseAttemptExtrasProps {
  courseId: string
  testType: string
  moduleId?: string
  testTitle: string
  isPassed: boolean
  totalQuestions: number
  questions: AttemptQuestion[]
  skillScores: Record<string, number>
}

type ProgressDetail = {
  course_progress?: { final_test_score?: number; final_test_attempts?: TestAttemptItem[] }
  modules_progress?: Array<{
    module_id: string
    challenge_score?: number
    post_mini_score?: number
    attempts?: TestAttemptItem[]
  }>
}

export function CourseAttemptExtras({
  courseId,
  testType,
  moduleId,
  testTitle,
  isPassed,
  totalQuestions,
  questions,
  skillScores,
}: CourseAttemptExtrasProps) {
  const { isVietnamese: isVi } = useLanguage()
  const navigate = useNavigate()
  const [showHistory, setShowHistory] = useState(false)
  const isFinalTest = testType === 'final-test'

  const { data: course } = useCourseDetailQuery(courseId, Boolean(courseId))
  const { data: progressRes } = useCourseProgressQuery(courseId, Boolean(courseId))

  const { attempts, bestScore } = useMemo(() => {
    const progress = progressRes as ProgressDetail | undefined
    if (isFinalTest) {
      return {
        attempts: progress?.course_progress?.final_test_attempts || [],
        bestScore: Number(progress?.course_progress?.final_test_score || 0),
      }
    }
    const moduleProgress = progress?.modules_progress?.find((m) => String(m.module_id) === String(moduleId))
    return {
      attempts: filterModuleAttemptsByType(moduleProgress?.attempts, testType),
      bestScore: resolveModuleHighestScore(testType, moduleProgress),
    }
  }, [progressRes, isFinalTest, moduleId, testType])

  const passingScore = useMemo(() => {
    if (isFinalTest) return Number(course?.final_test_passing_score || 70)
    const courseModule = course?.modules?.find((m) => String(m._id || m.id) === String(moduleId))
    const value = testType === 'post-mini' ? courseModule?.post_mini_passing_score : courseModule?.challenge_passing_score
    return Number(value || 70)
  }, [course, isFinalTest, moduleId, testType])

  // Câu sai / bỏ trống của lượt này, gắn kỹ năng để gợi ý ôn đúng chỗ
  const mistakes = useMemo<WrongQuestionItem[]>(
    () =>
      questions
        .filter((q) => q.is_correct !== true)
        .map((q) => {
          const selected =
            q.selected_index !== undefined && q.selected_index >= 0
              ? q.options?.[q.selected_index] ?? q.selected_option ?? ''
              : q.selected_option ?? ''
          const correct =
            q.correct_index !== undefined && q.correct_index >= 0
              ? q.options?.[q.correct_index] ?? q.correct_answer ?? ''
              : q.correct_answer ?? ''
          const item: WrongQuestionItem = {
            question_number: q.question_number,
            question_text: q.question_text,
            user_selected_answer: selected,
            correct_answer: correct,
          }
          const domain = courseMistakeDomain(
            { question_text: q.question_text, media_url: q.media_url } as CourseTestQuestion,
            item,
          )
          return { ...item, domain }
        }),
    [questions],
  )

  const { data: recommended } = useQuery({
    queryKey: ['course-next-recommendations', courseId, course?.category],
    queryFn: () => courseService.getRecommendedCourses({ current_course_id: courseId, category: course?.category }),
    enabled: Boolean(isFinalTest && isPassed && courseId && course),
    staleTime: 10 * 60 * 1000,
  })

  const retryUrl = `/course/${courseId}/exam?type=${testType}${!isFinalTest && moduleId ? `&chapterId=${moduleId}` : ''}&retry=true`

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-border/85 bg-card p-4 shadow-2xs sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <History size={20} />
          </div>
          <div>
            <h2 className="text-sm font-black text-text-primary sm:text-base">
              {isVi ? 'Lịch sử các lần làm bài này' : 'Attempt history for this test'}
            </h2>
            <p className="text-xs text-text-secondary">
              {isVi
                ? `${attempts.length} lần làm • Điểm cao nhất: ${bestScore > 0 ? `${bestScore}%` : '--'} • Điểm đạt: ${passingScore}%`
                : `${attempts.length} attempts • Best score: ${bestScore > 0 ? `${bestScore}%` : '--'} • Passing score: ${passingScore}%`}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowHistory(true)}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-border/90 bg-card px-4 text-xs font-bold text-text-primary shadow-2xs transition hover:bg-surface-subtle cursor-pointer"
        >
          <History size={14} />
          {isVi ? 'Xem lịch sử' : 'View history'}
        </button>
      </section>

      <TestRunnerNextCourses
        isPassed={isPassed}
        passingScore={passingScore}
        testType={testType}
        recommendedNextCourses={recommended?.recommendations || []}
        onNavigateCourse={(slugOrId) => navigate(slugOrId.startsWith('/') ? slugOrId : `/course/${slugOrId}`)}
        onBackToLessons={() => navigate(`/course/${courseId}`)}
        onRetry={() => navigate(retryUrl)}
      />

      <TestRunnerSkillReview
        mistakes={mistakes}
        scores={skillScores}
        targetScore={passingScore}
        onPractice={(item) => navigate(courseSkillPracticeUrl(item))}
      />

      <TestRunnerHistoryModal
        isOpen={showHistory}
        testTitle={testTitle}
        attemptsList={attempts}
        bestScore={bestScore}
        passingScore={passingScore}
        totalQuestionsCount={totalQuestions}
        onClose={() => setShowHistory(false)}
      />
    </div>
  )
}
