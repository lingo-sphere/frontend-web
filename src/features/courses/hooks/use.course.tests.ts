// Hook quản lý trạng thái mở modal kiểm tra và cập nhật tiến độ điểm số bài thi trong khóa học.

import { useState, useMemo, type Dispatch, type SetStateAction } from 'react'
import { useNavigate } from '@/lib/navigation'
import { toast } from '@/store/toast.store'
import type {
  Course,
  Chapter,
  CourseProgressDetailInfo,
  FinalTestAttemptItem,
  ModuleAttemptItem,
  ModuleProgressInfo,
} from '@/features/courses/types/course'
import { tUi } from '@/i18n/ui.text'

export type { FinalTestAttemptItem }
export type CourseProgressDetailData = CourseProgressDetailInfo

interface ActiveTestModalState {
  isOpen: boolean
  chapter: Chapter | null
  testType: 'challenge' | 'exercise' | 'post-mini' | 'final-test'
}

export interface PendingTestStart {
  chapter: Chapter | null
  testType: 'challenge' | 'exercise' | 'post-mini' | 'final-test'
  url: string
}

interface UseCourseTestsParams {
  courseId?: string
  isEnrolled: boolean
  progressDetail: CourseProgressDetailData | null
  setProgressDetail: Dispatch<SetStateAction<CourseProgressDetailData | null>>
  setCourse: Dispatch<SetStateAction<Course | null>>
}

export function useCourseTests({
  courseId,
  isEnrolled,
  progressDetail,
  setProgressDetail,
  setCourse,
}: UseCourseTestsParams) {
  const navigate = useNavigate()
  const [activeTestModal, setActiveTestModal] = useState<ActiveTestModalState>({
    isOpen: false,
    chapter: null,
    testType: 'challenge',
  })
  const [pendingTestStart, setPendingTestStart] = useState<PendingTestStart | null>(null)

  const confirmPendingTestStart = () => {
    if (!pendingTestStart) return
    const { url } = pendingTestStart
    setPendingTestStart(null)
    navigate(url)
  }

  const cancelPendingTestStart = () => setPendingTestStart(null)

  const handleTakeTest = (
    chapter: Chapter | null,
    testType: 'challenge' | 'exercise' | 'post-mini' | 'final-test',
    isRetry?: boolean
  ) => {
    if (!isEnrolled) {
      toast.warning(
        tUi('Vui lòng mua khóa học hoặc nâng cấp gói thành viên để làm bài kiểm tra và đề thi này!'),
        tUi('Yêu cầu mở khóa')
      )
      return
    }

    let retryFlag = isRetry
    if (retryFlag === undefined) {
      if (testType === 'final-test') {
        const hasAttempts =
          Array.isArray(progressDetail?.course_progress?.final_test_attempts) &&
          progressDetail.course_progress.final_test_attempts.length > 0
        const hasScore =
          progressDetail?.course_progress?.final_test_score !== undefined &&
          progressDetail.course_progress.final_test_score !== null
        retryFlag = hasAttempts || hasScore
      } else if (chapter?.id) {
        const mod = progressDetail?.modules_progress?.find(
          (m) =>
            m.module_id === chapter.id ||
            String(m.module_id) === String(chapter.id) ||
            Number(m.order_index) === Number(chapter.order)
        )
        const hasAttempts = Array.isArray(mod?.attempts) && mod.attempts.length > 0
        const hasScore = mod?.challenge_score !== undefined && mod.challenge_score !== null
        retryFlag = hasAttempts || hasScore
      }
    }

    const targetCourseId = courseId || chapter?.courseId || chapter?.course_id
    if (targetCourseId) {
      const chapterParam = chapter?.id ? `&chapterId=${chapter.id}` : ''
      const retryParam = retryFlag ? '&retry=true' : ''
      // Hỏi xác nhận ngay tại trang học; chỉ chuyển trang khi học viên bấm "Bắt đầu"
      setPendingTestStart({
        chapter,
        testType,
        url: `/course/${targetCourseId}/exam?type=${testType}${chapterParam}${retryParam}&start=1`,
      })
      return
    }

    setActiveTestModal({
      isOpen: true,
      chapter,
      testType,
    })
  }

  const handleTestComplete = async (score: number, isPassed: boolean) => {
    if (activeTestModal.testType === 'final-test') {
      setProgressDetail((prev) => {
        const currentFinalAttempts = Array.isArray(prev?.course_progress?.final_test_attempts)
          ? [...prev.course_progress.final_test_attempts]
          : []
        const newAttempt: FinalTestAttemptItem = {
          attempt_id: `att_${Date.now()}`,
          score,
          is_passed: isPassed,
          submitted_at: new Date(),
        }
        return {
          ...(prev || {}),
          course_progress: {
            ...(prev?.course_progress || {}),
            final_test_score: Math.max(prev?.course_progress?.final_test_score || 0, score),
            final_test_attempts: [newAttempt, ...currentFinalAttempts],
          },
        }
      })
    }

    if (activeTestModal.chapter) {
      const finishedChId = activeTestModal.chapter.id
      const finishedChOrder = Number(activeTestModal.chapter.order || 1)
      setProgressDetail((prev) => {
        const existingMods = Array.isArray(prev?.modules_progress) ? [...prev.modules_progress] : []
        const modIdx = existingMods.findIndex(
          (m) =>
            m.module_id === finishedChId ||
            String(m.module_id) === String(finishedChId) ||
            Number(m.order_index) === finishedChOrder
        )
        const prevMod = modIdx >= 0 ? existingMods[modIdx] : null
        const currentAttempts = Array.isArray(prevMod?.attempts) ? [...prevMod.attempts] : []
        const newAttempt: ModuleAttemptItem = {
          attempt_id: `att_${Date.now()}`,
          test_type: activeTestModal.testType,
          score,
          is_passed: isPassed,
          submitted_at: new Date(),
        }
        const updatedMod: ModuleProgressInfo = {
          module_id: finishedChId,
          order_index: finishedChOrder,
          status: isPassed ? 'COMPLETED' : prevMod?.status || 'IN_PROGRESS',
          attempts: [newAttempt, ...currentAttempts],
          challenge_score: Math.max(prevMod?.challenge_score || 0, score),
          is_passed_by_challenge: isPassed || Boolean(prevMod?.is_passed_by_challenge),
          challenge_taken: true,
          next_chapter_unlocked_at: prevMod?.next_chapter_unlocked_at || (isPassed ? new Date().toISOString() : undefined),
        }
        if (modIdx >= 0) {
          existingMods[modIdx] = { ...existingMods[modIdx], ...updatedMod }
        } else {
          existingMods.push(updatedMod)
        }

        if (isPassed) {
          const nextOrder = finishedChOrder + 1
          const nextModIdx = existingMods.findIndex((m) => Number(m.order_index) === nextOrder)
          if (nextModIdx >= 0) {
            existingMods[nextModIdx] = {
              ...existingMods[nextModIdx],
              status: 'IN_PROGRESS',
            }
          }
        }

        return {
          ...(prev || {}),
          modules_progress: existingMods,
        }
      })
      setCourse((prev) => {
        if (!prev) return null
        const nextChapters = prev.chapters.map((ch) =>
          ch.id === finishedChId || String(ch.id) === String(finishedChId) || Number(ch.order) === finishedChOrder
            ? { ...ch, status: (isPassed ? 'completed' : ch.status || 'in-progress') as Chapter['status'] }
            : ch
        )
        return { ...prev, chapters: nextChapters }
      })
    }
  }

  const currentTestModalData = useMemo(() => {
    if (activeTestModal.testType === 'final-test') {
      const finalAttempts = progressDetail?.course_progress?.final_test_attempts || []
      const finalBest = progressDetail?.course_progress?.final_test_score || 0
      return {
        attempts: finalAttempts,
        highestScore: finalBest,
      }
    }
    if (activeTestModal.chapter) {
      const mod = progressDetail?.modules_progress?.find(
        (m) =>
          m.module_id === activeTestModal.chapter?.id ||
          String(m.module_id) === String(activeTestModal.chapter?.id) ||
          Number(m.order_index) === Number(activeTestModal.chapter?.order)
      )
      const attempts = mod?.attempts || []
      const highestScore = mod?.challenge_score ?? mod?.post_mini_score ?? 0
      return {
        attempts,
        highestScore,
      }
    }
    return { attempts: [], highestScore: 0 }
  }, [activeTestModal, progressDetail])

  return {
    activeTestModal,
    setActiveTestModal,
    handleTakeTest,
    handleTestComplete,
    currentTestModalData,
    pendingTestStart,
    confirmPendingTestStart,
    cancelPendingTestStart,
  }
}
