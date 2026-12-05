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
import { parseQuestionsFromExamData } from '@/features/toeic/helpers/toeic.question.parser'
import { calculateToeicExamResults } from '@/features/toeic/helpers/toeic.score.helper'
import { Analytics } from '@/lib/posthog'
import { toast } from '@/store/toast.store'

export type PracticeMode = 'FULL' | 'LISTENING' | 'READING' | 'PART'

export interface EvaluatedAnswerItem {
  whisper_transcript?: string
  ai_score?: number
  ai_feedback?: {
    pronunciation_score?: number
    fluency_score?: number
    grammar_score?: number
    vocabulary_score?: number
    detailed_comment?: string
    improvement_tips?: string[]
  }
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
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: examData = null, isLoading: isLoadingExam } = useToeicExamDetailQuery(
    examId || '',
    Boolean(examId)
  )
  const [allQuestions, setAllQuestions] = useState<ToeicQuestion[]>(() =>
    examData ? parseQuestionsFromExamData(examData, [1, 2, 3, 4, 5, 6, 7]) : []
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

  const [evaluatedAnswers, setEvaluatedAnswers] = useState<Record<number, EvaluatedAnswerItem>>({})
  const [backendScaledScores, setBackendScaledScores] = useState<{
    total?: number
    listening?: number
    reading?: number
  } | null>(null)
  const [isSubmittingAttempt, setIsSubmittingAttempt] = useState<boolean>(false)

  const [recommendedCourses, setRecommendedCourses] = useState<
    (Course & { recommendation_reason?: string; match_score?: number })[]
  >([])
  const [targetBand, setTargetBand] = useState<string>('')
  const [levelLabel, setLevelLabel] = useState<string>('')
  const [isLoadingRecommendations, setIsLoadingRecommendations] = useState<boolean>(false)

  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const attemptIdRef = useRef<string | null>(null)
  const initializedExamIdRef = useRef<string | null>(null)
  const isSubmittingAttemptBackendRef = useRef(false)
  const hasCompletedBackendSubmissionRef = useRef(false)
  const handleSubmitAttemptAsyncRef = useRef<() => Promise<boolean>>(async () => false)

  const initiateBackendAttempt = useCallback((exam: BackendToeicExam, targetExamId: string) => {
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
          }
        })
        .catch(() => {})
    }
  }, [])

  useEffect(() => {
    if (!examData || initializedExamIdRef.current === examData._id) return

    initializedExamIdRef.current = examData._id
    const allParts = [1, 2, 3, 4, 5, 6, 7]
    const questions = parseQuestionsFromExamData(examData, allParts)
    setAllQuestions(questions)

    const is4SkillsPlacement = Boolean(
      examData.skills_enabled === 'ALL' ||
      examData.placement_type === '4SKILLS' ||
      (typeof examId === 'string' && (examId.includes('4skills') || examId.includes('full')))
    )
    const is2SkillsPlacement = Boolean(
      examData.skills_enabled === 'LR' ||
      examData.placement_type === '2SKILLS' ||
      (typeof examId === 'string' && (examId.includes('2skills') || examId.includes('lr')))
    )

    const expectedPlacementMinutes = is4SkillsPlacement ? 60 : is2SkillsPlacement ? 40 : 120
    const time =
      typeof examData.duration_minutes === 'number' && examData.duration_minutes > 0
        ? examData.duration_minutes * 60
        : expectedPlacementMinutes * 60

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
      initiateBackendAttempt(examData, examId)
      if (typeof window !== 'undefined' && window.location.search.includes('autostart=')) {
        const nextUrl = new URL(window.location.href)
        nextUrl.searchParams.delete('autostart')
        window.history.replaceState(null, '', `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`)
      }
    }
  }, [examData, examId, autoStart, initiateBackendAttempt])

  const startExam = useCallback(() => {
    setState((prev) => {
      if (prev.started) return prev
      return { ...prev, started: true }
    })

    if (!examData || !examId) return
    initiateBackendAttempt(examData, examId)
  }, [examData, examId, initiateBackendAttempt])

  const calculateResults = useCallback((): ExamResultMetrics => {
    const computed = calculateToeicExamResults(allQuestions, state.answers, evaluatedAnswers)
    if (!backendScaledScores) return computed
    return {
      ...computed,
      estimatedTotal: backendScaledScores.total ?? computed.estimatedTotal,
      estimatedListening: backendScaledScores.listening ?? computed.estimatedListening,
      estimatedReading: backendScaledScores.reading ?? computed.estimatedReading,
    }
  }, [allQuestions, state.answers, evaluatedAnswers, backendScaledScores])

  const submitAttemptToBackend = useCallback(async (): Promise<boolean> => {
    if (isSubmittingAttemptBackendRef.current) return false
    if (hasCompletedBackendSubmissionRef.current) return true
    const { user } = useAuthStore.getState()
    if (!user) {
      toast.error('Vui lòng đăng nhập để nộp bài thi và lưu kết quả vào hệ thống!')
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

    const is4SkillsPlacement = Boolean(
      examData?.skills_enabled === 'ALL' ||
      examData?.placement_type === '4SKILLS' ||
      (typeof examId === 'string' && (examId.includes('4skills') || examId.includes('full')))
    )
    const is2SkillsPlacement = Boolean(
      examData?.skills_enabled === 'LR' ||
      examData?.placement_type === '2SKILLS' ||
      (typeof examId === 'string' && (examId.includes('2skills') || examId.includes('lr')))
    )
    const expectedMinutes = is4SkillsPlacement ? 60 : is2SkillsPlacement ? 40 : 120
    const totalSeconds =
      typeof examData?.duration_minutes === 'number' && examData.duration_minutes > 0
        ? examData.duration_minutes * 60
        : expectedMinutes * 60
    const timeSpent = Math.max(1, totalSeconds - state.timeRemaining)

    let didSubmit = false
    let hydratedQuestions = allQuestions
    let nextEvalMap: Record<number, EvaluatedAnswerItem> = evaluatedAnswers
    let nextScaledScores: { total?: number; listening?: number; reading?: number } | null = null

    try {
      isSubmittingAttemptBackendRef.current = true
      setIsSubmittingAttempt(true)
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
        toast.error('Không thể khởi tạo phiên thi trên hệ thống. Vui lòng thử lại.')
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
          typeof submitObj.reading_scaled_score === 'number'
        ) {
          nextScaledScores = {
            total: typeof submitObj.total_scaled_score === 'number' ? submitObj.total_scaled_score : undefined,
            listening: typeof submitObj.listening_scaled_score === 'number' ? submitObj.listening_scaled_score : undefined,
            reading: typeof submitObj.reading_scaled_score === 'number' ? submitObj.reading_scaled_score : undefined,
          }
          setBackendScaledScores(nextScaledScores)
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
          setEvaluatedAnswers(evalMap)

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
            setAllQuestions(hydratedQuestions)
          }
        }
      }
      void queryClient.invalidateQueries({ queryKey: toeicKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['toeic-active-placement-exams'] })
      void queryClient.invalidateQueries({ queryKey: ['user', 'profile'] })
      void queryClient.invalidateQueries({ queryKey: progressKeys.examHistory() })
      void queryClient.invalidateQueries({ queryKey: progressKeys.examProfile() })
      void queryClient.invalidateQueries({ queryKey: progressKeys.testAttempts() })
      refreshGamificationAfterActivity(queryClient)
    } catch {
      toast.error('Không thể lưu kết quả bài thi lên hệ thống. Vui lòng kiểm tra kết nối và thử lại.')
      return false
    } finally {
      isSubmittingAttemptBackendRef.current = false
      setIsSubmittingAttempt(false)
    }

    const computedRes = calculateToeicExamResults(hydratedQuestions, state.answers, nextEvalMap)
    const res: ExamResultMetrics = {
      ...computedRes,
      estimatedTotal: nextScaledScores?.total ?? computedRes.estimatedTotal,
      estimatedListening: nextScaledScores?.listening ?? computedRes.estimatedListening,
      estimatedReading: nextScaledScores?.reading ?? computedRes.estimatedReading,
    }

    Analytics.examSubmitted({
      examId: examId || '',
      examTitle: examData?.title || '',
      totalScore: res.estimatedTotal,
      listeningScore: res.estimatedListening,
      readingScore: res.estimatedReading,
      mode: state.timedMode ? 'timed' : 'practice',
    })

    setIsLoadingRecommendations(true)
    const weakSkills: string[] = []
    if (res.listeningTotal > 0 && res.listeningCorrect / res.listeningTotal < 0.6) weakSkills.push('LISTENING')
    if (res.readingTotal > 0 && res.readingCorrect / res.readingTotal < 0.6) weakSkills.push('READING')

    courseService
      .getRecommendedCourses({
        total_score: res.estimatedTotal,
        listening_score: res.estimatedListening,
        reading_score: res.estimatedReading,
        weak_skills: weakSkills,
      })
      .then((coursesRes) => {
        if (coursesRes?.recommendations) {
          setRecommendedCourses(coursesRes.recommendations)
          setTargetBand(coursesRes.target_band || '')
          setLevelLabel(coursesRes.level_label || '')
        }
      })
      .catch(() => {})
      .finally(() => {
        setIsLoadingRecommendations(false)
      })

    return didSubmit
  }, [allQuestions, evaluatedAnswers, examData, examId, queryClient, state.answers, state.timeRemaining, state.timedMode])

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

  const handleSubmitAttemptAsync = useCallback(async (): Promise<boolean> => {
    const submittedOk = await submitAttemptToBackend()
    if (submittedOk) {
      setState((prev) => ({ ...prev, submitted: true, showAnswer: true }))
    }
    return submittedOk
  }, [submitAttemptToBackend])

  useEffect(() => {
    handleSubmitAttemptAsyncRef.current = handleSubmitAttemptAsync
  }, [handleSubmitAttemptAsync])

  useEffect(() => {
    if (!state.started || state.submitted || !state.timedMode || allQuestions.length === 0) return

    timerRef.current = setInterval(() => {
      setState((prev) => {
        if (prev.timeRemaining <= 1) {
          if (timerRef.current) clearInterval(timerRef.current)
          setTimeout(() => {
            toast.warning('Hết thời gian làm bài! Hệ thống đã tự động thu bài và chấm điểm các câu bạn đã làm.')
            void handleSubmitAttemptAsyncRef.current()
          }, 0)
          return { ...prev, timeRemaining: 0 }
        }
        return { ...prev, timeRemaining: prev.timeRemaining - 1 }
      })
    }, 1000)

    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [state.started, state.submitted, state.timedMode, allQuestions.length])

  const wasKickedOutRef = useRef(false)
  useEffect(() => {
    const unsubscribe = useAuthStore.subscribe(() => {
      const isKickedOut = useAuthStore.getState().isKickedOut
      if (isKickedOut && !wasKickedOutRef.current && state.started && !state.submitted) {
        wasKickedOutRef.current = true
        toast.warning(
          'Tài khoản của bạn vừa đăng nhập ở thiết bị khác. Hệ thống đã tự động thu bài và chấm điểm các câu đã làm!'
        )
        void handleSubmitAttemptAsync()
      }
    })
    return unsubscribe
  }, [state.started, state.submitted, handleSubmitAttemptAsync])

  const handleSelectAnswer = (optionKey: string) => {
    const currentQ = allQuestions[state.currentQuestionIndex]
    if (!currentQ || state.submitted) return
    setState((prev) => ({
      ...prev,
      answers: { ...prev.answers, [currentQ.questionNumber]: optionKey },
    }))
  }

  const goToQuestion = (index: number) => {
    if (index < 0 || index >= allQuestions.length) return
    setState((prev) => ({ ...prev, currentQuestionIndex: index }))
  }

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

  const handleRetry = () => {
    hasCompletedBackendSubmissionRef.current = false
    attemptIdRef.current = null
    setEvaluatedAnswers({})
    setBackendScaledScores(null)
    setAllQuestions((prev) =>
      prev.map((q) => ({ ...q, correctOption: '', explanationEn: undefined }))
    )
    const time =
      typeof examData?.duration_minutes === 'number' && examData.duration_minutes > 0
        ? examData.duration_minutes * 60
        : 120 * 60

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
  }

  const handleChooseAnother = () => {
    navigate('/placement-test')
  }

  return {
    examData,
    isLoadingExam,
    allQuestions,
    state,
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
    handleRetry,
    handleChooseAnother,
    calculateResults,
    evaluatedAnswers,
    isSubmittingAttempt,
  }
}
