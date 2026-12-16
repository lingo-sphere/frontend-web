// Trang làm bài thi TOEIC trực tuyến và hiển thị kết quả đánh giá năng lực.
'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams, useSearchParams } from '@/lib/navigation'
import { useNavigationGuard } from '@/lib/navigation.guard'
import { Loader2, Lock, RotateCcw, Sparkles } from 'lucide-react'
import { Button } from '@/components/button'
import { ToeicExamEmptyState } from '@/features/toeic/components/toeic.exam.empty.state'
import { useToeicExam } from '@/features/toeic/hooks/use.toeic.exam'
import { ToeicExamResult } from '@/features/toeic/components/toeic.exam.result'
import { ToeicQuestionCard } from '@/features/toeic/components/toeic.question.card'
import { ToeicQuestionNav } from '@/features/toeic/components/toeic.question.nav'
import { ToeicExamHeader } from '@/features/toeic/components/toeic.exam.header'
import {
  ToeicExamStepper,
  ToeicStageAdvanceModal,
  ToeicStageIntroCard,
} from '@/features/toeic/components/toeic.exam.stepper'
import {
  buildToeicExamStages,
  countAnsweredInStage,
  resolveInitialStageIndex,
} from '@/features/toeic/helpers/toeic.exam.stages'
import { PART_TIMINGS, PART_TIPS } from '@/features/toeic/components/toeic.constants'
import {
  TestRunnerExitConfirmModal,
  TestRunnerSubmitConfirmModal,
  TestRunnerStartConfirmModal,
} from '@/features/courses/components/test.runner.confirm.modal'
import { UserScoreUpgradeModal } from '@/features/user/components/user.score.upgrade.modal'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { userService } from '@/features/user/services/user.service'
import { toast } from '@/store/toast.store'
import { tUi, useUiLanguage } from '@/i18n/ui.text'
import { ViewportOverlay } from '@/components/viewport.overlay'

const getToeicStageStorageKey = (examId?: string) =>
  examId ? `toeic-stage:${examId}` : null

const readPersistedToeicStage = (examId?: string): number => {
  if (typeof window === 'undefined') return 0
  const key = getToeicStageStorageKey(examId)
  if (!key) return 0
  try {
    const raw = window.localStorage.getItem(key)
    const parsed = raw !== null ? Number.parseInt(raw, 10) : 0
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
  } catch {
    return 0
  }
}

const writePersistedToeicStage = (examId: string | undefined, stageIndex: number) => {
  if (typeof window === 'undefined') return
  const key = getToeicStageStorageKey(examId)
  if (!key) return
  try {
    const current = readPersistedToeicStage(examId)
    window.localStorage.setItem(key, String(Math.max(current, Math.max(0, stageIndex))))
  } catch {}
}

const clearPersistedToeicStage = (examId?: string) => {
  if (typeof window === 'undefined') return
  const key = getToeicStageStorageKey(examId)
  if (!key) return
  try {
    window.localStorage.removeItem(key)
  } catch {}
}

const formatExamTimeLeft = (totalSeconds: number) => {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const hrs = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export default function ToeicExamAppPage() {
  useUiLanguage()
  const { i18n } = useTranslation()
  const navigate = useNavigate()
  const { examId } = useParams<{ examId?: string }>()
  const searchParams = useSearchParams()
  const shouldAutoStart = searchParams?.get('autostart') === '1'
  const isVietnamese = i18n.language === 'vi'

  const {
    examData,
    isLoadingExam,
    allQuestions,
    state,
    restoredAnswersSnapshot,
    recommendedCourses,
    targetBand,
    levelLabel,
    isLoadingRecommendations,
    handleSelectAnswer,
    goToQuestion,
    toggleFlag,
    startExam,
    handleSubmitAttemptAsync,
    detachSubmittingToBackground,
    handleRetry,
    handleChooseAnother,
    calculateResults,
    evaluatedAnswers,
    isSubmittingAttempt,
    blockedByEditMessage,
  } = useToeicExam(examId, shouldAutoStart)

  const [showExitConfirm, setShowExitConfirm] = useState(false)
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)
  const [isExiting, setIsExiting] = useState(false)
  const [hasDismissedUpgrade, setHasDismissedUpgrade] = useState(false)
  const [showBackgroundExitOption, setShowBackgroundExitOption] = useState(false)
  const [activeStageIndex, setActiveStageIndex] = useState(0)
  const [showStageIntro, setShowStageIntro] = useState(false)
  const [showStageAdvanceConfirm, setShowStageAdvanceConfirm] = useState(false)
  const appliedRestoreVersionRef = useRef<number>(0)
  const pageMountedRef = useRef(true)
  const contentScrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    pageMountedRef.current = true
    return () => {
      pageMountedRef.current = false
    }
  }, [])

  const stages = useMemo(() => buildToeicExamStages(allQuestions), [allQuestions])
  const safeActiveStageIndex =
    stages.length > 0 ? Math.min(Math.max(0, activeStageIndex), stages.length - 1) : 0
  const activeStage = stages[safeActiveStageIndex]
  const nextStage = stages[safeActiveStageIndex + 1]
  const previousStage = safeActiveStageIndex > 0 ? stages[safeActiveStageIndex - 1] : undefined

  useEffect(() => {
    setActiveStageIndex(readPersistedToeicStage(examId))
    setShowStageIntro(false)
    setShowStageAdvanceConfirm(false)
    appliedRestoreVersionRef.current = 0
  }, [examId])

  useEffect(() => {
    if (!restoredAnswersSnapshot || stages.length === 0) return
    if (appliedRestoreVersionRef.current === restoredAnswersSnapshot.version) return
    appliedRestoreVersionRef.current = restoredAnswersSnapshot.version

    const resolvedStageIdx = resolveInitialStageIndex(
      stages,
      allQuestions,
      restoredAnswersSnapshot.answers
    )
    const persistedStageIdx = readPersistedToeicStage(examId)
    const resumedIdx = Math.min(
      Math.max(persistedStageIdx, resolvedStageIdx),
      stages.length - 1
    )
    setActiveStageIndex(resumedIdx)
    if (resumedIdx > 0) {
      writePersistedToeicStage(examId, resumedIdx)
    }
    setShowStageIntro(false)
    setShowStageAdvanceConfirm(false)
    const resumedStage = stages[resumedIdx]
    if (resumedStage) {
      goToQuestion(resumedStage.firstIndex)
    }
  }, [restoredAnswersSnapshot, stages, allQuestions, examId, goToQuestion])

  useEffect(() => {
    if (state.submitted) {
      clearPersistedToeicStage(examId)
    }
  }, [state.submitted, examId])

  useEffect(() => {
    if (!state.started || state.submitted || !activeStage) return
    if (!activeStage.questionIndices.includes(state.currentQuestionIndex)) {
      goToQuestion(activeStage.firstIndex)
    }
  }, [state.started, state.submitted, state.currentQuestionIndex, activeStage, goToQuestion])

  const guardedGoToQuestion = useCallback(
    (index: number) => {
      if (!activeStage) return
      if (!activeStage.questionIndices.includes(index)) return
      goToQuestion(index)
    },
    [activeStage, goToQuestion]
  )

  const handleConfirmAdvanceStage = useCallback(() => {
    const nextIdx = safeActiveStageIndex + 1
    const targetStage = stages[nextIdx]
    if (!targetStage) return

    setShowStageAdvanceConfirm(false)
    setActiveStageIndex(nextIdx)
    writePersistedToeicStage(examId, nextIdx)
    setShowStageIntro(true)
    goToQuestion(targetStage.firstIndex)
    contentScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [safeActiveStageIndex, stages, examId, goToQuestion])

  useEffect(() => {
    contentScrollRef.current?.scrollTo({ top: 0 })
  }, [state.currentQuestionIndex, showStageIntro])

  const handleRetryExam = useCallback(() => {
    clearPersistedToeicStage(examId)
    setActiveStageIndex(0)
    setShowStageIntro(false)
    setShowStageAdvanceConfirm(false)
    setHasDismissedUpgrade(false)
    appliedRestoreVersionRef.current = 0
    handleRetry()
  }, [examId, handleRetry])

  const user = useAuthStore((s) => s.user)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const isAuthLoading = useAuthStore((s) => s.isLoading)

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      if (useAuthStore.getState().isKickedOut) return
      toast.warning(isVietnamese ? 'Vui lòng đăng nhập để bắt đầu bài thi TOEIC' : 'Please log in to take the TOEIC exam')
      navigate(`/login?returnUrl=/toeic/exam/${examId || ''}`)
    }
  }, [isAuthLoading, isAuthenticated, examId, navigate, isVietnamese])

  const is4SkillsExam = Boolean(
    examId?.includes('4skills') ||
    examData?.skills_enabled === 'ALL' ||
    examData?.skills_enabled === 'LRSW' ||
    examData?.skills_enabled === '4SKILLS' ||
    examData?.placement_type === '4SKILLS' ||
    allQuestions.some((q) => q.questionType === 'SPEAKING' || q.questionType === 'WRITING')
  )

  const currentListening = Number(
    is4SkillsExam
      ? (user?.placement_4skills_listening_score ?? user?.placement_listening_score ?? 0)
      : (user?.placement_2skills_listening_score ?? user?.placement_listening_score ?? 0)
  )
  const currentReading = Number(
    is4SkillsExam
      ? (user?.placement_4skills_reading_score ?? user?.placement_reading_score ?? 0)
      : (user?.placement_2skills_reading_score ?? user?.placement_reading_score ?? 0)
  )
  const currentSpeaking = Number(
    is4SkillsExam
      ? (user?.placement_4skills_speaking_score ?? user?.placement_speaking_score ?? 0)
      : 0
  )
  const currentWriting = Number(
    is4SkillsExam
      ? (user?.placement_4skills_writing_score ?? user?.placement_writing_score ?? 0)
      : 0
  )
  const rawCurrentModeTotal = is4SkillsExam
    ? (user?.placement_4skills_test_score ?? user?.placement_test_score)
    : (user?.placement_2skills_test_score ?? user?.placement_test_score)
  const currentTotal = (() => {
    const raw = Number(rawCurrentModeTotal ?? 0)
    if (raw > 990 && currentListening + currentReading > 0) {
      return Math.min(990, currentListening + currentReading)
    }
    if (raw > 0) return Math.min(990, raw)
    return Math.min(990, Math.max(0, currentListening + currentReading))
  })()
  const currentModeTarget = Math.min(
    990,
    Number(
      is4SkillsExam
        ? (user?.target_toeic_4skills_score ?? user?.target_toeic_score ?? 0)
        : (user?.target_toeic_2skills_score ?? user?.target_toeic_score ?? 0)
    ) || 0
  )

  const handleConfirmUpgrade = async () => {
    const results = calculateResults()
    const newListening = Number(results.estimatedListening || 0)
    const newReading = Number(results.estimatedReading || 0)
    const newSpeaking = Number(results.estimatedSpeaking || 0)
    const newWriting = Number(results.estimatedWriting || 0)
    const newLrTotal = Math.min(
      990,
      Math.max(0, newListening + newReading || Number(results.estimatedTotal || 0))
    )
    const resolvedTarget =
      currentModeTarget > newLrTotal
        ? currentModeTarget
        : Math.min(990, Math.ceil((newLrTotal + 50) / 10) * 10)

    const payload = {
      placement_test_score: newLrTotal,
      current_estimated_score: newLrTotal,
      placement_listening_score: newListening,
      placement_reading_score: newReading,
      placement_speaking_score: is4SkillsExam ? newSpeaking : undefined,
      placement_writing_score: is4SkillsExam ? newWriting : undefined,
      placement_skills_type: is4SkillsExam ? '4SKILLS' : '2SKILLS',
      target_toeic_score: resolvedTarget,
      ...(is4SkillsExam
        ? {
            placement_4skills_test_score: newLrTotal,
            placement_4skills_listening_score: newListening,
            placement_4skills_reading_score: newReading,
            placement_4skills_speaking_score: newSpeaking,
            placement_4skills_writing_score: newWriting,
            target_toeic_4skills_score: resolvedTarget,
          }
        : {
            placement_2skills_test_score: newLrTotal,
            placement_2skills_listening_score: newListening,
            placement_2skills_reading_score: newReading,
            target_toeic_2skills_score: resolvedTarget,
          }),
      is_score_manually_edited: false,
      placement_tested_at: new Date().toISOString(),
    }

    const updatedUser = await userService.updateProfile(payload)
    const { user: currentUser, setUser } = useAuthStore.getState()
    if (currentUser) {
      setUser({ ...currentUser, ...payload, ...(updatedUser || {}) })
    }
    toast.success(tUi('Đã cập nhật điểm kỷ lục mới vào hồ sơ học tập của bạn!'))
  }

  const isSystemPlacementExam = Boolean(
    examData?.is_system_placement ||
    examData?.exam_type === 'DIAGNOSTIC_TEST' ||
    String(examId || '').startsWith('placement_')
  )

  useEffect(() => {
    if (!isSubmittingAttempt) return
    const timer = setTimeout(
      () => setShowBackgroundExitOption(true),
      is4SkillsExam ? 6000 : 10000
    )
    return () => {
      clearTimeout(timer)
      setShowBackgroundExitOption(false)
    }
  }, [isSubmittingAttempt, is4SkillsExam])

  const handleBackgroundExitWhileGrading = useCallback(() => {
    detachSubmittingToBackground()
    clearPersistedToeicStage(examId)
    toast.info(
      isVietnamese
        ? 'Bài thi đang được AI chấm ở chế độ nền. Bạn có thể tiếp tục học và xem kết quả tại Lịch sử bài kiểm tra hoặc mục Thông báo.'
        : 'Your exam is being graded by AI in the background. You can keep studying and view the result in Exam History or Notifications.'
    )
    navigate(isSystemPlacementExam ? '/placement-test' : '/toeic')
  }, [detachSubmittingToBackground, examId, isVietnamese, navigate, isSystemPlacementExam])

  const answeredCount = Object.values(state.answers).filter(
    (answer) => typeof answer === 'string' && answer.trim().length > 0
  ).length

  const pendingNavigationRef = useRef<(() => void) | null>(null)

  useNavigationGuard({
    active: Boolean(examData) && state.started && !state.submitted && !isSubmittingAttempt && !isExiting,
    beforeUnload: true,
    onAttemptLeave: (proceed) => {
      pendingNavigationRef.current = proceed
      setShowExitConfirm(true)
    },
  })

  const handleBackClick = () => {
    pendingNavigationRef.current = null
    if (isSubmittingAttempt) {
      handleBackgroundExitWhileGrading()
      return
    }
    if (!state.submitted) {
      setShowExitConfirm(true)
    } else {
      navigate(-1, { bypassGuard: true })
    }
  }

  const handleConfirmExit = async () => {
    if (isExiting) return
    const exitTarget = isSystemPlacementExam ? '/placement-test' : '/toeic'
    const finishExit = () => {
      const proceed = pendingNavigationRef.current
      pendingNavigationRef.current = null
      if (proceed) {
        proceed()
      } else {
        navigate(exitTarget, { bypassGuard: true })
      }
    }
    if (answeredCount === 0) {
      setShowExitConfirm(false)
      finishExit()
      return
    }
    if (is4SkillsExam) {
      clearPersistedToeicStage(examId)
      setShowExitConfirm(false)
      void handleSubmitAttemptAsync({ background: true })
      toast.info(
        isVietnamese
          ? 'Đã gửi nộp bài và đang chấm AI ở chế độ nền. Bạn có thể xem kết quả tại Lịch sử bài kiểm tra hoặc mục Thông báo.'
          : 'Submitted for background AI grading. You can view your result in Exam History or Notifications.'
      )
      finishExit()
      return
    }
    setIsExiting(true)
    try {
      const submittedOk = await handleSubmitAttemptAsync()
      if (!pageMountedRef.current) return
      if (submittedOk) {
        clearPersistedToeicStage(examId)
        toast.success(tUi('Đã tự động nộp bài và lưu vào Lịch sử bài kiểm tra.'))
        setShowExitConfirm(false)
        finishExit()
      } else {
        pendingNavigationRef.current = null
        setIsExiting(false)
      }
    } catch {
      pendingNavigationRef.current = null
      if (pageMountedRef.current) setIsExiting(false)
    }
  }

  if (isAuthLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-text-primary">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  if (isLoadingExam) {
    return (
      <div className="min-h-[calc(100vh-140px)] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-4 text-center max-w-sm">
          <div className="relative flex items-center justify-center">
            <div className="w-16 h-16 rounded-3xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/60 dark:border-indigo-800/40 flex items-center justify-center shadow-lg shadow-indigo-500/10">
              <RotateCcw className="w-8 h-8 animate-spin text-indigo-600 dark:text-indigo-400" />
            </div>
            <Sparkles className="w-5 h-5 text-amber-500 absolute -top-1 -right-1 animate-pulse" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
              {isVietnamese ? 'Đang chuẩn bị đề thi...' : 'Preparing exam...'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isVietnamese
                ? 'Hệ thống đang tải câu hỏi và cấu trúc bài thi, vui lòng đợi trong giây lát.'
                : 'Loading questions and exam structure, please wait a moment.'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (blockedByEditMessage) {
    return (
      <div className="min-h-[calc(100vh-140px)] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-amber-300/80 dark:border-amber-800/70 bg-card p-7 text-center shadow-lg space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
            <Lock size={26} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-black text-text-primary">
              {isVietnamese ? 'Bài thi chưa sẵn sàng' : 'Exam is not ready'}
            </h2>
            <p className="text-sm leading-relaxed text-text-secondary">
              {blockedByEditMessage}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Button
              type="button"
              onClick={() => navigate(isSystemPlacementExam ? '/placement-test' : '/toeic')}
              className="rounded-xl bg-primary px-5 text-xs font-bold text-white hover:bg-primary-hover cursor-pointer"
            >
              {isVietnamese ? 'Quay lại danh sách đề thi' : 'Back to exams'}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (!examData || allQuestions.length === 0) {
    return (
      <ToeicExamEmptyState
        examId={examId}
        isVietnamese={isVietnamese}
        hasExamData={Boolean(examData)}
        onNavigate={navigate}
      />
    )
  }

  if (state.submitted) {
    const results = calculateResults()
    const newListening = Number(results.estimatedListening || 0)
    const newReading = Number(results.estimatedReading || 0)
    const newSpeaking = Number(results.estimatedSpeaking || 0)
    const newWriting = Number(results.estimatedWriting || 0)
    const newTotal = Math.min(
      990,
      Math.max(0, newListening + newReading || Number(results.estimatedTotal || 0))
    )

    const isPlacementExam = Boolean(
      examData?.is_system_placement ||
        examData?.exam_type === 'DIAGNOSTIC_TEST' ||
        String(examId || '').startsWith('placement_')
    )
    const newSwTotal = newSpeaking + newWriting
    const currentSwTotal = currentSpeaking + currentWriting
    // So sánh theo TỔNG điểm (L&R, và S&W với đề 4 kỹ năng), không theo từng kỹ năng lẻ
    const isHigher =
      newTotal > currentTotal || (is4SkillsExam && newSwTotal > currentSwTotal)
    const isDifferent =
      newTotal !== currentTotal ||
      newListening !== currentListening ||
      newReading !== currentReading ||
      (is4SkillsExam && (newSpeaking !== currentSpeaking || newWriting !== currentWriting))

    // Bài test đầu vào phản ánh trình độ hiện tại nên luôn đề xuất cập nhật hồ sơ (kể cả khi thấp hơn);
    // đề luyện thi thường chỉ đề xuất khi tổng điểm cao hơn hồ sơ
    const shouldShowUpgradeModal =
      !hasDismissedUpgrade &&
      Boolean(user) &&
      (isPlacementExam ? isDifferent : isHigher) &&
      (newTotal > 0 || (is4SkillsExam && (newSpeaking > 0 || newWriting > 0)))

    return (
      <>
        <ToeicExamResult
          results={results}
          questions={allQuestions}
          userAnswers={state.answers}
          evaluatedAnswers={evaluatedAnswers}
          isEvaluatingAI={isSubmittingAttempt}
          recommendedCourses={recommendedCourses}
          targetBand={targetBand}
          levelLabel={levelLabel}
          isLoadingRecommendations={isLoadingRecommendations}
          isPlacement={isPlacementExam}
          onRetry={handleRetryExam}
          onChooseAnother={handleChooseAnother}
        />
        {shouldShowUpgradeModal && (
          <UserScoreUpgradeModal
            open={shouldShowUpgradeModal}
            onClose={() => setHasDismissedUpgrade(true)}
            variant={isPlacementExam ? 'placement' : 'record'}
            examTitle={examData?.title || tUi('Đề thi TOEIC')}
            currentScores={{
              total: currentTotal,
              listening: currentListening,
              reading: currentReading,
              speaking: currentSpeaking,
              writing: currentWriting,
              skillsType: is4SkillsExam ? '4SKILLS' : '2SKILLS',
            }}
            newScores={{
              total: newTotal,
              listening: newListening,
              reading: newReading,
              speaking: newSpeaking,
              writing: newWriting,
              skillsType: is4SkillsExam ? '4SKILLS' : '2SKILLS',
            }}
            currentTargetScore={currentModeTarget > 0 ? currentModeTarget : undefined}
            onConfirm={handleConfirmUpgrade}
          />
        )}
      </>
    )
  }

  if (!state.started && !state.submitted) {
    return (
      <div className="min-h-[calc(100vh-72px)] bg-surface-secondary">
        <TestRunnerStartConfirmModal
          isOpen
          title={examData?.title || tUi('Đề thi TOEIC')}
          description={examData?.description}
          durationMinutes={
            examData?.duration_minutes || (is4SkillsExam ? 60 : 40)
          }
          totalQuestions={allQuestions.length}
          is4Skills={is4SkillsExam}
          skillsText={
            is4SkillsExam
              ? tUi('4 Kỹ năng (Nghe, Đọc, Nói, Viết)')
              : tUi('2 Kỹ năng (Nghe & Đọc)')
          }
          onCancel={() => navigate('/placement-test')}
          onConfirmStart={startExam}
        />
      </div>
    )
  }

  const effectiveQuestionIndex =
    activeStage && !activeStage.questionIndices.includes(state.currentQuestionIndex)
      ? activeStage.firstIndex
      : state.currentQuestionIndex
  const currentQuestion = allQuestions[effectiveQuestionIndex]

  const stagePositionZeroBased = activeStage
    ? Math.max(0, activeStage.questionIndices.indexOf(effectiveQuestionIndex))
    : 0
  const posInStage = stagePositionZeroBased + 1
  const activeStageTotal = activeStage ? activeStage.questionIndices.length : allQuestions.length
  const isFinalStage = stages.length === 0 || safeActiveStageIndex >= stages.length - 1
  const activeStageLabel = activeStage
    ? isVietnamese
      ? activeStage.labelVi
      : activeStage.labelEn
    : undefined
  const nextStageLabel = nextStage
    ? isVietnamese
      ? nextStage.labelVi
      : nextStage.labelEn
    : undefined
  const previousStageLabel = previousStage
    ? isVietnamese
      ? previousStage.labelVi
      : previousStage.labelEn
    : undefined
  const answeredInActiveStage = activeStage
    ? countAnsweredInStage(activeStage, allQuestions, state.answers)
    : answeredCount

  const isSpeaking =
    currentQuestion?.questionType === 'SPEAKING' ||
    currentQuestion?.skillType === 'SPEAKING' ||
    Number(currentQuestion?.partNumber) === 8 ||
    String(currentQuestion?.partNumber ?? '').toLowerCase().includes('speak')

  const isWriting =
    !isSpeaking &&
    (currentQuestion?.questionType === 'WRITING' ||
      currentQuestion?.questionType === 'ESSAY' ||
      currentQuestion?.skillType === 'WRITING' ||
      Number(currentQuestion?.partNumber) === 9 ||
      String(currentQuestion?.partNumber ?? '').toLowerCase().includes('writ'))

  const hasExplicitPart =
    !isWriting &&
    !isSpeaking &&
    typeof currentQuestion?.partNumber === 'number' &&
    currentQuestion.partNumber >= 1 &&
    currentQuestion.partNumber <= 7

  const currentPart = hasExplicitPart ? (currentQuestion.partNumber as number) : undefined
  const partName = hasExplicitPart && currentPart ? `Part ${currentPart}` : undefined

  const partTip = isWriting
    ? isVietnamese
      ? 'Đảm bảo cấu trúc bài viết rõ ràng, đủ luận điểm và đạt tối thiểu số từ yêu cầu.'
      : 'Ensure clear structure, coherence, and meet the minimum word count.'
    : isSpeaking
      ? isVietnamese
        ? 'Nói to rõ ràng, tự nhiên, bám sát các ý trọng tâm trong đề bài.'
        : 'Speak clearly, naturally, and cover all required prompt points.'
      : hasExplicitPart && currentPart
        ? PART_TIPS[currentPart]
        : undefined

  const partTiming = hasExplicitPart && currentPart ? PART_TIMINGS[currentPart] : undefined
  const safeRemainingSeconds = Math.max(0, state.timeRemaining)

  return (
    // Khóa chiều cao theo màn hình (trừ thanh header 72px của app): header đề thi + đồng hồ + stepper
    // luôn cố định, chỉ vùng câu hỏi cuộn bên trong khi nội dung dài
    <div className="flex h-[calc(100dvh-72px)] flex-col overflow-hidden bg-surface-secondary">
      <ToeicExamHeader
        title={examData?.title || 'TOEIC Exam'}
        currentQuestionIndex={effectiveQuestionIndex}
        totalQuestions={allQuestions.length}
        stageLabel={activeStageLabel}
        stagePosition={showStageIntro ? undefined : posInStage}
        stageTotal={showStageIntro ? undefined : activeStageTotal}
        timedMode={state.timedMode}
        timeRemaining={safeRemainingSeconds}
        timerPaused={isSubmittingAttempt}
        submitDisabled={isSubmittingAttempt}
        submitLabel={isSubmittingAttempt ? (isVietnamese ? 'Đã nộp bài' : 'Submitted') : undefined}
        isVietnamese={isVietnamese}
        onBackToModeSelect={handleBackClick}
        onSubmit={() => { if (!isSubmittingAttempt) setShowSubmitConfirm(true) }}
      />

      <ToeicExamStepper
        stages={stages}
        activeStageIndex={safeActiveStageIndex}
        questions={allQuestions}
        answers={state.answers}
        showStageIntro={showStageIntro}
        isVietnamese={isVietnamese}
        onRequestAdvanceStage={() => setShowStageAdvanceConfirm(true)}
        onRequestSubmitExam={() => setShowSubmitConfirm(true)}
      />

      <div ref={contentScrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      {showStageIntro && activeStage ? (
        <ToeicStageIntroCard
          stage={activeStage}
          stageIndex={safeActiveStageIndex}
          totalStages={stages.length}
          previousStageLabel={previousStageLabel}
          isVietnamese={isVietnamese}
          onStartStage={() => setShowStageIntro(false)}
        />
      ) : (
        <div className="w-full grid gap-6 p-4 sm:p-6 lg:p-8 lg:grid-cols-[1fr_320px]">
          {currentQuestion && (
            <ToeicQuestionCard
              question={currentQuestion}
              currentPart={currentPart}
              partName={partName}
              partTip={partTip}
              selectedOption={state.answers[currentQuestion.questionNumber]}
              isFlagged={state.flagged.includes(currentQuestion.questionNumber)}
              showAnswer={state.showAnswer}
              isSubmitted={state.submitted || isSubmittingAttempt || (state.timedMode && state.timeRemaining <= 0)}
              currentIndex={effectiveQuestionIndex}
              totalQuestions={allQuestions.length}
              canPrev={posInStage > 1}
              isLastInStage={posInStage >= activeStageTotal}
              isFinalStage={isFinalStage}
              currentStageLabel={activeStageLabel}
              nextStageLabel={nextStageLabel}
              onSelectAnswer={handleSelectAnswer}
              onToggleFlag={toggleFlag}
              onPrev={() => {
                if (!activeStage) return
                const prevIndex = activeStage.questionIndices[stagePositionZeroBased - 1]
                if (prevIndex !== undefined) guardedGoToQuestion(prevIndex)
              }}
              onNext={() => {
                if (!activeStage) return
                const nextIndex = activeStage.questionIndices[stagePositionZeroBased + 1]
                if (nextIndex !== undefined) guardedGoToQuestion(nextIndex)
              }}
              onAdvanceStage={() => setShowStageAdvanceConfirm(true)}
              onSubmitExam={() => setShowSubmitConfirm(true)}
            />
          )}

          <ToeicQuestionNav
            questions={allQuestions}
            stageQuestionIndices={activeStage?.questionIndices}
            stageLabel={activeStageLabel}
            answers={state.answers}
            flagged={state.flagged}
            currentIndex={effectiveQuestionIndex}
            currentPart={currentPart}
            partTiming={partTiming}
            onGoToQuestion={guardedGoToQuestion}
          />
        </div>
      )}
      </div>

      {activeStage && nextStage && (
        <ToeicStageAdvanceModal
          isOpen={showStageAdvanceConfirm}
          currentStage={activeStage}
          nextStage={nextStage}
          answeredInStage={answeredInActiveStage}
          stageTotal={activeStageTotal}
          isVietnamese={isVietnamese}
          onCancel={() => setShowStageAdvanceConfirm(false)}
          onConfirmAdvance={handleConfirmAdvanceStage}
        />
      )}

      <TestRunnerSubmitConfirmModal
        isOpen={showSubmitConfirm}
        totalQuestions={allQuestions.length}
        answeredCount={answeredCount}
        unansweredCount={Math.max(0, allQuestions.length - answeredCount)}
        timeLeftFormatted={formatExamTimeLeft(safeRemainingSeconds)}
        isSaving={isSubmittingAttempt}
        onCancel={() => setShowSubmitConfirm(false)}
        onConfirmSubmit={async () => {
          setShowSubmitConfirm(false)
          await handleSubmitAttemptAsync()
        }}
      />

      <TestRunnerExitConfirmModal
        isOpen={showExitConfirm}
        isSaving={isExiting}
        answeredCount={answeredCount}
        onCancel={() => {
          if (!isExiting) {
            pendingNavigationRef.current = null
            setShowExitConfirm(false)
          }
        }}
        onConfirmExit={handleConfirmExit}
      />

      {isSubmittingAttempt && (
        <ViewportOverlay
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[150] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-6 sm:p-7 text-center shadow-2xl space-y-4">
            <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <Sparkles className="h-4 w-4 text-amber-500 absolute -top-1 -right-1 animate-pulse" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-black text-text-primary">
                {isVietnamese ? 'Đang nộp bài và chấm điểm AI' : 'Submitting & Grading with AI'}
              </h3>
              <p className="text-xs leading-relaxed text-text-secondary">
                {isVietnamese
                  ? 'Hệ thống đang nộp bài và chấm điểm AI (Speaking/Writing có thể mất 15–45 giây). Kết quả sẽ tự động hiển thị nếu bạn ở lại, hoặc bạn có thể quay về học tiếp khi chấm nền.'
                  : 'Submitting your exam and running AI evaluation (Speaking/Writing may take 15–45 seconds). Results will appear here if you wait, or you can return and continue while grading runs in the background.'}
              </p>
            </div>
            {showBackgroundExitOption && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleBackgroundExitWhileGrading}
                className="w-full cursor-pointer"
              >
                {isVietnamese
                  ? 'Quay về & tiếp tục học khi chấm nền'
                  : 'Back & continue while grading in background'}
              </Button>
            )}
          </div>
        </ViewportOverlay>
      )}
    </div>
  )
}
