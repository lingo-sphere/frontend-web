// Không gian làm bài thi khóa học đồng bộ giao diện bài thi đầu vào TOEIC và chặn mở đề trước khi xác nhận.
'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Loader2,
  Lock,
  Mic,
  PenTool,
  Send,
} from 'lucide-react'
import { Button } from '@/components/button'
import { useNavigate } from '@/lib/navigation'
import { toast } from '@/store/toast.store'
import { type SpeakingSubmissionResponse } from '@/features/courses/services/course.service'
import {
  mapCourseQuestionsToToeic,
  mapSelectedAnswersToToeic,
} from '@/features/courses/helpers/course.test.toeic.adapter'
import { resolveMediaUrl } from '@/utils/media.utils'
import type { Chapter, CourseAssessmentConfig } from '@/features/courses/types/course'
import { ToeicExamHeader } from '@/features/toeic/components/toeic.exam.header'
import { ToeicQuestionCard } from '@/features/toeic/components/toeic.question.card'
import { ToeicQuestionNav } from '@/features/toeic/components/toeic.question.nav'
import { PART_TIMINGS, PART_TIPS } from '@/features/toeic/components/toeic.constants'
import { TestRunnerAudioPlayer } from '@/features/courses/components/test.runner.audio.player'
import {
  TestRunnerSpeakingSection,
  type CourseSpeakingSubmitHandle,
} from '@/features/courses/components/test.runner.speaking.section'
import {
  TestRunnerWritingSection,
  type CourseWritingSubmitHandle,
} from '@/features/courses/components/test.runner.writing.section'
import { CourseGradingPendingStatus } from '@/features/courses/components/course.grading.pending.status'
import {
  TestRunnerExitConfirmModal,
  TestRunnerStartConfirmModal,
  TestRunnerSubmitConfirmModal,
} from '@/features/courses/components/test.runner.confirm.modal'
import { CourseExamLoadingState } from '@/features/courses/components/course.exam.loading.state'
import { useCourseTestRunner } from '@/features/courses/hooks/use.course.test.runner'
import type {
  CourseTestQuestion,
  TestAttemptItem,
} from '@/features/courses/types/test.runner.types'
import { ViewportOverlay } from '@/components/viewport.overlay'

export type { CourseTestQuestion, TestAttemptItem }

export interface CourseTestRunnerWorkspaceProps {
  courseId: string
  courseTitle?: string
  chapter: Chapter | null
  testType: 'challenge' | 'exercise' | 'post-mini' | 'final-test'
  durationMinutes?: number
  finalTestPassingScore?: number
  assessmentConfig?: CourseAssessmentConfig
  isRetry?: boolean
  /** Đã xác nhận bắt đầu ở trang học -> vào bài luôn, không hỏi lại */
  autoStart?: boolean
  finalTestQuestions?: CourseTestQuestion[]
  finalTestAudioUrl?: string
  speakingPrompt?: string
  speakingFileUrl?: string
  writingPrompt?: string
  writingFileUrl?: string
  category?: string
  skills?: string[]
  highestScore?: number
  previousAttempts?: TestAttemptItem[]
  courseTargetScore?: number
  onClose: () => void
  onComplete?: (score: number, isPassed: boolean, resultData?: unknown) => void
}

const getCourseStageStorageKey = (sessionId: string | null) =>
  sessionId ? `course-stage:${sessionId}` : null

const readPersistedCourseStage = (sessionId: string | null): number => {
  if (typeof window === 'undefined') return 0
  const key = getCourseStageStorageKey(sessionId)
  if (!key) return 0
  try {
    const raw = window.localStorage.getItem(key)
    const parsed = raw !== null ? Number.parseInt(raw, 10) : 0
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
  } catch {
    return 0
  }
}

const writePersistedCourseStage = (sessionId: string | null, stageIndex: number) => {
  if (typeof window === 'undefined') return
  const key = getCourseStageStorageKey(sessionId)
  if (!key) return
  try {
    const current = readPersistedCourseStage(sessionId)
    window.localStorage.setItem(key, String(Math.max(current, Math.max(0, stageIndex))))
  } catch {}
}

const clearPersistedCourseStage = (sessionId: string | null) => {
  if (typeof window === 'undefined') return
  const key = getCourseStageStorageKey(sessionId)
  if (!key) return
  try {
    window.localStorage.removeItem(key)
  } catch {}
}

export function CourseTestRunnerWorkspace({
  courseId,
  courseTitle,
  chapter,
  testType,
  durationMinutes,
  finalTestPassingScore,
  assessmentConfig,
  isRetry,
  autoStart = false,
  finalTestQuestions,
  finalTestAudioUrl,
  speakingPrompt,
  speakingFileUrl,
  writingPrompt,
  writingFileUrl,
  category,
  skills,
  highestScore = 0,
  previousAttempts = [],
  onClose,
  onComplete,
}: CourseTestRunnerWorkspaceProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'
  const navigate = useNavigate()

  const [hasStarted, setHasStarted] = useState(autoStart)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [flaggedQuestions, setFlaggedQuestions] = useState<number[]>([])
  const [isExiting, setIsExiting] = useState(false)
  const [activeStageIndex, setActiveStageIndex] = useState(0)
  const [showStageIntro, setShowStageIntro] = useState(false)
  const [pendingNextStageIndex, setPendingNextStageIndex] = useState<number | null>(null)
  const workspaceMountedRef = useRef(true)

  useEffect(() => {
    workspaceMountedRef.current = true
    return () => {
      workspaceMountedRef.current = false
    }
  }, [])
  const [isAdvancingStage, setIsAdvancingStage] = useState(false)
  const smartResumedSessionRef = useRef<string | null>(null)
  const [skillDraftReadyState, setSkillDraftReadyState] = useState<{
    sessionId: string | null
    SPEAKING: Record<number, boolean>
    WRITING: Record<number, boolean>
  }>({ sessionId: null, SPEAKING: {}, WRITING: {} })
  const skillHandleMapRef = useRef<
    Map<string, CourseSpeakingSubmitHandle | CourseWritingSubmitHandle>
  >(new Map())
  const registerSkillHandle = useCallback(
    (
      skill: 'SPEAKING' | 'WRITING',
      index: number,
      handle: CourseSpeakingSubmitHandle | CourseWritingSubmitHandle | null,
    ) => {
      const k = `${skill}:${index}`
      if (handle) {
        skillHandleMapRef.current.set(k, handle)
      } else {
        skillHandleMapRef.current.delete(k)
      }
    },
    [],
  )
  const submitAllPendingSkillDrafts = useCallback(async () => {
    const pendingHandles = Array.from(skillHandleMapRef.current.values()).filter((handle) =>
      handle.hasDraft(),
    )
    if (pendingHandles.length === 0) return []
    const results = await Promise.all(
      pendingHandles.map((handle) => handle.submit({ silent: true })),
    )
    const succeeded = results.filter((res): res is SpeakingSubmissionResponse => Boolean(res))
    if (succeeded.length < pendingHandles.length) {
      throw new Error('Một số câu Nói/Viết chưa nộp được. Vui lòng thử lại.')
    }
    return succeeded
  }, [])

  const {
    sessionId,
    isStartingSession,
    sessionInitDone,
    sessionStartError,
    effectiveDurationMinutes,
    skillSubmissions,
    setSkillSubmissions,
    awaitingGrading,
    skillScores,
    missingSkills,
    skillProfiles,
    is4Skills,
    hasSpeakingPrompt,
    hasWritingPrompt,
    speakingTasks,
    writingTasks,
    effectiveSpeakingPrompt,
    effectiveSpeakingFileUrl,
    effectiveWritingPrompt,
    effectiveWritingFileUrl,
    activeSection,
    setActiveSection,
    selectedAnswers,
    isSubmitted,
    scoreResult,
    resultAttemptId,
    isSaving,
    showExitConfirm,
    setShowExitConfirm,
    showSubmitConfirm,
    setShowSubmitConfirm,
    rawQuestions,
    testAudioUrl,
    passingScore,
    testTitle,
    timeLeft,
    formatTime,
    handleSelectOption,
    flushMcqAnswersNow,
    handleSubmitTest,
  } = useCourseTestRunner({
    isOpen: hasStarted,
    courseId,
    chapter,
    testType,
    durationMinutes,
    finalTestPassingScore,
    assessmentConfig,
    isRetry,
    finalTestQuestions,
    finalTestAudioUrl,
    speakingPrompt,
    speakingFileUrl,
    writingPrompt,
    writingFileUrl,
    category,
    skills,
    highestScore,
    previousAttempts,
    onBeforeSubmitSkills: submitAllPendingSkillDrafts,
    onComplete,
  })

  type ExamStage = 'QUIZ' | 'SPEAKING' | 'WRITING'

  const stages = useMemo<ExamStage[]>(() => {
    const ordered: ExamStage[] = []
    if (rawQuestions.length > 0) ordered.push('QUIZ')
    if (hasSpeakingPrompt) ordered.push('SPEAKING')
    if (hasWritingPrompt) ordered.push('WRITING')
    return ordered
  }, [rawQuestions.length, hasSpeakingPrompt, hasWritingPrompt])

  const isSequentialMultiStage = is4Skills && stages.length > 1
  const clampedStageIndex =
    stages.length > 0 ? Math.min(activeStageIndex, stages.length - 1) : 0
  const activeStage: ExamStage = stages[clampedStageIndex] || 'QUIZ'
  const nextStage: ExamStage | null =
    clampedStageIndex + 1 < stages.length ? stages[clampedStageIndex + 1] : null
  const isLastStage = !nextStage

  // Đề có thể có nhiều câu Speaking/Writing: mỗi câu là một bài nộp riêng (task_index).
  const findTaskSubmission = (skill: 'SPEAKING' | 'WRITING', taskIndex: number) =>
    skillSubmissions.find((item) => item.skill === skill && (item.task_index ?? 0) === taskIndex)
  const summarySubmission = (skill: 'SPEAKING' | 'WRITING') => {
    const rows = skillSubmissions.filter((item) => item.skill === skill)
    return rows.find((item) => !['AI_GRADED', 'TEACHER_REVIEWED'].includes(item.status)) || rows[0]
  }
  const speakingTaskTotal = Math.max(1, speakingTasks.length)
  const writingTaskTotal = Math.max(1, writingTasks.length)
  const speakingSubmittedCount = new Set(
    skillSubmissions.filter((item) => item.skill === 'SPEAKING').map((item) => item.task_index ?? 0),
  ).size
  const writingSubmittedCount = new Set(
    skillSubmissions.filter((item) => item.skill === 'WRITING').map((item) => item.task_index ?? 0),
  ).size
  const speakingSubmission = summarySubmission('SPEAKING')
  const writingSubmission = summarySubmission('WRITING')
  const speakingSubmitted = speakingSubmittedCount >= speakingTaskTotal
  const writingSubmitted = writingSubmittedCount >= writingTaskTotal
  const skillDraftReady =
    skillDraftReadyState.sessionId === sessionId
      ? skillDraftReadyState
      : { SPEAKING: {} as Record<number, boolean>, WRITING: {} as Record<number, boolean> }
  const setTaskDraftReady = useCallback(
    (skill: 'SPEAKING' | 'WRITING', index: number, ready: boolean) => {
      setSkillDraftReadyState((prev) => {
        const base =
          prev.sessionId === sessionId
            ? prev
            : { sessionId, SPEAKING: {}, WRITING: {} }
        if (Boolean(base[skill][index]) === ready) return base
        return {
          ...base,
          [skill]: { ...base[skill], [index]: ready },
        }
      })
    },
    [sessionId],
  )
  const isSkillTaskReady = (skill: 'SPEAKING' | 'WRITING', index: number) =>
    Boolean(findTaskSubmission(skill, index) || skillDraftReady[skill][index])
  const speakingReadyCount = Array.from({ length: speakingTaskTotal }, (_, i) => i).filter((i) =>
    isSkillTaskReady('SPEAKING', i),
  ).length
  const writingReadyCount = Array.from({ length: writingTaskTotal }, (_, i) => i).filter((i) =>
    isSkillTaskReady('WRITING', i),
  ).length
  const speakingReady = speakingReadyCount >= speakingTaskTotal
  const writingReady = writingReadyCount >= writingTaskTotal
  const [activeSpeakingTask, setActiveSpeakingTask] = useState(0)
  const [activeWritingTask, setActiveWritingTask] = useState(0)

  const upsertSkillResult = (skill: 'SPEAKING' | 'WRITING', taskIndex: number, result: SpeakingSubmissionResponse) =>
    setSkillSubmissions((previous) => [
      ...previous.filter((item) => !(item.skill === skill && (item.task_index ?? 0) === taskIndex)),
      { ...result, task_index: result.task_index ?? taskIndex },
    ])
  const mcqAnsweredCount = Object.keys(selectedAnswers).length
  const mcqUnansweredCount = Math.max(0, rawQuestions.length - mcqAnsweredCount)

  const getStageName = (stage: ExamStage) => {
    if (stage === 'QUIZ') return 'Trắc nghiệm (L&R)'
    if (stage === 'SPEAKING') return 'Speaking'
    return 'Writing'
  }

  const getSubmissionStatusLabel = (submission?: {
    status: string
    final_score?: number | null
    ai_score?: number | null
  }) => {
    if (!submission) return 'Chưa nộp'
    if (['AI_GRADED', 'TEACHER_REVIEWED'].includes(submission.status)) {
      const score = submission.final_score ?? submission.ai_score
      return typeof score === 'number' ? `Đã chấm (${score}/100)` : 'Đã chấm'
    }
    if (['PENDING', 'PROCESSING', 'GRADING_FAILED', 'REVIEW_REQUIRED', 'WAITING_TEACHER'].includes(submission.status)) return 'AI đang chấm'
    if (
      ['TEACHER_GRADING'].includes(
        submission.status,
      )
    ) {
      return 'Chờ giáo viên'
    }
    return 'Cần thử chấm lại'
  }

  useEffect(() => {
    if (activeSection !== activeStage) {
      setActiveSection(activeStage)
    }
  }, [activeStage, activeSection, setActiveSection])

  // Smart Resume when session init loads server skillSubmissions / awaitingGrading
  useEffect(() => {
    if (!sessionInitDone || !sessionId || stages.length === 0) return
    if (smartResumedSessionRef.current === sessionId) return
    smartResumedSessionRef.current = sessionId

    let inferredStageIndex = 0
    if (awaitingGrading) {
      inferredStageIndex = stages.length - 1
    } else if (speakingSubmitted && writingSubmitted) {
      inferredStageIndex = stages.length - 1
    } else if (speakingSubmitted && hasWritingPrompt && !writingSubmitted) {
      const writingIdx = stages.indexOf('WRITING')
      inferredStageIndex = writingIdx >= 0 ? writingIdx : 0
    } else if (speakingSubmitted && !hasWritingPrompt) {
      const speakingIdx = stages.indexOf('SPEAKING')
      inferredStageIndex = speakingIdx >= 0 ? speakingIdx : 0
    } else if (writingSubmitted && !hasSpeakingPrompt) {
      const writingIdx = stages.indexOf('WRITING')
      inferredStageIndex = writingIdx >= 0 ? writingIdx : 0
    }

    const persistedStageIndex = readPersistedCourseStage(sessionId)
    const resolvedStageIndex = Math.min(
      Math.max(persistedStageIndex, inferredStageIndex),
      stages.length - 1,
    )
    setActiveStageIndex(resolvedStageIndex)
    if (resolvedStageIndex > 0) {
      writePersistedCourseStage(sessionId, resolvedStageIndex)
    }
    setShowStageIntro(
      resolvedStageIndex === 0 &&
        stages[0] === 'SPEAKING' &&
        !speakingSubmitted &&
        !awaitingGrading,
    )
  }, [
    sessionInitDone,
    sessionId,
    stages,
    awaitingGrading,
    speakingSubmitted,
    writingSubmitted,
    hasSpeakingPrompt,
    hasWritingPrompt,
  ])

  useEffect(() => {
    if (!sessionInitDone || !sessionId || isSubmitted || stages.length === 0) return
    if (smartResumedSessionRef.current !== sessionId) return
    if (clampedStageIndex > 0) {
      writePersistedCourseStage(sessionId, clampedStageIndex)
    }
  }, [sessionInitDone, sessionId, isSubmitted, stages.length, clampedStageIndex])

  useEffect(() => {
    if (isSubmitted && sessionId) {
      clearPersistedCourseStage(sessionId)
    }
  }, [isSubmitted, sessionId])

  const toeicQuestions = useMemo(
    () => mapCourseQuestionsToToeic(rawQuestions),
    [rawQuestions],
  )
  const toeicAnswers = useMemo(
    () => mapSelectedAnswersToToeic(selectedAnswers),
    [selectedAnswers],
  )

  const answeredCount =
    Object.keys(selectedAnswers).length + skillSubmissions.length

  const safeQuestionIndex =
    toeicQuestions.length > 0
      ? Math.min(currentQuestionIndex, toeicQuestions.length - 1)
      : 0

  const handleGoToQuestion = (index: number) => {
    if (index < 0 || index >= toeicQuestions.length) return
    setCurrentQuestionIndex(index)
  }

  const handleToggleFlag = (questionNumber: number) => {
    setFlaggedQuestions((prev) =>
      prev.includes(questionNumber)
        ? prev.filter((item) => item !== questionNumber)
        : [...prev, questionNumber],
    )
  }

  const handleRequestAdvanceStage = () => {
    if (!nextStage || awaitingGrading) return
    if (activeStage === 'SPEAKING' && !speakingReady) {
      toast.info(
        speakingTaskTotal > 1
          ? `Vui lòng ghi âm đủ ${speakingReadyCount}/${speakingTaskTotal} câu Speaking trước khi chuyển sang phần ${getStageName(nextStage)}.`
          : `Vui lòng ghi âm bài Speaking trước khi chuyển sang phần ${getStageName(nextStage)}.`,
      )
      return
    }
    if (activeStage === 'WRITING' && !writingReady) {
      toast.info(
        writingTaskTotal > 1
          ? `Vui lòng soạn đủ ${writingReadyCount}/${writingTaskTotal} câu Writing trước khi chuyển sang phần ${getStageName(nextStage)}.`
          : `Vui lòng hoàn thành bài Writing trước khi chuyển sang phần ${getStageName(nextStage)}.`,
      )
      return
    }
    setPendingNextStageIndex(clampedStageIndex + 1)
  }

  const handleConfirmAdvanceStage = async () => {
    if (pendingNextStageIndex === null || isAdvancingStage) return
    const targetIndex = pendingNextStageIndex
    setIsAdvancingStage(true)
    try {
      if (activeStage === 'QUIZ') {
        await flushMcqAnswersNow()
      }
      setPendingNextStageIndex(null)
      setActiveStageIndex(targetIndex)
      writePersistedCourseStage(sessionId, targetIndex)
      setShowStageIntro(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setIsAdvancingStage(false)
    }
  }

  const activeSkillSubmitted =
    activeStage === 'SPEAKING'
      ? speakingReady
      : activeStage === 'WRITING'
        ? writingReady
        : true

  const handleHeaderSubmitClick = () => {
    if (awaitingGrading) {
      return
    }
    if (isSequentialMultiStage && !isLastStage && nextStage) {
      handleRequestAdvanceStage()
      return
    }
    if (isSequentialMultiStage && isLastStage && !activeSkillSubmitted) {
      toast.info(
        `Vui lòng hoàn thành phần ${getStageName(activeStage)} trước khi nộp toàn bộ bài kiểm tra.`,
      )
      return
    }
    setShowSubmitConfirm(true)
  }

  const handleBackgroundExitToCourse = () => {
    clearPersistedCourseStage(sessionId)
    toast.info(
      isVietnamese
        ? 'Bài kiểm tra đang được chấm ở chế độ nền. Bạn có thể tiếp tục học; hệ thống sẽ gửi thông báo khi có đủ điểm.'
        : 'Your test is being graded in the background. You can keep studying and we will notify you once all scores are ready.'
    )
    onClose()
  }

  const handleConfirmExit = async () => {
    if (isExiting) return
    if (awaitingGrading) {
      setShowExitConfirm(false)
      handleBackgroundExitToCourse()
      return
    }
    setIsExiting(true)
    try {
      await handleSubmitTest(false, true)
      clearPersistedCourseStage(sessionId)
      if (!workspaceMountedRef.current) return
      setShowExitConfirm(false)
      onClose()
    } catch {
      if (workspaceMountedRef.current) setIsExiting(false)
    }
  }

  // Nộp bài xong (kể cả khi Speaking/Writing đang chờ AI chấm) thì mở thẳng trang Lịch sử bài làm để xem đầy đủ 4 kỹ năng
  useEffect(() => {
    if (!isSubmitted || !resultAttemptId || (!scoreResult && !awaitingGrading)) return
    clearPersistedCourseStage(resultAttemptId)
    const query = new URLSearchParams({
      sourceType: 'COURSE',
      testType,
      courseId,
      title: testTitle,
      submittedAt: new Date().toISOString(),
    })
    if (scoreResult) {
      query.set('score', `${scoreResult.score}%`)
      query.set('scoreVal', String(scoreResult.score))
      query.set('correct', String(scoreResult.correctCount))
      query.set('total', String(scoreResult.totalQuestions))
      query.set('isPassed', String(scoreResult.isPassed))
    } else {
      query.set('score', isVietnamese ? 'Đang chờ chấm' : 'Pending grading')
      query.set('total', String(rawQuestions.length))
    }
    if (testType !== 'final-test' && chapter?.id) query.set('moduleId', chapter.id)
    navigate(`/exam-history/${encodeURIComponent(resultAttemptId)}?${query.toString()}`, { replace: true })
  }, [
    isSubmitted,
    resultAttemptId,
    scoreResult,
    awaitingGrading,
    testType,
    courseId,
    testTitle,
    rawQuestions.length,
    isVietnamese,
    chapter?.id,
    navigate,
  ])

  // Không có lượt thi để xem lại (bài luyện tập): nộp xong quay về khóa học. Thoát giữa chừng thì handleConfirmExit tự đóng.
  useEffect(() => {
    if (!isSubmitted || resultAttemptId || !scoreResult || isExiting) return
    onClose()
  }, [isSubmitted, resultAttemptId, scoreResult, isExiting, onClose])

  const isWaitingSessionInit =
    hasStarted && testType !== 'exercise' && !sessionId && !sessionInitDone

  if (sessionStartError && !sessionId && testType !== 'exercise' && !isSubmitted) {
    return (
      <div className="min-h-screen bg-surface-secondary flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-amber-300/80 dark:border-amber-800/70 bg-card p-7 text-center shadow-lg space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
            <Lock size={26} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-black text-text-primary">
              {isVietnamese ? 'Bài thi chưa sẵn sàng' : 'Assessment not ready'}
            </h2>
            <p className="text-sm leading-relaxed text-text-secondary">
              {sessionStartError}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-primary px-5 text-xs font-bold text-white hover:bg-primary-hover cursor-pointer"
            >
              <ArrowLeft size={14} className="mr-1.5" />
              {isVietnamese ? 'Quay lại khóa học' : 'Back to course'}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (autoStart && hasStarted && isWaitingSessionInit && !isSubmitted) {
    return <CourseExamLoadingState onBack={onClose} />
  }

  if ((!hasStarted || isWaitingSessionInit) && !isSubmitted) {
    return (
      <div className="min-h-screen bg-surface-secondary">
        <TestRunnerStartConfirmModal
          isOpen
          title={testTitle}
          description={
            courseTitle
              ? `${courseTitle} • Điểm đạt yêu cầu: ${passingScore}%`
              : `Điểm đạt yêu cầu: ${passingScore}%`
          }
          durationMinutes={effectiveDurationMinutes}
          totalQuestions={rawQuestions.length}
          is4Skills={is4Skills}
          isLoading={isStartingSession || isWaitingSessionInit}
          skillsText={
            is4Skills
              ? '4 Kỹ năng (Nghe, Đọc, Nói, Viết)'
              : '2 Kỹ năng (Nghe & Đọc)'
          }
          onCancel={onClose}
          onConfirmStart={() => setHasStarted(true)}
        />
      </div>
    )
  }

  if (isSubmitted) {
    return <CourseExamLoadingState onBack={onClose} />
  }

  const currentToeicQuestion = toeicQuestions[safeQuestionIndex]
  const hasExplicitPart =
    typeof currentToeicQuestion?.partNumber === 'number' &&
    currentToeicQuestion.partNumber >= 1 &&
    currentToeicQuestion.partNumber <= 7
  const currentPart = hasExplicitPart
    ? (currentToeicQuestion.partNumber as number)
    : undefined
  const partName = currentPart ? `Part ${currentPart}` : undefined
  const partTip = currentPart ? PART_TIPS[currentPart] : undefined
  const partTiming = currentPart ? PART_TIMINGS[currentPart] : undefined

  const resolvedSharedAudioUrl = testAudioUrl
    ? resolveMediaUrl(testAudioUrl)
    : ''
  const shouldShowSharedAudio = Boolean(
    resolvedSharedAudioUrl &&
      currentToeicQuestion?.skillType !== 'READING' &&
      currentToeicQuestion?.audioMediaId !== resolvedSharedAudioUrl,
  )

  const speakingProfileMeta = skillProfiles.speaking as
    | (NonNullable<typeof skillProfiles.speaking> & {
        prep_time_seconds?: number
        response_time_seconds?: number
      })
    | undefined
  const introPrepSeconds =
    typeof speakingProfileMeta?.prep_time_seconds === 'number' &&
    speakingProfileMeta.prep_time_seconds > 0
      ? Math.round(speakingProfileMeta.prep_time_seconds)
      : 30
  const introResponseSeconds =
    typeof speakingProfileMeta?.response_time_seconds === 'number' &&
    speakingProfileMeta.response_time_seconds > 0
      ? Math.round(speakingProfileMeta.response_time_seconds)
      : 60

  const pendingTargetStage: ExamStage | null =
    pendingNextStageIndex !== null ? stages[pendingNextStageIndex] || null : null

  const headerStageLabel = awaitingGrading
    ? isVietnamese
      ? 'Đang chờ chấm điểm'
      : 'Awaiting Grading'
    : isSequentialMultiStage
      ? `${isVietnamese ? 'Phần' : 'Stage'} ${clampedStageIndex + 1}/${stages.length} · ${getStageName(activeStage)}`
      : undefined

  const headerStagePosition =
    !awaitingGrading && isSequentialMultiStage && !showStageIntro
      ? activeStage === 'QUIZ'
        ? safeQuestionIndex + 1
        : 1
      : undefined

  const headerStageTotal =
    !awaitingGrading && isSequentialMultiStage && !showStageIntro
      ? activeStage === 'QUIZ'
        ? toeicQuestions.length
        : 1
      : undefined

  const headerSubmitLabel =
    awaitingGrading
      ? isVietnamese ? 'Đã nộp bài' : 'Submitted'
      : isSequentialMultiStage && !isLastStage && nextStage
      ? isVietnamese
        ? `Sang ${getStageName(nextStage)}`
        : `Next: ${getStageName(nextStage)}`
      : isVietnamese
        ? 'Nộp bài'
        : 'Submit'

  return (
    <div className="min-h-screen bg-surface-secondary text-text-primary antialiased">
      <ToeicExamHeader
        title={testTitle}
        currentQuestionIndex={safeQuestionIndex}
        totalQuestions={
          awaitingGrading || activeStage === 'QUIZ' ? toeicQuestions.length : 1
        }
        stageLabel={headerStageLabel}
        stagePosition={headerStagePosition}
        stageTotal={headerStageTotal}
        submitLabel={headerSubmitLabel}
        submitDisabled={awaitingGrading || isSaving || isStartingSession || !sessionInitDone}
        timerPaused={awaitingGrading}
        timedMode
        timeRemaining={timeLeft}
        isVietnamese={isVietnamese}
        onBackToModeSelect={() => {
          if (awaitingGrading) {
            handleBackgroundExitToCourse()
            return
          }
          setShowExitConfirm(true)
        }}
        onSubmit={handleHeaderSubmitClick}
      />

      {isSequentialMultiStage && (
        <div className="border-b border-border/80 bg-surface px-4 py-3 shadow-2xs sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav
              aria-label="Tiến trình các phần thi"
              className="flex flex-wrap items-center gap-1.5 sm:gap-2"
            >
              {stages.map((stage, idx) => {
                const isCompleted = awaitingGrading || idx < clampedStageIndex
                const isCurrent = !awaitingGrading && idx === clampedStageIndex
                const isLockedFuture = !awaitingGrading && idx > clampedStageIndex
                const StageIcon =
                  stage === 'QUIZ' ? BookOpen : stage === 'SPEAKING' ? Mic : PenTool
                const liveStatus =
                  stage === 'QUIZ'
                    ? `${mcqAnsweredCount}/${rawQuestions.length} câu`
                    : stage === 'SPEAKING'
                      ? speakingReady
                        ? `${speakingReadyCount}/${speakingTaskTotal} câu`
                        : `${speakingReadyCount}/${speakingTaskTotal}`
                      : writingReady
                        ? `${writingReadyCount}/${writingTaskTotal} câu`
                        : `${writingReadyCount}/${writingTaskTotal}`

                return (
                  <div key={stage} className="flex items-center gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      aria-current={isCurrent ? 'step' : undefined}
                      title={
                        isCompleted
                          ? 'Phần thi đã hoàn thành và khóa'
                          : isLockedFuture
                            ? 'Hoàn thành phần trước để mở khóa'
                            : `Đang thực hiện phần ${getStageName(stage)}`
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                        isCurrent
                          ? 'border-primary bg-primary text-white shadow-xs cursor-default'
                          : isCompleted
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 cursor-not-allowed'
                            : 'border-border bg-surface-subtle text-text-tertiary cursor-not-allowed opacity-80'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 size={14} className="shrink-0" />
                      ) : isLockedFuture ? (
                        <Lock size={13} className="shrink-0" />
                      ) : (
                        <StageIcon size={14} className="shrink-0" />
                      )}
                      <span>
                        {idx + 1}. {getStageName(stage)}
                      </span>
                      {isCurrent && (
                        <span className="ml-0.5 rounded-md bg-white/20 px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums">
                          {liveStatus}
                        </span>
                      )}
                      {isCompleted && (
                        <span className="ml-0.5 text-[10.5px] font-semibold opacity-80">
                          Đã khóa
                        </span>
                      )}
                    </button>
                    {idx < stages.length - 1 && (
                      <ChevronRight
                        size={14}
                        className="shrink-0 text-text-tertiary"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                )
              })}
            </nav>

            {!awaitingGrading && !showStageIntro && (
              <div className="flex items-center gap-2">
                {activeStage === 'QUIZ' && nextStage && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleRequestAdvanceStage}
                    className="gap-1.5 rounded-xl bg-primary text-xs font-bold text-white shadow-xs hover:bg-primary-hover cursor-pointer"
                  >
                    <span>
                      Hoàn thành Trắc nghiệm &amp; sang {getStageName(nextStage)}
                    </span>
                    <ArrowRight size={14} />
                  </Button>
                )}
                {activeStage === 'SPEAKING' && nextStage && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleRequestAdvanceStage}
                    className={`gap-1.5 rounded-xl text-xs font-bold shadow-xs cursor-pointer ${
                      speakingReady
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-surface-subtle text-text-secondary border border-border hover:bg-surface-subtle/80'
                    }`}
                  >
                    <span>
                      Hoàn thành Speaking &amp; sang {getStageName(nextStage)}
                    </span>
                    <ArrowRight size={14} />
                  </Button>
                )}
                {isLastStage && activeSkillSubmitted && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setShowSubmitConfirm(true)}
                    disabled={isSaving}
                    className="gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 cursor-pointer"
                  >
                    <Send size={13} />
                    <span>Hoàn tất &amp; Nộp bài kiểm tra</span>
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {(awaitingGrading || Object.keys(skillScores).length > 0) && (
        <div
          className="mx-4 mt-4 space-y-3 rounded-2xl border border-border bg-surface p-4 sm:p-5 text-sm sm:mx-6 lg:mx-8"
          role="status"
        >
          {awaitingGrading && (
            <>
              <CourseGradingPendingStatus submissions={skillSubmissions} />
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap gap-2">
                  {hasSpeakingPrompt && (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-text-primary">
                      <Mic size={13} className="text-amber-600 dark:text-amber-400" />
                      <span>Speaking:</span>
                      <strong>{getSubmissionStatusLabel(speakingSubmission)}</strong>
                    </span>
                  )}
                  {hasWritingPrompt && (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-text-primary">
                      <PenTool size={13} className="text-indigo-600 dark:text-indigo-400" />
                      <span>Writing:</span>
                      <strong>{getSubmissionStatusLabel(writingSubmission)}</strong>
                    </span>
                  )}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleBackgroundExitToCourse}
                  className="gap-1.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  <ArrowLeft size={14} />
                  <span>
                    {isVietnamese
                      ? 'Quay về khóa học & tiếp tục học'
                      : 'Back to course & continue learning'}
                  </span>
                </Button>
              </div>
              {missingSkills.length > 0 && (
                <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                  Phần chưa có kết quả: {missingSkills.join(', ')}
                </p>
              )}
            </>
          )}
          {Object.keys(skillScores).length > 0 && (
            <div className="flex flex-wrap gap-4">
              {Object.entries(skillScores).map(([skill, score]) => (
                <span key={skill} className="text-xs sm:text-sm">
                  {skill}: <strong>{score}/100</strong>
                </span>
              ))}
            </div>
          )}
          <p className="text-xs text-text-secondary">
            Điểm đánh giá nội bộ khóa học, chưa quy đổi sang điểm TOEIC chính
            thức.
          </p>
        </div>
      )}

      {!awaitingGrading && showStageIntro && activeStage !== 'QUIZ' && (
        <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:py-12">
          <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex items-start gap-4">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                  activeStage === 'SPEAKING'
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                }`}
              >
                {activeStage === 'SPEAKING' ? <Mic size={24} /> : <PenTool size={24} />}
              </div>
              <div className="space-y-1">
                <p className="text-xs font-extrabold uppercase tracking-wider text-primary">
                  Phần {clampedStageIndex + 1} / {stages.length}
                </p>
                <h2 className="text-xl font-extrabold text-text-primary">
                  Phần {clampedStageIndex + 1}: {getStageName(activeStage)}
                </h2>
                <p className="text-xs text-text-secondary">
                  Các phần thi trước đã được lưu và khóa theo quy trình làm bài 1 chiều.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              {activeStage === 'SPEAKING' ? (
                <>
                  <div className="rounded-2xl border border-border bg-surface-subtle p-3.5 space-y-1">
                    <span className="text-[11px] text-text-tertiary block">
                      Thời gian chuẩn bị
                    </span>
                    <span className="font-bold text-text-primary flex items-center gap-1.5 tabular-nums">
                      <Clock size={13} className="text-amber-600 dark:text-amber-400" />
                      {introPrepSeconds} giây
                    </span>
                  </div>
                  <div className="rounded-2xl border border-border bg-surface-subtle p-3.5 space-y-1">
                    <span className="text-[11px] text-text-tertiary block">
                      Thời gian trả lời
                    </span>
                    <span className="font-bold text-text-primary flex items-center gap-1.5 tabular-nums">
                      <Mic size={13} className="text-primary" />
                      {introResponseSeconds} giây
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-2xl border border-border bg-surface-subtle p-3.5 space-y-1">
                    <span className="text-[11px] text-text-tertiary block">
                      Thời gian bài thi còn lại
                    </span>
                    <span className="font-mono font-bold text-text-primary flex items-center gap-1.5 tabular-nums">
                      <Clock size={13} className="text-primary" />
                      {formatTime(timeLeft)}
                    </span>
                  </div>
                  <div className="rounded-2xl border border-border bg-surface-subtle p-3.5 space-y-1">
                    <span className="text-[11px] text-text-tertiary block">
                      Yêu cầu độ dài
                    </span>
                    <span className="font-bold text-text-primary">
                      {skillProfiles.writing?.min_words || skillProfiles.writing?.max_words
                        ? `${skillProfiles.writing?.min_words || 0}${
                            skillProfiles.writing?.max_words
                              ? `–${skillProfiles.writing.max_words}`
                              : '+'
                          } từ`
                        : 'Theo đề bài'}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-surface-subtle/60 p-4 space-y-2 text-xs text-text-secondary">
              <p className="font-bold text-text-primary">Hướng dẫn nhanh:</p>
              {activeStage === 'SPEAKING' ? (
                <ul className="list-disc list-inside space-y-1.5 leading-relaxed">
                  <li>
                    Ngay khi nhấn <strong>Bắt đầu phần Speaking</strong>, đồng hồ chuẩn bị{' '}
                    <strong>{introPrepSeconds} giây</strong> sẽ bắt đầu đếm ngược.
                  </li>
                  <li>
                    Bạn có thể bấm <strong>Bắt đầu nói ngay</strong> nếu đã sẵn sàng, hoặc đợi hết giờ chuẩn bị để hệ thống tự ghi âm.
                  </li>
                  <li>
                    Sau khi bấm nộp bài nói, AI sẽ chấm ở chế độ nền — bạn có thể chuyển tiếp ngay mà không cần chờ.
                  </li>
                </ul>
              ) : (
                <ul className="list-disc list-inside space-y-1.5 leading-relaxed">
                  <li>
                    Đọc kỹ đề bài, yêu cầu và giới hạn số từ trước khi viết.
                  </li>
                  <li>
                    Nội dung bài viết được tự động lưu nháp trên trình duyệt cho đến khi bạn bấm nộp bài viết.
                  </li>
                  <li>
                    Sau khi nộp phần Writing, bấm <strong>Hoàn tất &amp; Nộp bài kiểm tra</strong> để chốt kết quả tổng.
                  </li>
                </ul>
              )}
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="button"
                onClick={() => setShowStageIntro(false)}
                className="gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-primary/20 hover:bg-primary-hover cursor-pointer"
              >
                <span>Bắt đầu phần {getStageName(activeStage)}</span>
                <ArrowRight size={15} />
              </Button>
            </div>
          </div>
        </div>
      )}

      {activeStage === 'QUIZ' && !awaitingGrading && (
        <div className="grid w-full gap-6 p-4 sm:p-6 lg:grid-cols-[1fr_320px] lg:p-8">
          <div className="space-y-4">
            {shouldShowSharedAudio && (
              <TestRunnerAudioPlayer audioUrl={testAudioUrl} />
            )}

            {currentToeicQuestion && (
              <ToeicQuestionCard
                question={currentToeicQuestion}
                currentPart={currentPart}
                partName={partName}
                partTip={partTip}
                selectedOption={toeicAnswers[currentToeicQuestion.questionNumber]}
                isFlagged={flaggedQuestions.includes(
                  currentToeicQuestion.questionNumber,
                )}
                showAnswer={false}
                isSubmitted={awaitingGrading || timeLeft <= 0}
                currentIndex={safeQuestionIndex}
                totalQuestions={toeicQuestions.length}
                onSelectAnswer={(letter) => {
                  const optIdx = letter.charCodeAt(0) - 65
                  if (optIdx >= 0) {
                    handleSelectOption(safeQuestionIndex, optIdx)
                  }
                }}
                onToggleFlag={() =>
                  handleToggleFlag(currentToeicQuestion.questionNumber)
                }
                onPrev={() => handleGoToQuestion(safeQuestionIndex - 1)}
                onNext={() => handleGoToQuestion(safeQuestionIndex + 1)}
              />
            )}

            {isSequentialMultiStage && nextStage && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/25 bg-surface p-4 sm:p-5 shadow-xs">
                <div className="space-y-1">
                  <p className="text-sm font-extrabold text-text-primary">
                    Đã xong phần Trắc nghiệm (L&amp;R)?
                  </p>
                  <p className="text-xs text-text-secondary">
                    Đã trả lời{' '}
                    <strong className="text-primary tabular-nums">
                      {mcqAnsweredCount}/{rawQuestions.length}
                    </strong>{' '}
                    câu. Chuyển sang phần tiếp theo sẽ lưu và khóa phần Trắc nghiệm.
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={handleRequestAdvanceStage}
                  className="gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-primary/20 hover:bg-primary-hover cursor-pointer"
                >
                  <span>
                    Hoàn thành Trắc nghiệm &amp; sang {getStageName(nextStage)}
                  </span>
                  <ArrowRight size={14} />
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <ToeicQuestionNav
              questions={toeicQuestions}
              answers={toeicAnswers}
              flagged={flaggedQuestions}
              currentIndex={safeQuestionIndex}
              currentPart={currentPart}
              partTiming={partTiming}
              onGoToQuestion={handleGoToQuestion}
            />

            {isSequentialMultiStage && nextStage && (
              <div className="rounded-2xl border border-border bg-surface p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-text-primary">Chuyển phần tiếp theo</span>
                  <span className="font-bold text-primary tabular-nums">
                    {mcqAnsweredCount}/{rawQuestions.length} câu
                  </span>
                </div>
                <Button
                  type="button"
                  onClick={handleRequestAdvanceStage}
                  className="w-full gap-2 rounded-xl bg-primary py-2.5 text-xs font-bold text-white shadow-md shadow-primary/20 hover:bg-primary-hover cursor-pointer"
                >
                  <span>
                    Hoàn thành Trắc nghiệm &amp; sang {getStageName(nextStage)}
                  </span>
                  <ArrowRight size={14} />
                </Button>
                <p className="text-[11px] text-center text-text-tertiary leading-snug">
                  Quy trình 1 chiều — sau khi chuyển không thể quay lại sửa phần Trắc nghiệm.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {is4Skills && sessionId && (hasSpeakingPrompt || hasWritingPrompt) && (
        <div
          className={`w-full p-4 sm:p-6 lg:p-8 ${awaitingGrading ? 'space-y-8' : ''}`}
          hidden={!awaitingGrading && (activeStage === 'QUIZ' || showStageIntro)}
        >
          {hasSpeakingPrompt && (
            <div
              hidden={!awaitingGrading && activeStage !== 'SPEAKING'}
              className="space-y-5"
            >
              {awaitingGrading && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold text-text-primary">
                    <Mic size={16} className="text-amber-600 dark:text-amber-400" />
                    <span>Phần Speaking đã nộp</span>
                  </h2>
                  <span className="rounded-full border border-border bg-surface-subtle px-3 py-0.5 text-xs font-bold text-text-secondary">
                    {getSubmissionStatusLabel(speakingSubmission)}
                  </span>
                </div>
              )}

              {speakingTasks.length > 1 && (
                <SkillTaskTabs
                  label="Câu Nói"
                  total={speakingTasks.length}
                  active={activeSpeakingTask}
                  isDone={(index) => isSkillTaskReady('SPEAKING', index)}
                  onSelect={setActiveSpeakingTask}
                />
              )}

              {(speakingTasks.length ? speakingTasks : [skillProfiles.speaking || {}]).map((task, index) => (
                <div
                  key={`speaking:${sessionId}:${index}`}
                  hidden={!awaitingGrading && speakingTasks.length > 1 && index !== activeSpeakingTask}
                  className="space-y-3"
                >
                  {speakingTasks.length > 1 && awaitingGrading && (
                    <p className="text-xs font-bold text-text-secondary">Câu Nói {index + 1}/{speakingTasks.length}</p>
                  )}
                  <TestRunnerSpeakingSection
                    courseId={courseId}
                    sessionId={sessionId}
                    moduleId={chapter?.id}
                    testType={testType}
                    taskIndex={index}
                    prompt={task.task_prompt || effectiveSpeakingPrompt}
                    fileUrl={
                      resolveMediaUrl(
                        task.prompt_file_url ||
                          (index === 0 ? effectiveSpeakingFileUrl : ''),
                      ) || undefined
                    }
                    profile={task}
                    isActive={
                      !awaitingGrading &&
                      activeStage === 'SPEAKING' &&
                      !showStageIntro &&
                      (speakingTasks.length <= 1 || index === activeSpeakingTask)
                    }
                    inputLocked={isSubmitted || awaitingGrading || timeLeft <= 0}
                    deferredSubmit
                    onRegisterSubmitHandle={(handle) => registerSkillHandle('SPEAKING', index, handle)}
                    onDraftReadyChange={(ready) => setTaskDraftReady('SPEAKING', index, ready)}
                    initialResult={findTaskSubmission('SPEAKING', index)}
                    onResult={(result) => upsertSkillResult('SPEAKING', index, result)}
                  />
                </div>
              ))}

              {!awaitingGrading && activeStage === 'SPEAKING' && (
                <div
                  className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 sm:p-5 ${
                    speakingReady
                      ? 'border-emerald-500/35 bg-emerald-500/10'
                      : 'border-border bg-surface'
                  }`}
                >
                  <div className="space-y-1">
                    <p className="text-sm font-extrabold text-text-primary">
                      {speakingReady
                        ? `Đã ghi âm đủ ${speakingReadyCount}/${speakingTaskTotal} câu Speaking`
                        : speakingTaskTotal > 1
                          ? `Đã ghi âm ${speakingReadyCount}/${speakingTaskTotal} câu Nói — hoàn thành đủ để ${nextStage ? `sang phần ${getStageName(nextStage)}` : 'nộp bài kiểm tra'}`
                          : nextStage
                            ? `Ghi âm bài Speaking để chuyển sang phần ${getStageName(nextStage)}`
                            : 'Ghi âm bài Speaking để hoàn tất bài kiểm tra'}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {speakingReady
                        ? nextStage
                          ? 'Các bản thu âm đã được lưu tự động và sẽ được nộp cùng toàn bộ bài thi ở bước cuối.'
                          : 'Tất cả phần thi đã sẵn sàng. Nhấn nút bên cạnh để nộp toàn bộ bài làm một lần.'
                        : 'Chỉ cần ghi âm xong từng câu ở trên — bạn sẽ nộp toàn bộ bài làm một lần khi hoàn tất.'}
                    </p>
                  </div>
                  {nextStage ? (
                    <Button
                      type="button"
                      onClick={handleRequestAdvanceStage}
                      className={`gap-2 rounded-xl px-5 py-2.5 text-xs font-bold cursor-pointer ${
                        speakingReady
                          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700'
                          : 'bg-surface-subtle text-text-secondary border border-border hover:bg-surface-subtle/80'
                      }`}
                    >
                      <span>
                        Hoàn thành Speaking &amp; sang {getStageName(nextStage)}
                      </span>
                      <ArrowRight size={14} />
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      disabled={!speakingReady || isSaving}
                      onClick={() => setShowSubmitConfirm(true)}
                      className="gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 cursor-pointer"
                    >
                      <Send size={13} />
                      <span>Hoàn tất &amp; Nộp bài kiểm tra</span>
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}

          {hasWritingPrompt && (
            <div
              hidden={!awaitingGrading && activeStage !== 'WRITING'}
              className="space-y-5"
            >
              {awaitingGrading && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold text-text-primary">
                    <PenTool size={16} className="text-indigo-600 dark:text-indigo-400" />
                    <span>Phần Writing đã nộp</span>
                  </h2>
                  <span className="rounded-full border border-border bg-surface-subtle px-3 py-0.5 text-xs font-bold text-text-secondary">
                    {getSubmissionStatusLabel(writingSubmission)}
                  </span>
                </div>
              )}

              {writingTasks.length > 1 && (
                <SkillTaskTabs
                  label="Câu Viết"
                  total={writingTasks.length}
                  active={activeWritingTask}
                  isDone={(index) => isSkillTaskReady('WRITING', index)}
                  onSelect={setActiveWritingTask}
                />
              )}

              {(writingTasks.length ? writingTasks : [skillProfiles.writing || {}]).map((task, index) => (
                <div
                  key={`writing:${sessionId}:${index}`}
                  hidden={!awaitingGrading && writingTasks.length > 1 && index !== activeWritingTask}
                  className="space-y-3"
                >
                  {writingTasks.length > 1 && awaitingGrading && (
                    <p className="text-xs font-bold text-text-secondary">Câu Viết {index + 1}/{writingTasks.length}</p>
                  )}
                  <TestRunnerWritingSection
                    courseId={courseId}
                    sessionId={sessionId}
                    moduleId={chapter?.id}
                    testType={testType}
                    taskIndex={index}
                    prompt={task.task_prompt || effectiveWritingPrompt}
                    fileUrl={
                      resolveMediaUrl(
                        task.prompt_file_url ||
                          (index === 0 ? effectiveWritingFileUrl : ''),
                      ) || undefined
                    }
                    profile={task}
                    inputLocked={isSubmitted || awaitingGrading || timeLeft <= 0}
                    deferredSubmit
                    onRegisterSubmitHandle={(handle) => registerSkillHandle('WRITING', index, handle)}
                    onDraftReadyChange={(ready) => setTaskDraftReady('WRITING', index, ready)}
                    initialResult={findTaskSubmission('WRITING', index)}
                    onResult={(result) => upsertSkillResult('WRITING', index, result)}
                  />
                </div>
              ))}

              {!awaitingGrading && activeStage === 'WRITING' && (
                <div
                  className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 sm:p-5 ${
                    writingReady
                      ? 'border-emerald-500/35 bg-emerald-500/10'
                      : 'border-border bg-surface'
                  }`}
                >
                  <div className="space-y-1">
                    <p className="text-sm font-extrabold text-text-primary">
                      {writingReady
                        ? `Đã soạn đủ ${writingReadyCount}/${writingTaskTotal} câu Writing`
                        : writingTaskTotal > 1
                          ? `Đã soạn ${writingReadyCount}/${writingTaskTotal} câu Viết — hoàn thành đủ để nộp toàn bộ bài kiểm tra`
                          : 'Hoàn thành bài Writing để nộp toàn bộ bài kiểm tra'}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {writingReady
                        ? 'Tất cả 4 kỹ năng đã sẵn sàng. Nhấn nút bên cạnh để nộp toàn bộ đáp án một lần.'
                        : 'Chỉ cần viết nội dung ở trên — toàn bộ Trắc nghiệm, Speaking và Writing sẽ được nộp cùng một lần.'}
                    </p>
                  </div>
                  <Button
                    type="button"
                    disabled={!writingReady || isSaving}
                    onClick={() => setShowSubmitConfirm(true)}
                    className="gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 cursor-pointer"
                  >
                    <Send size={13} />
                    <span>Hoàn tất &amp; Nộp bài kiểm tra</span>
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {pendingTargetStage && (
        <ViewportOverlay className="fixed inset-0 z-[150] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <AlertTriangle size={22} />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-text-primary">
                  Xác nhận chuyển sang phần {getStageName(pendingTargetStage)}
                </h3>
                <p className="text-xs text-text-secondary">
                  Thao tác 1 chiều — không thể quay lại phần trước
                </p>
              </div>
            </div>

            {activeStage === 'QUIZ' ? (
              <div className="rounded-2xl border border-border bg-surface-subtle/80 p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-text-secondary">Tổng số câu Trắc nghiệm:</span>
                  <span className="font-bold text-text-primary tabular-nums">
                    {rawQuestions.length} câu
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Số câu đã trả lời:</span>
                  <span className="font-bold text-primary tabular-nums">
                    {mcqAnsweredCount} câu
                  </span>
                </div>
                {mcqUnansweredCount > 0 && (
                  <div className="flex justify-between font-bold text-rose-600 dark:text-rose-400">
                    <span>Số câu chưa trả lời:</span>
                    <span className="tabular-nums">{mcqUnansweredCount} câu</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-text-secondary">Thời gian còn lại:</span>
                  <span className="font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                    {formatTime(timeLeft)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-surface-subtle/80 p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-text-secondary">Trạng thái Speaking:</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-300">
                    {speakingReady
                      ? `Đã ghi âm đủ ${speakingReadyCount}/${speakingTaskTotal} câu`
                      : `${speakingReadyCount}/${speakingTaskTotal} câu đã ghi âm`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Thời gian bài thi còn lại:</span>
                  <span className="font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                    {formatTime(timeLeft)}
                  </span>
                </div>
              </div>
            )}

            <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
              {activeStage === 'QUIZ'
                ? `Sau khi chuyển sang phần ${getStageName(pendingTargetStage)}, bạn sẽ không thể quay lại sửa phần Trắc nghiệm.`
                : `Sau khi chuyển sang phần ${getStageName(pendingTargetStage)}, bạn sẽ không thể quay lại sửa phần Speaking. Toàn bộ bản ghi âm đã lưu sẽ được nộp cùng bài thi ở bước cuối.`}
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <Button
                type="button"
                variant="outline"
                disabled={isAdvancingStage}
                onClick={() => setPendingNextStageIndex(null)}
                className="rounded-xl px-4 text-xs font-bold cursor-pointer"
              >
                Kiểm tra lại
              </Button>
              <Button
                type="button"
                disabled={isAdvancingStage}
                onClick={() => void handleConfirmAdvanceStage()}
                className="gap-1.5 rounded-xl bg-primary px-5 text-xs font-bold text-white shadow-md shadow-primary/20 hover:bg-primary-hover cursor-pointer"
              >
                {isAdvancingStage ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <span>Sang phần {getStageName(pendingTargetStage)}</span>
                    <ArrowRight size={14} />
                  </>
                )}
              </Button>
            </div>
          </div>
        </ViewportOverlay>
      )}

      <TestRunnerExitConfirmModal
        isOpen={showExitConfirm}
        isSaving={isExiting}
        answeredCount={answeredCount}
        onCancel={() => {
          if (!isExiting) setShowExitConfirm(false)
        }}
        onConfirmExit={handleConfirmExit}
      />

      <TestRunnerSubmitConfirmModal
        isOpen={showSubmitConfirm}
        totalQuestions={rawQuestions.length}
        answeredCount={Object.keys(selectedAnswers).length}
        unansweredCount={Math.max(
          0,
          rawQuestions.length - Object.keys(selectedAnswers).length,
        )}
        timeLeftFormatted={formatTime(timeLeft)}
        isSaving={isSaving}
        onCancel={() => setShowSubmitConfirm(false)}
        onConfirmSubmit={() => handleSubmitTest(false)}
      />
    </div>
  )
}

function SkillTaskTabs({
  label,
  total,
  active,
  isDone,
  onSelect,
}: {
  label: string
  total: number
  active: number
  isDone: (index: number) => boolean
  onSelect: (index: number) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label={label}>
      {Array.from({ length: total }, (_, index) => {
        const done = isDone(index)
        const selected = index === active
        return (
          <button
            key={index}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onSelect(index)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
              selected
                ? 'border-primary bg-primary text-white shadow-sm'
                : done
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-border bg-surface text-text-secondary hover:bg-surface-subtle'
            }`}
          >
            {done && <CheckCircle2 size={13} />}
            {label} {index + 1}
          </button>
        )
      })}
    </div>
  )
}
