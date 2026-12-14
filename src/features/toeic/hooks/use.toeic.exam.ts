// Hook quản lý trạng thái thi TOEIC, đồng hồ đếm ngược, chấm điểm và gợi ý khóa học.
'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { courseService } from '@/features/courses/services/course.service'
import { examService, type BackendToeicExam } from '@/features/toeic/services/exam.service'
import { useToeicExamDetailQuery } from '@/features/toeic/hooks/use.toeic.query'
import { toeicKeys } from '@/features/toeic/keys/toeic.keys'
import { progressKeys } from '@/features/progress/keys/progress.keys'
import { refreshGamificationAfterActivity } from '@/features/progress/utils/gamification-refresh'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useNavigate } from '@/lib/navigation'
import type { Course } from '@/types/api.types'
import type { ToeicQuestion } from '@/features/toeic/types/toeic'
import type { ExamResultMetrics } from '@/features/toeic/components/toeic.exam.result'
import type { AttemptAiFeedback } from '@/features/toeic/components/attempt.question.item'
import { parseQuestionsFromExamData } from '@/features/toeic/helpers/toeic.question.parser'
import { calculateToeicExamResults } from '@/features/toeic/helpers/toeic.score.helper'
import {
  buildToeicExamStages,
  resolveInitialStageIndex,
  sortQuestionsByStageOrder,
} from '@/features/toeic/helpers/toeic.exam.stages'
import { Analytics } from '@/lib/posthog'
import { useLanguage } from '@/hooks/use.language'
import { toast } from '@/store/toast.store'
import { resolveExamClock } from '@/lib/exam-clock'
import { tUi } from '@/i18n/ui.text'

function resolveExamDurationSeconds(
  examData: BackendToeicExam | null | undefined,
  examId?: string
): number {
  if (typeof examData?.duration_minutes === 'number' && examData.duration_minutes > 0) {
    return examData.duration_minutes * 60
  }

  const is4SkillsPlacement = Boolean(
    examData?.skills_enabled === 'ALL' ||
    examData?.skills_enabled === 'LRSW' ||
    examData?.skills_enabled === '4SKILLS' ||
    examData?.placement_type === '4SKILLS' ||
    (typeof examId === 'string' && (examId.includes('4skills') || examId.includes('full')))
  )
  const is2SkillsPlacement = Boolean(
    examData?.skills_enabled === 'LR' ||
    examData?.placement_type === '2SKILLS' ||
    (typeof examId === 'string' && (examId.includes('2skills') || examId.includes('lr')))
  )

  const expectedMinutes = is4SkillsPlacement ? 60 : is2SkillsPlacement ? 40 : 120
  return expectedMinutes * 60
}

export type PracticeMode = 'FULL' | 'LISTENING' | 'READING' | 'PART'

export interface EvaluatedAnswerItem {
  whisper_transcript?: string
  ai_score?: number
  ai_feedback?: AttemptAiFeedback
  is_correct?: boolean
}

export interface ExamState {
  mode: PracticeMode
  selectedParts: number[]
  currentQuestionIndex: number
  answers: Record<number, string>
  flagged: number[]
  timeRemaining: number
  started: boolean
  submitted: boolean
  showAnswer: boolean
  timedMode: boolean
}

export function useToeicExam(examId?: string, autoStart = false) {
  const { isVietnamese } = useLanguage()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: examData = null, isLoading: isLoadingExam } = useToeicExamDetailQuery(
    examId || '',
    Boolean(examId)
  )
  const [allQuestions, setAllQuestions] = useState<ToeicQuestion[]>(() =>
    examData
      ? sortQuestionsByStageOrder(parseQuestionsFromExamData(examData, [1, 2, 3, 4, 5, 6, 7]))
      : []
  )
  const [state, setState] = useState<ExamState>({
    mode: 'FULL',
    selectedParts: [1, 2, 3, 4, 5, 6, 7],
    currentQuestionIndex: 0,
    answers: {},
    flagged: [],
    timeRemaining: 120 * 60,
    started: autoStart,
    submitted: false,
    showAnswer: false,
    timedMode: true,
  })
  const [restoredAnswersSnapshot, setRestoredAnswersSnapshot] = useState<{
    answers: Record<number, string>
    version: number
  } | null>(null)

  const [evaluatedAnswers, setEvaluatedAnswers] = useState<Record<number, EvaluatedAnswerItem>>({})
  const [backendScaledScores, setBackendScaledScores] = useState<{
    total?: number
    listening?: number
    reading?: number
    speaking?: number
    writing?: number
    swTotal?: number
  } | null>(null)
  const [isSubmittingAttempt, setIsSubmittingAttempt] = useState<boolean>(false)
  const [resumedGradingAttemptId, setResumedGradingAttemptId] = useState<string | null>(null)

  const [recommendedCourses, setRecommendedCourses] = useState<
    (Course & { recommendation_reason?: string; match_score?: number })[]
  >([])
  const [targetBand, setTargetBand] = useState<string>('')
  const [levelLabel, setLevelLabel] = useState<string>('')
  const [isLoadingRecommendations, setIsLoadingRecommendations] = useState<boolean>(false)

  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const attemptIdRef = useRef<string | null>(null)
  const initializedExamIdRef = useRef<string | null>(null)
  const expiresAtMsRef = useRef<number | null>(null)
  const warnedFiveMinRef = useRef(false)
  const warnedOneMinRef = useRef(false)
  const hasAutoSubmittedTimeoutRef = useRef(false)
  const isSubmittingAttemptBackendRef = useRef(false)
  const hasCompletedBackendSubmissionRef = useRef(false)
  const mountedRef = useRef(true)
  const backgroundedSubmitRef = useRef(false)
  const handleSubmitAttemptAsyncRef = useRef<() => Promise<boolean>>(async () => false)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const detachSubmittingToBackground = useCallback(() => {
    backgroundedSubmitRef.current = true
    if (mountedRef.current) {
      setIsSubmittingAttempt(false)
    }
  }, [])

  const restoreAttemptClock = useCallback((attempt: {
    attempt_id: string; expires_at?: string; submitted_at?: string; is_submitting?: boolean; status?: string
  }) => {
    const clock = resolveExamClock(attempt.expires_at, resolveExamDurationSeconds(examData, examId), Date.now(), {
      status: attempt.is_submitting ? 'AWAITING_GRADING' : attempt.status || 'IN_PROGRESS',
      submitted_at: attempt.submitted_at,
    })
    expiresAtMsRef.current = clock.deadlineMs
    if (attempt.is_submitting) {
      isSubmittingAttemptBackendRef.current = true
      setResumedGradingAttemptId(attempt.attempt_id)
      setIsSubmittingAttempt(true)
    }
    return clock.remaining
  }, [examData, examId])

  // Reopening an in-flight submission observes the existing grading job, without submitting again.
  useEffect(() => {
    if (!resumedGradingAttemptId || !examId) return
    let cancelled = false
    let nextPoll: ReturnType<typeof setTimeout> | undefined
    const poll = async () => {
      try {
        const active = await examService.getActiveExamAttempt(examId)
        if (cancelled) return
        if (!active || active.attempt_id !== resumedGradingAttemptId || active.is_expired) {
          navigate(`/exam-history/${resumedGradingAttemptId}`)
          return
        }
        if (!active.is_submitting) {
          // The server released a failed grading request; retry uses the original exam deadline.
          isSubmittingAttemptBackendRef.current = false
          const remaining = restoreAttemptClock(active)
          setState(prev => ({ ...prev, timeRemaining: remaining }))
          setResumedGradingAttemptId(null)
          setIsSubmittingAttempt(false)
          return
        }
      } catch {
        // A status request failing does not resume the learner's clock.
      }
      if (!cancelled) nextPoll = setTimeout(poll, 3000)
    }
    void poll()
    return () => { cancelled = true; if (nextPoll) clearTimeout(nextPoll) }
  }, [resumedGradingAttemptId, examId, navigate, restoreAttemptClock])

  const restoreInterimAnswers = useCallback(
    (
      questions: ToeicQuestion[],
      interim?: Array<{ question_id: string; selected_option?: string; question_number?: number }>
    ) => {
      if (!Array.isArray(interim) || interim.length === 0) return {}
      const restored: Record<number, string> = {}
      interim.forEach((item) => {
        if (!item.selected_option) return
        const matched =
          questions.find((q) => q.id === item.question_id) ||
          (item.question_number
            ? questions.find((q) => q.questionNumber === item.question_number)
            : undefined)
        const targetNum = matched?.questionNumber ?? item.question_number
        if (targetNum) {
          restored[targetNum] = item.selected_option
        }
      })
      return restored
    },
    []
  )

  const initiateBackendAttempt = useCallback(
    (exam: BackendToeicExam, targetExamId: string, questionsForRestore?: ToeicQuestion[]) => {
      const isSystemPlacement = Boolean(
        exam.is_system_placement ||
        exam.placement_type ||
        Boolean(exam.code && exam.code.includes('placement')) ||
        exam.title?.toLowerCase().includes('đầu vào') ||
        exam.title?.toLowerCase().includes('placement') ||
        targetExamId.includes('placement')
      )

      const authUser = useAuthStore.getState().user
      if (authUser && !attemptIdRef.current) {
        examService
          .startExamAttempt(targetExamId, {
            attempt_type: isSystemPlacement ? 'PLACEMENT' : 'FULL_TEST',
          })
          .then((attemptRes) => {
            if (attemptRes && attemptRes.attempt_id) {
              attemptIdRef.current = attemptRes.attempt_id
              const targetQuestions = questionsForRestore || allQuestions
              const restored = restoreInterimAnswers(targetQuestions, attemptRes.interim_answers)
              const hasRestoredAnswers = Object.keys(restored).length > 0
              if (isSubmittingAttemptBackendRef.current) return
              const remainingSeconds = restoreAttemptClock(attemptRes)

              let resumedQuestionIndex: number | undefined
              if (hasRestoredAnswers) {
                const stages = buildToeicExamStages(targetQuestions)
                const initialStageIdx = resolveInitialStageIndex(stages, targetQuestions, restored)
                resumedQuestionIndex = stages[initialStageIdx]?.firstIndex ?? 0
                setRestoredAnswersSnapshot((prev) => ({
                  answers: restored,
                  version: (prev?.version ?? 0) + 1,
                }))
              }

              if (hasRestoredAnswers || remainingSeconds !== undefined) {
                setState((prev) => ({
                  ...prev,
                  answers: hasRestoredAnswers ? { ...restored, ...prev.answers } : prev.answers,
                  currentQuestionIndex: resumedQuestionIndex ?? prev.currentQuestionIndex,
                  timeRemaining: remainingSeconds ?? prev.timeRemaining,
                }))
              }
            }
          })
          .catch(() => {})
      }
    },
    [allQuestions, restoreAttemptClock, restoreInterimAnswers]
  )

  useEffect(() => {
    if (!examData || initializedExamIdRef.current === examData._id) return

    initializedExamIdRef.current = examData._id
    const allParts = [1, 2, 3, 4, 5, 6, 7]
    const questions = sortQuestionsByStageOrder(parseQuestionsFromExamData(examData, allParts))
    setAllQuestions(questions)

    const time = resolveExamDurationSeconds(examData, examId)
    expiresAtMsRef.current = autoStart ? Date.now() + time * 1000 : null
    warnedFiveMinRef.current = false
    warnedOneMinRef.current = false
    hasAutoSubmittedTimeoutRef.current = false
    setRestoredAnswersSnapshot(null)

    if (typeof window !== 'undefined' && examId) {
      try {
        localStorage.removeItem(`lingo_toeic_draft_${examId}`)
      } catch {}
    }

    setState({
      mode: 'FULL',
      selectedParts: allParts,
      currentQuestionIndex: 0,
      answers: {},
      flagged: [],
      timeRemaining: time,
      started: autoStart,
      submitted: false,
      showAnswer: false,
      timedMode: true,
    })

    if (autoStart && examId) {
      initiateBackendAttempt(examData, examId, questions)
      if (typeof window !== 'undefined' && window.location.search.includes('autostart=')) {
        const nextUrl = new URL(window.location.href)
        nextUrl.searchParams.delete('autostart')
        window.history.replaceState(null, '', `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`)
      }
    } else if (examId && useAuthStore.getState().user) {
      examService
        .getActiveExamAttempt(examId)
        .then((activeRes) => {
          if (!activeRes || activeRes.is_expired || !activeRes.attempt_id) return
          attemptIdRef.current = activeRes.attempt_id
          const restored = restoreInterimAnswers(questions, activeRes.interim_answers)
          const anchoredRemaining = restoreAttemptClock(activeRes)
          const remaining = anchoredRemaining ?? time
          if (anchoredRemaining === undefined) {
            expiresAtMsRef.current = Date.now() + time * 1000
          }

          const hasRestoredAnswers = Object.keys(restored).length > 0
          const stages = buildToeicExamStages(questions)
          const initialStageIdx = hasRestoredAnswers
            ? resolveInitialStageIndex(stages, questions, restored)
            : 0
          const resumedFirstIndex = stages[initialStageIdx]?.firstIndex ?? 0

          if (hasRestoredAnswers) {
            setRestoredAnswersSnapshot((prev) => ({
              answers: restored,
              version: (prev?.version ?? 0) + 1,
            }))
          }

          setState((prev) => ({
            ...prev,
            started: true,
            currentQuestionIndex: resumedFirstIndex,
            answers: { ...restored, ...prev.answers },
            timeRemaining: remaining,
          }))
        })
        .catch(() => {})
    }
  }, [examData, examId, autoStart, restoreAttemptClock, initiateBackendAttempt, restoreInterimAnswers])

  const startExam = useCallback(() => {
    const durationSeconds = resolveExamDurationSeconds(examData, examId)
    if (!expiresAtMsRef.current) {
      expiresAtMsRef.current = Date.now() + durationSeconds * 1000
    }
    warnedFiveMinRef.current = false
    warnedOneMinRef.current = false
    hasAutoSubmittedTimeoutRef.current = false

    setState((prev) => {
      if (prev.started) return prev
      const remaining = expiresAtMsRef.current
        ? Math.max(0, Math.ceil((expiresAtMsRef.current - Date.now()) / 1000))
        : durationSeconds
      return { ...prev, started: true, timeRemaining: remaining }
    })

    if (!examData || !examId) return
    initiateBackendAttempt(examData, examId, allQuestions)
  }, [examData, examId, allQuestions, initiateBackendAttempt])

  const calculateResults = useCallback((): ExamResultMetrics => {
    const computed = calculateToeicExamResults(allQuestions, state.answers, evaluatedAnswers)
    if (!backendScaledScores) return computed
    const speaking = backendScaledScores.speaking ?? computed.estimatedSpeaking
    const writing = backendScaledScores.writing ?? computed.estimatedWriting
    const swTotalScaled =
      backendScaledScores.swTotal ??
      (speaking !== undefined || writing !== undefined
        ? (speaking ?? 0) + (writing ?? 0)
        : computed.swTotalScaled)
    return {
      ...computed,
      estimatedTotal: backendScaledScores.total ?? computed.estimatedTotal,
      estimatedListening: backendScaledScores.listening ?? computed.estimatedListening,
      estimatedReading: backendScaledScores.reading ?? computed.estimatedReading,
      estimatedSpeaking: speaking,
      estimatedWriting: writing,
      swTotalScaled,
    }
  }, [allQuestions, state.answers, evaluatedAnswers, backendScaledScores])

  const submitAttemptToBackend = useCallback(async (options?: { background?: boolean }): Promise<boolean> => {
    if (isSubmittingAttemptBackendRef.current) return false
    if (hasCompletedBackendSubmissionRef.current) return true
    const { user } = useAuthStore.getState()
    if (!user) {
      toast.error(tUi('Vui lòng đăng nhập để nộp bài thi và lưu kết quả vào hệ thống!'))
      return false
    }

    const isSystemPlacement = Boolean(
      examData?.is_system_placement ||
      examData?.placement_type ||
      Boolean(examData?.code && examData.code.includes('placement')) ||
      examData?.title?.toLowerCase().includes('đầu vào') ||
      examData?.title?.toLowerCase().includes('placement') ||
      examId?.includes('placement')
    )

    const formattedAnswers = allQuestions
      .filter((q) => {
        const answerValue = state.answers[q.questionNumber]
        return typeof answerValue === 'string' && answerValue.trim().length > 0
      })
      .map((q) => ({
        question_id: q.id,
        selected_option: state.answers[q.questionNumber],
      }))

    const totalSeconds = resolveExamDurationSeconds(examData, examId)
    const remainingNow = expiresAtMsRef.current
      ? Math.max(0, Math.ceil((expiresAtMsRef.current - Date.now()) / 1000))
      : state.timeRemaining
    const timeSpent = Math.max(1, totalSeconds - remainingNow)

    let didSubmit = false
    let hydratedQuestions = allQuestions
    let nextEvalMap: Record<number, EvaluatedAnswerItem> = evaluatedAnswers
    let nextScaledScores: {
      total?: number
      listening?: number
      reading?: number
      speaking?: number
      writing?: number
      swTotal?: number
    } | null = null

    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current)
      syncTimeoutRef.current = null
    }

    const isForeground = () => mountedRef.current && !backgroundedSubmitRef.current

    try {
      backgroundedSubmitRef.current = Boolean(options?.background)
      isSubmittingAttemptBackendRef.current = true
      setState(prev => ({ ...prev, timeRemaining: remainingNow }))
      if (isForeground()) setIsSubmittingAttempt(true)
      let currentAttemptId = attemptIdRef.current
      if (!currentAttemptId && examId) {
        const newAttempt = await examService.startExamAttempt(examId, {
          attempt_type: isSystemPlacement ? 'PLACEMENT' : 'FULL_TEST',
        })
        if (newAttempt && newAttempt.attempt_id) {
          currentAttemptId = newAttempt.attempt_id
          attemptIdRef.current = currentAttemptId
        }
      }
      if (!currentAttemptId) {
        toast.error(tUi('Không thể khởi tạo phiên thi trên hệ thống. Vui lòng thử lại.'))
        return false
      }
      const submitRes = await examService.submitExamAttempt(currentAttemptId, formattedAnswers, timeSpent)
      hasCompletedBackendSubmissionRef.current = true
      didSubmit = true
      if (submitRes && typeof submitRes === 'object') {
        const submitObj = submitRes as Record<string, unknown>
        if (
          typeof submitObj.total_scaled_score === 'number' ||
          typeof submitObj.listening_scaled_score === 'number' ||
          typeof submitObj.reading_scaled_score === 'number' ||
          typeof submitObj.speaking_scaled_score === 'number' ||
          typeof submitObj.writing_scaled_score === 'number' ||
          typeof submitObj.sw_total_scaled_score === 'number'
        ) {
          nextScaledScores = {
            total: typeof submitObj.total_scaled_score === 'number' ? submitObj.total_scaled_score : undefined,
            listening: typeof submitObj.listening_scaled_score === 'number' ? submitObj.listening_scaled_score : undefined,
            reading: typeof submitObj.reading_scaled_score === 'number' ? submitObj.reading_scaled_score : undefined,
            speaking: typeof submitObj.speaking_scaled_score === 'number' ? submitObj.speaking_scaled_score : undefined,
            writing: typeof submitObj.writing_scaled_score === 'number' ? submitObj.writing_scaled_score : undefined,
            swTotal: typeof submitObj.sw_total_scaled_score === 'number' ? submitObj.sw_total_scaled_score : undefined,
          }
          if (isForeground()) setBackendScaledScores(nextScaledScores)
        }

        if (Array.isArray(submitObj.answers)) {
          const rawAnswers = submitObj.answers as Array<Record<string, unknown>>
          const evalMap: Record<number, EvaluatedAnswerItem> = {}
          const keyByNumber = new Map<number, { correctOption: string; explanation?: string }>()
          const keyById = new Map<string, { correctOption: string; explanation?: string }>()

          rawAnswers.forEach((ans) => {
            const qNum = typeof ans.question_number === 'number' ? ans.question_number : Number(ans.question_number)
            const qId = typeof ans.question_id === 'string' ? ans.question_id : ''
            const correctOpt = String(ans.correct_option || ans.correct_answer || '').trim().toUpperCase()
            const explanation = typeof ans.explanation === 'string' && ans.explanation.trim()
              ? ans.explanation.trim()
              : undefined

            if (correctOpt || explanation) {
              if (qNum) keyByNumber.set(qNum, { correctOption: correctOpt, explanation })
              if (qId) keyById.set(qId, { correctOption: correctOpt, explanation })
            }

            if (qNum) {
              evalMap[qNum] = {
                whisper_transcript: typeof ans.whisper_transcript === 'string' ? ans.whisper_transcript : undefined,
                ai_score: typeof ans.ai_score === 'number' ? ans.ai_score : undefined,
                ai_feedback: ans.ai_feedback as EvaluatedAnswerItem['ai_feedback'],
                is_correct: typeof ans.is_correct === 'boolean' ? ans.is_correct : undefined,
              }
            }
          })

          nextEvalMap = evalMap
          if (isForeground()) setEvaluatedAnswers(evalMap)

          if (keyByNumber.size > 0 || keyById.size > 0) {
            hydratedQuestions = allQuestions.map((q) => {
              const matched = keyById.get(q.id) || keyByNumber.get(q.questionNumber)
              if (!matched) return q
              return {
                ...q,
                correctOption: matched.correctOption || q.correctOption,
                explanationEn: matched.explanation || q.explanationEn,
              }
            })
            if (isForeground()) setAllQuestions(hydratedQuestions)
          }
        }
      }
      void queryClient.invalidateQueries({ queryKey: toeicKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['toeic-active-placement-exams'] })
      void queryClient.invalidateQueries({ queryKey: ['user', 'profile'] })
      void queryClient.invalidateQueries({ queryKey: progressKeys.examHistory() })
      void queryClient.invalidateQueries({ queryKey: progressKeys.examProfile() })
      void queryClient.invalidateQueries({ queryKey: progressKeys.testAttempts() })
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
      refreshGamificationAfterActivity(queryClient)
    } catch {
      toast.error(tUi('Không thể lưu kết quả bài thi lên hệ thống. Vui lòng kiểm tra kết nối và thử lại.'))
      return false
    } finally {
      isSubmittingAttemptBackendRef.current = false
      if (mountedRef.current) setIsSubmittingAttempt(false)
    }

    const computedRes = calculateToeicExamResults(hydratedQuestions, state.answers, nextEvalMap)
    const res: ExamResultMetrics = {
      ...computedRes,
      estimatedTotal: nextScaledScores?.total ?? computedRes.estimatedTotal,
      estimatedListening: nextScaledScores?.listening ?? computedRes.estimatedListening,
      estimatedReading: nextScaledScores?.reading ?? computedRes.estimatedReading,
      estimatedSpeaking: nextScaledScores?.speaking ?? computedRes.estimatedSpeaking,
      estimatedWriting: nextScaledScores?.writing ?? computedRes.estimatedWriting,
    }

    Analytics.examSubmitted({
      examId: examId || '',
      examTitle: examData?.title || '',
      totalScore: res.estimatedTotal,
      listeningScore: res.estimatedListening,
      readingScore: res.estimatedReading,
      mode: state.timedMode ? 'timed' : 'practice',
    })

    if (!isForeground()) {
      toast.info(
        isVietnamese
          ? 'Bài thi đã chấm xong! Bạn có thể xem kết quả trong Lịch sử bài kiểm tra hoặc mục Thông báo.'
          : 'Your exam has been graded! You can view the result in Exam History or Notifications.'
      )
      return false
    }

    setIsLoadingRecommendations(true)
    const weakSkills: string[] = []
    if (res.listeningTotal > 0 && res.listeningCorrect / res.listeningTotal < 0.6) weakSkills.push('LISTENING')
    if (res.readingTotal > 0 && res.readingCorrect / res.readingTotal < 0.6) weakSkills.push('READING')
    if (typeof res.estimatedSpeaking === 'number' && res.estimatedSpeaking < 100) weakSkills.push('SPEAKING')
    if (typeof res.estimatedWriting === 'number' && res.estimatedWriting < 100) weakSkills.push('WRITING')

    courseService
      .getRecommendedCourses({
        total_score: res.estimatedTotal,
        listening_score: res.estimatedListening,
        reading_score: res.estimatedReading,
        weak_skills: weakSkills,
      })
      .then((coursesRes) => {
        if (mountedRef.current && coursesRes?.recommendations) {
          setRecommendedCourses(coursesRes.recommendations)
          setTargetBand(coursesRes.target_band || '')
          setLevelLabel(coursesRes.level_label || '')
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mountedRef.current) setIsLoadingRecommendations(false)
      })

    return didSubmit
  }, [allQuestions, evaluatedAnswers, examData, examId, isVietnamese, queryClient, state.answers, state.timeRemaining, state.timedMode])

  useEffect(() => {
    if (!state.submitted) return

    const isSystemPlacement = Boolean(
      examData?.is_system_placement ||
      examData?.placement_type ||
      Boolean(examData?.code && examData.code.includes('placement')) ||
      examData?.title?.toLowerCase().includes('đầu vào') ||
      examData?.title?.toLowerCase().includes('placement') ||
      examId?.includes('placement')
    )

    if (isSystemPlacement) {
      void queryClient.invalidateQueries({ queryKey: ['user', 'profile'] })
      void queryClient.invalidateQueries({ queryKey: ['toeic-active-placement-exams'] })
    }
  }, [state.submitted, examData, examId, queryClient])

  const handleSubmitAttemptAsync = useCallback(async (options?: { background?: boolean }): Promise<boolean> => {
    const submittedOk = await submitAttemptToBackend(options)
    if (submittedOk && mountedRef.current && !backgroundedSubmitRef.current) {
      setState((prev) => ({ ...prev, submitted: true, showAnswer: true }))
    }
    return submittedOk
  }, [submitAttemptToBackend])

  useEffect(() => {
    handleSubmitAttemptAsyncRef.current = handleSubmitAttemptAsync
  }, [handleSubmitAttemptAsync])

  useEffect(() => {
    if (!state.started || state.submitted || isSubmittingAttempt || isSubmittingAttemptBackendRef.current || hasCompletedBackendSubmissionRef.current || !state.timedMode || allQuestions.length === 0) return

    if (!expiresAtMsRef.current) {
      const durationSeconds = resolveExamDurationSeconds(examData, examId)
      expiresAtMsRef.current = Date.now() + durationSeconds * 1000
    }

    const syncRemainingTime = () => {
      if (isSubmittingAttemptBackendRef.current || hasCompletedBackendSubmissionRef.current) return
      const deadlineMs = expiresAtMsRef.current
      if (!deadlineMs || hasAutoSubmittedTimeoutRef.current) return

      const remaining = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000))

      setState((prev) => {
        if (prev.submitted || prev.timeRemaining === remaining) return prev
        return { ...prev, timeRemaining: remaining }
      })

      if (remaining > 0 && remaining <= 60 && !warnedOneMinRef.current) {
        warnedOneMinRef.current = true
        warnedFiveMinRef.current = true
        toast.warning(tUi('Chỉ còn 1 phút! Bài thi sẽ tự động nộp khi hết giờ.'))
      } else if (remaining > 60 && remaining <= 300 && !warnedFiveMinRef.current) {
        warnedFiveMinRef.current = true
        toast.warning(tUi('Còn 5 phút cuối cùng của bài thi!'))
      }

      if (remaining === 0 && !hasAutoSubmittedTimeoutRef.current) {
        hasAutoSubmittedTimeoutRef.current = true
        if (timerRef.current) {
          clearInterval(timerRef.current)
          timerRef.current = null
        }
        toast.warning(tUi('Hết thời gian làm bài! Hệ thống đã tự động thu bài và chấm điểm các câu bạn đã làm.'))
        void handleSubmitAttemptAsyncRef.current()
      }
    }

    syncRemainingTime()
    timerRef.current = setInterval(syncRemainingTime, 500)

    const handleVisibilityOrFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      syncRemainingTime()
    }

    window.addEventListener('focus', handleVisibilityOrFocus)
    document.addEventListener('visibilitychange', handleVisibilityOrFocus)

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
      window.removeEventListener('focus', handleVisibilityOrFocus)
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus)
    }
  }, [state.started, state.submitted, state.timedMode, isSubmittingAttempt, allQuestions.length, examData, examId])

  const wasKickedOutRef = useRef(false)
  useEffect(() => {
    const unsubscribe = useAuthStore.subscribe(() => {
      const isKickedOut = useAuthStore.getState().isKickedOut
      if (isKickedOut && !wasKickedOutRef.current && state.started && !state.submitted) {
        wasKickedOutRef.current = true
        toast.warning(
          tUi('Tài khoản của bạn vừa đăng nhập ở thiết bị khác. Hệ thống đã tự động thu bài và chấm điểm các câu đã làm!')
        )
        void handleSubmitAttemptAsync()
      }
    })
    return unsubscribe
  }, [state.started, state.submitted, handleSubmitAttemptAsync])

  const handleSelectAnswer = (optionKey: string) => {
    const currentQ = allQuestions[state.currentQuestionIndex]
    if (!currentQ || state.submitted || isSubmittingAttemptBackendRef.current || hasCompletedBackendSubmissionRef.current) return
    const nextAnswers = { ...state.answers, [currentQ.questionNumber]: optionKey }
    setState((prev) => ({
      ...prev,
      answers: { ...prev.answers, [currentQ.questionNumber]: optionKey },
    }))

    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current)
    syncTimeoutRef.current = setTimeout(() => {
      const currentAttemptId = attemptIdRef.current
      if (!currentAttemptId || isSubmittingAttemptBackendRef.current || hasCompletedBackendSubmissionRef.current) return
      const payload = allQuestions
        .filter((q) => {
          const val = nextAnswers[q.questionNumber]
          return typeof val === 'string' && val.trim().length > 0 && val.length <= 2 * 1024 * 1024
        })
        .map((q) => ({
          question_id: q.id,
          question_number: q.questionNumber,
          selected_option: nextAnswers[q.questionNumber],
        }))
      if (payload.length === 0) return
      const totalSeconds = resolveExamDurationSeconds(examData, examId)
      const remainingNow = expiresAtMsRef.current
        ? Math.max(0, Math.ceil((expiresAtMsRef.current - Date.now()) / 1000))
        : state.timeRemaining
      const spent = Math.max(1, totalSeconds - remainingNow)
      void examService.syncExamAnswers(currentAttemptId, payload, spent).catch(() => {})
    }, 1500)
  }

  useEffect(() => {
    return () => {
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current)
    }
  }, [])

  const goToQuestion = useCallback(
    (index: number) => {
      if (index < 0 || index >= allQuestions.length) return
      setState((prev) => ({ ...prev, currentQuestionIndex: index }))
    },
    [allQuestions.length]
  )

  const toggleFlag = () => {
    const currentQ = allQuestions[state.currentQuestionIndex]
    if (!currentQ) return
    setState((prev) => {
      const nextFlagged = prev.flagged.includes(currentQ.questionNumber)
        ? prev.flagged.filter((q) => q !== currentQ.questionNumber)
        : [...prev.flagged, currentQ.questionNumber]
      return { ...prev, flagged: nextFlagged }
    })
  }

  const handleSubmit = useCallback(() => {
    void handleSubmitAttemptAsync()
  }, [handleSubmitAttemptAsync])

  const handleRetry = useCallback(() => {
    hasCompletedBackendSubmissionRef.current = false
    backgroundedSubmitRef.current = false
    attemptIdRef.current = null
    expiresAtMsRef.current = null
    warnedFiveMinRef.current = false
    warnedOneMinRef.current = false
    hasAutoSubmittedTimeoutRef.current = false
    setRestoredAnswersSnapshot(null)
    setEvaluatedAnswers({})
    setBackendScaledScores(null)
    setAllQuestions((prev) =>
      prev.map((q) => ({ ...q, correctOption: '', explanationEn: undefined }))
    )
    const time = resolveExamDurationSeconds(examData, examId)

    setState({
      mode: 'FULL',
      selectedParts: [1, 2, 3, 4, 5, 6, 7],
      currentQuestionIndex: 0,
      answers: {},
      flagged: [],
      timeRemaining: time,
      started: false,
      submitted: false,
      showAnswer: false,
      timedMode: true,
    })
  }, [examData, examId])

  const handleChooseAnother = () => {
    navigate('/placement-test')
  }

  return {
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
    handleSubmit,
    handleSubmitAttemptAsync,
    detachSubmittingToBackground,
    handleRetry,
    handleChooseAnother,
    calculateResults,
    evaluatedAnswers,
    isSubmittingAttempt,
  }
}
