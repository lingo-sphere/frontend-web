// Trang làm bài thi khóa học toàn màn hình.
'use client'

import { useCallback, useMemo, Suspense, useEffect, useState } from 'react'
import { useParams, useSearchParams, useNavigate } from '@/lib/navigation'
import { mapCourseDataToWorkspace } from '@/features/courses/helpers/course.workspace.adapter'
import {
  filterModuleAttemptsByType,
  resolveCourseTestDurationMinutes,
  resolveModuleHighestScore,
} from '@/features/courses/lib/course-test-sync'
import { CourseTestRunnerWorkspace } from '@/features/courses/components/course.test.runner.workspace'
import { CourseExamLoadingState } from '@/features/courses/components/course.exam.loading.state'
import type { Course, Chapter } from '@/features/courses/types/course'
import type { TestAttemptItem } from '@/features/courses/types/test.runner.types'
import { Button } from '@/components/button'
import { AlertCircle, ArrowLeft, Lock } from 'lucide-react'
import { extractCourseId, buildCourseUrl } from '@/features/courses/lib/course.url'
import { getQueryClient } from '@/config/query.config'
import { progressKeys } from '@/features/progress/keys/progress.keys'
import { courseKeys } from '@/features/courses/keys/course.keys'
import {
  useCourseDetailQuery,
  useCourseEnrollmentStatusQuery,
  useCourseProgressQuery,
} from '@/features/courses/hooks/use.courses.query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { toast } from '@/store/toast.store'
import { useLanguage } from '@/hooks/use.language'

function CourseExamContent() {
  const { isVietnamese: isVi } = useLanguage()
  const params = useParams<{ courseId: string }>()
  const searchParams = useSearchParams()
  const navigate = useNavigate()

  const rawParam = params?.courseId || ''
  const courseId = useMemo(() => extractCourseId(rawParam), [rawParam])
  const testType = (searchParams.get('type') || 'final-test') as
    | 'challenge'
    | 'exercise'
    | 'post-mini'
    | 'final-test'
  const chapterId = searchParams.get('chapterId') || searchParams.get('moduleId')
  const isRetry = searchParams.get('retry') === 'true'
  // start=1: học viên đã xác nhận ở trang học. Đọc một lần rồi xóa khỏi URL để F5 không tự vào bài lại.
  const [autoStart] = useState(() => searchParams.get('start') === '1')
  useEffect(() => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    if (url.searchParams.has('start')) {
      url.searchParams.delete('start')
      window.history.replaceState(window.history.state, '', url.toString())
    }
  }, [])

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const isAuthLoading = useAuthStore((s) => s.isLoading)

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      if (useAuthStore.getState().isKickedOut) return
      toast.warning(
        isVi
          ? 'Vui lòng đăng nhập để tham gia làm bài thi khóa học'
          : 'Please sign in to take this course exam'
      )
      navigate(`/login?returnUrl=/course/${rawParam}/exam`)
    }
  }, [isAuthLoading, isAuthenticated, rawParam, navigate, isVi])

  const { data: fetchedCourse, isLoading: isCourseLoading } = useCourseDetailQuery(courseId, Boolean(courseId))
  const { data: enrollmentRes, isLoading: isEnrollmentLoading } = useCourseEnrollmentStatusQuery(courseId, Boolean(courseId && isAuthenticated))
  const isEnrolled = Boolean(enrollmentRes?.is_enrolled)
  const { data: progressRes } = useCourseProgressQuery(courseId, Boolean(courseId && isAuthenticated && isEnrolled))

  const isLoading = isAuthLoading || isCourseLoading || isEnrollmentLoading

  const course: Course | null = useMemo(() => {
    if (!fetchedCourse || !courseId) return null
    return mapCourseDataToWorkspace(
      courseId,
      fetchedCourse,
      isEnrolled,
      progressRes || null,
      null,
      null,
      null
    )
  }, [courseId, fetchedCourse, isEnrolled, progressRes])

  const progressDetail = progressRes

  const handleBackToCourse = useCallback(() => {
    if (course) {
      navigate(buildCourseUrl(course))
    } else {
      navigate(`/course/${courseId}`)
    }
  }, [navigate, course, courseId])

  if (isLoading) {
    return <CourseExamLoadingState onBack={handleBackToCourse} />
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-surface-secondary text-text-primary flex flex-col items-center justify-center p-6 antialiased">
        <div className="w-full max-w-md p-8 bg-surface rounded-3xl border border-border shadow-xl text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center">
            <AlertCircle size={28} />
          </div>
          <h2 className="text-xl font-bold text-text-primary">
            {isVi ? 'Không thể mở bài thi' : 'Unable to open exam'}
          </h2>
          <p className="text-sm text-text-secondary leading-relaxed">
            {isVi
              ? 'Dữ liệu khóa học chưa sẵn sàng để làm bài thi.'
              : 'Course data is not ready for this exam yet.'}
          </p>
          <div className="pt-2">
            <Button
              onClick={handleBackToCourse}
              className="w-full bg-primary text-white font-bold rounded-xl gap-2 cursor-pointer shadow-md"
            >
              <ArrowLeft size={16} />
              <span>{isVi ? 'Quay lại khóa học' : 'Back to course'}</span>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const hasAccess = isAuthenticated && isEnrolled

  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-surface-secondary text-text-primary flex flex-col items-center justify-center p-6 antialiased">
        <div className="w-full max-w-md p-8 bg-surface rounded-3xl border border-border shadow-xl text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <Lock size={28} />
          </div>
          <h2 className="text-xl font-bold text-text-primary">
            {isVi ? 'Khóa học chưa được mở khóa' : 'Course not unlocked'}
          </h2>
          <p className="text-sm text-text-secondary leading-relaxed">
            {isVi
              ? 'Bài thi này chỉ dành cho học viên đã đăng ký hoặc mua khóa học. Vui lòng mở khóa khóa học để tham gia làm bài thi.'
              : 'This exam is only available to enrolled students. Please unlock the course to take the exam.'}
          </p>
          <div className="pt-2">
            <Button
              onClick={handleBackToCourse}
              className="w-full bg-primary text-white font-bold rounded-xl gap-2 cursor-pointer shadow-md"
            >
              <ArrowLeft size={16} />
              <span>{isVi ? 'Quay lại khóa học' : 'Back to course'}</span>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const selectedChapter: Chapter | null =
    testType === 'final-test'
      ? null
      : course.chapters.find(
          (c) => String(c.id) === String(chapterId) || String(c.order) === String(chapterId)
        ) || null

  if (testType !== 'final-test' && !selectedChapter) {
    return (
      <div className="min-h-screen bg-surface-secondary text-text-primary flex flex-col items-center justify-center p-6 antialiased">
        <div className="w-full max-w-md p-8 bg-surface rounded-3xl border border-border shadow-xl text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center">
            <AlertCircle size={28} />
          </div>
          <h2 className="text-xl font-bold text-text-primary">
            {isVi ? 'Không tìm thấy chương học' : 'Chapter not found'}
          </h2>
          <p className="text-sm text-text-secondary leading-relaxed">
            {isVi
              ? 'Chương học hoặc bài kiểm tra yêu cầu không tồn tại trong khóa học này.'
              : 'The requested chapter or assessment does not exist in this course.'}
          </p>
          <div className="pt-2">
            <Button
              onClick={handleBackToCourse}
              className="w-full bg-primary text-white font-bold rounded-xl gap-2 cursor-pointer shadow-md"
            >
              <ArrowLeft size={16} />
              <span>{isVi ? 'Quay lại khóa học' : 'Back to course'}</span>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const activeAssessmentConfig =
    testType === 'final-test'
      ? course.assessment_config
      : selectedChapter?.assessment_config

  const durationMins = resolveCourseTestDurationMinutes({
    testType,
    assessmentConfig: activeAssessmentConfig,
    finalTestDurationMinutes: course.final_test_duration_minutes,
    challengeDurationMinutes: selectedChapter?.challenge_duration_minutes,
  })

  const rawProgress = progressDetail as
    | {
        course_progress?: { final_test_score?: number; final_test_attempts?: TestAttemptItem[] }
        modules_progress?: Array<{
          module_id: string
          order_index?: number
          challenge_score?: number
          post_mini_score?: number
          attempts?: TestAttemptItem[]
        }>
      }
    | undefined

  const matchedModuleProgress =
    testType === 'final-test'
      ? undefined
      : rawProgress?.modules_progress?.find(
          (m) =>
            String(m.module_id) === String(selectedChapter?.id) ||
            Number(m.order_index) === Number(selectedChapter?.order)
        )

  const previousAttempts =
    testType === 'final-test'
      ? rawProgress?.course_progress?.final_test_attempts || []
      : filterModuleAttemptsByType(matchedModuleProgress?.attempts, testType)

  const highestScore =
    testType === 'final-test'
      ? rawProgress?.course_progress?.final_test_score || 0
      : resolveModuleHighestScore(testType, matchedModuleProgress)

  return (
    <CourseTestRunnerWorkspace
      courseId={courseId}
      courseTitle={course.title}
      courseTargetScore={course.target_score || fetchedCourse?.target_score}
      chapter={selectedChapter}
      testType={testType}
      durationMinutes={durationMins}
      finalTestPassingScore={course.final_test_passing_score}
      assessmentConfig={activeAssessmentConfig}
      isRetry={isRetry}
      autoStart={autoStart}
      finalTestQuestions={course.final_test_questions}
      finalTestAudioUrl={testType === 'final-test' ? course.final_test_audio_url : undefined}
      speakingPrompt={
        testType === 'final-test'
          ? course.final_test_speaking_prompt || selectedChapter?.speaking_prompt
          : selectedChapter?.speaking_prompt
      }
      speakingFileUrl={
        testType === 'final-test'
          ? course.final_test_speaking_file_url || selectedChapter?.speaking_file_url
          : selectedChapter?.speaking_file_url
      }
      writingPrompt={
        testType === 'final-test'
          ? course.final_test_writing_prompt || selectedChapter?.writing_prompt
          : selectedChapter?.writing_prompt
      }
      writingFileUrl={
        testType === 'final-test'
          ? course.final_test_writing_file_url || selectedChapter?.writing_file_url
          : selectedChapter?.writing_file_url
      }
      category={course.category}
      skills={course.skills}
      highestScore={highestScore}
      previousAttempts={previousAttempts}
      onClose={handleBackToCourse}
      onComplete={async () => {
        const qc = getQueryClient()
        qc.invalidateQueries({ queryKey: progressKeys.all })
        qc.invalidateQueries({ queryKey: courseKeys.all })
      }}
    />
  )
}

export default function CourseExamPage() {
  return (
    <Suspense fallback={<CourseExamLoadingState onBack={() => window.history.back()} />}>
      <CourseExamContent />
    </Suspense>
  )
}
