// Quản lý trạng thái bài kiểm tra khóa học, đếm ngược thời gian, chấm điểm và AI giải thích.

import { useState, useMemo, useEffect, useCallback, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { refreshGamificationAfterActivity } from '@/features/progress/utils/gamification-refresh'
import { progressKeys } from '@/features/progress/keys/progress.keys'
import { toeicKeys } from '@/features/toeic/keys/toeic.keys'
import type { Chapter } from '@/features/courses/types/course'
import { courseService, type SpeakingSubmissionResponse, type CourseSkillProfile } from '@/features/courses/services/course.service'
import { mistakeService } from '@/features/practice/services/mistake.service'
import { courseMistakeDomain } from '@/features/courses/lib/mistake-domain'
import { resolveCourseTestClock } from '@/features/courses/lib/course-test-clock'
import {
  filterModuleAttemptsByType,
  resolveCourseTestDurationMinutes,
  resolveCourseTestPassingScore,
  type CourseAssessmentConfig,
} from '@/features/courses/lib/course-test-sync'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { toast } from '@/store/toast.store'
import {
  CourseTestQuestion,
  GradedQuestionItem,
  TestAttemptItem,
  WrongQuestionItem,
  getCorrectOptionIndex,
} from '@/features/courses/types/test.runner.types'

const clearTestDraftStorage = (courseId: string, testType: string, chapterId?: string) => {
  if (typeof window === 'undefined') return
  try {
    const targetKey = `lingo_course_test_draft_${courseId}_${testType}_${chapterId || 'final'}`
    localStorage.removeItem(targetKey)
    const prefix = `lingo_course_test_draft_${courseId}_${testType}`
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i)
      if (key && key.startsWith(prefix)) {
        localStorage.removeItem(key)
      }
    }
  } catch {}
}

interface UseCourseTestRunnerOptions {
  isOpen: boolean
  courseId: string
  chapter: Chapter | null
  testType: 'challenge' | 'exercise' | 'post-mini' | 'final-test'
  durationMinutes?: number
  finalTestPassingScore?: number
  assessmentConfig?: CourseAssessmentConfig
  isRetry?: boolean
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
  onBeforeSubmitSkills?: () => Promise<SpeakingSubmissionResponse[]>
  onComplete?: (score: number, isPassed: boolean, resultData?: unknown) => void
}

/** Số task đã nộp (theo task_index khác nhau) của một kỹ năng. */
function countSkillSubmissions(
  submissions: SpeakingSubmissionResponse[],
  skill: 'SPEAKING' | 'WRITING',
  statuses?: string[]
) {
  return new Set(
    submissions
      .filter((item) => item.skill === skill && (!statuses || statuses.includes(item.status)))
      .map((item) => item.task_index ?? 0)
  ).size
}

export function useCourseTestRunner({
  isOpen,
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
  highestScore = 0,
  previousAttempts = [],
  onBeforeSubmitSkills,
  onComplete,
}: UseCourseTestRunnerOptions) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'
  const queryClient = useQueryClient()

  const [sessionQuestions, setSessionQuestions] = useState<CourseTestQuestion[] | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  // Mã lượt thi vừa nộp (trùng session_id) để mở trang xem lại bài làm
  const [resultAttemptId, setResultAttemptId] = useState<string | null>(null)
  const [isStartingSession, setIsStartingSession] = useState(false)
  const [sessionInitDone, setSessionInitDone] = useState(false)
  const [sessionStartError, setSessionStartError] = useState<string | null>(null)
  const [skillSubmissions, setSkillSubmissions] = useState<SpeakingSubmissionResponse[]>([])
  const [awaitingGrading, setAwaitingGrading] = useState(false)
  const [skillScores, setSkillScores] = useState<Record<string, number>>({})
  const [missingSkills, setMissingSkills] = useState<string[]>([])
  const [skillProfiles, setSkillProfiles] = useState<{ speaking?: CourseSkillProfile; writing?: CourseSkillProfile }>({})
  const [sessionSkillTasks, setSessionSkillTasks] = useState<{ speaking?: CourseSkillProfile[]; writing?: CourseSkillProfile[] }>({})
  const [serverPassingScore, setServerPassingScore] = useState<number | null>(null)
  const [serverDurationMinutes, setServerDurationMinutes] = useState<number | null>(null)
  const [minimumScores, setMinimumScores] = useState<Record<string, number>>(
    assessmentConfig?.minimum_scores || {}
  )
  const [sessionPrompts, setSessionPrompts] = useState<{ speaking?: string; writing?: string }>({})

  const effectiveSpeakingPrompt = useMemo(() => {
    return (
      sessionPrompts.speaking || speakingPrompt ||
      chapter?.speaking_prompt ||
      ''
    )
  }, [sessionPrompts.speaking, speakingPrompt, chapter])

  const effectiveSpeakingFileUrl = useMemo(() => {
    return (
      speakingFileUrl ||
      chapter?.speaking_file_url ||
      chapter?.speaking_prompt_file_url ||
      ''
    )
  }, [speakingFileUrl, chapter])

  const effectiveWritingPrompt = useMemo(() => {
    return (
      sessionPrompts.writing || writingPrompt ||
      chapter?.writing_prompt ||
      ''
    )
  }, [sessionPrompts.writing, writingPrompt, chapter])

  const effectiveWritingFileUrl = useMemo(() => {
    return (
      writingFileUrl ||
      chapter?.writing_file_url ||
      chapter?.writing_prompt_file_url ||
      ''
    )
  }, [writingFileUrl, chapter])

  const hasSpeakingPrompt = Boolean(
    effectiveSpeakingPrompt || skillProfiles.speaking?.task_prompt
  )
  const hasWritingPrompt = Boolean(
    effectiveWritingPrompt || skillProfiles.writing?.task_prompt
  )
  // Mỗi câu Speaking/Writing là một task riêng; đề cũ chỉ có 1 đề bài chung.
  const speakingTasks = useMemo<CourseSkillProfile[]>(() => {
    if (sessionSkillTasks.speaking?.length) return sessionSkillTasks.speaking
    return hasSpeakingPrompt
      ? [{ ...(skillProfiles.speaking || {}), task_prompt: effectiveSpeakingPrompt || skillProfiles.speaking?.task_prompt, task_index: 0 }]
      : []
  }, [sessionSkillTasks.speaking, hasSpeakingPrompt, skillProfiles.speaking, effectiveSpeakingPrompt])
  const writingTasks = useMemo<CourseSkillProfile[]>(() => {
    if (sessionSkillTasks.writing?.length) return sessionSkillTasks.writing
    return hasWritingPrompt
      ? [{ ...(skillProfiles.writing || {}), task_prompt: effectiveWritingPrompt || skillProfiles.writing?.task_prompt, task_index: 0 }]
      : []
  }, [sessionSkillTasks.writing, hasWritingPrompt, skillProfiles.writing, effectiveWritingPrompt])
  const skillTaskCount = useCallback(
    (skill: 'SPEAKING' | 'WRITING') => Math.max(1, (skill === 'SPEAKING' ? speakingTasks : writingTasks).length),
    [speakingTasks, writingTasks]
  )

  const requiredSkills = useMemo<Array<'SPEAKING' | 'WRITING'>>(() => {
    const list: Array<'SPEAKING' | 'WRITING'> = []
    if (hasSpeakingPrompt) list.push('SPEAKING')
    if (hasWritingPrompt) list.push('WRITING')
    return list
  }, [hasSpeakingPrompt, hasWritingPrompt])

  const is4Skills = useMemo(() => {
    if (
      category === 'TOEIC_4_SKILLS' ||
      category === 'IELTS_4_SKILLS' ||
      category === '4_SKILLS'
    )
      return true
    if (
      Array.isArray(skills) &&
      (skills.includes('SPEAKING') || skills.includes('WRITING') || skills.length >= 4)
    )
      return true
    if (hasSpeakingPrompt || hasWritingPrompt) return true
    return false
  }, [category, skills, hasSpeakingPrompt, hasWritingPrompt])

  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [attemptsList, setAttemptsList] = useState<TestAttemptItem[]>(
    previousAttempts || []
  )
  const [bestScore, setBestScore] = useState<number>(highestScore || 0)
  const [isNewHighScore, setIsNewHighScore] = useState(false)
  const [activeSection, setActiveSection] = useState<'QUIZ' | 'SPEAKING' | 'WRITING'>('QUIZ')
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({})
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [scoreResult, setScoreResult] = useState<{
    correctCount: number
    totalQuestions: number
    score: number
    isPassed: boolean
  } | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [progressionNote, setProgressionNote] = useState<string | null>(null)
  const [growthDiff, setGrowthDiff] = useState<{
    scoreDiff: number
    percent: number
  } | null>(null)
  const [wrongQuestionsList, setWrongQuestionsList] = useState<WrongQuestionItem[]>([])
  const [revealedQuestions, setRevealedQuestions] = useState<CourseTestQuestion[] | null>(null)
  const [showExitConfirm, setShowExitConfirm] = useState(false)
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)

  useEffect(() => {
    if (previousAttempts) setAttemptsList(previousAttempts)
  }, [previousAttempts])

  useEffect(() => {
    if (highestScore !== undefined) setBestScore(highestScore)
  }, [highestScore])

  useEffect(() => {
    if (!is4Skills && activeSection !== 'QUIZ') setActiveSection('QUIZ')
  }, [is4Skills, activeSection])

  const rawQuestions: CourseTestQuestion[] = useMemo(() => {
    if (sessionQuestions) return sessionQuestions
    if (
      testType === 'final-test' &&
      Array.isArray(finalTestQuestions) &&
      finalTestQuestions.length > 0
    ) {
      return finalTestQuestions
    }
    if (testType === 'challenge') {
      return (chapter?.challenge_questions ?? []) as unknown as CourseTestQuestion[]
    }
    if (testType === 'post-mini') {
      return (chapter?.post_mini_questions ?? []) as unknown as CourseTestQuestion[]
    }
    if (testType === 'exercise') {
      return (chapter?.test_questions ?? []) as unknown as CourseTestQuestion[]
    }
    return []
  }, [sessionQuestions, chapter, testType, finalTestQuestions])

  const testAudioUrl = useMemo(() => {
    if (testType === 'final-test') {
      return (
        finalTestAudioUrl ||
        rawQuestions.find((q) => q.media_url?.match(/\.(mp3|wav|ogg|m4a|aac)(\?.*)?$/i))
          ?.media_url ||
        ''
      )
    }
    return (
      chapter?.challenge_audio_url ||
      chapter?.test_audio_url ||
      chapter?.audio_url ||
      rawQuestions.find((q) => q.media_url?.match(/\.(mp3|wav|ogg|m4a|aac)(\?.*)?$/i))
        ?.media_url ||
      ''
    )
  }, [testType, finalTestAudioUrl, chapter, rawQuestions])

  const configuredPassingScore = resolveCourseTestPassingScore({
    testType,
    challengePassingScore:
      chapter?.challengeTest?.passingScore ?? chapter?.challenge_passing_score,
    postMiniPassingScore: chapter?.post_mini_passing_score,
    finalTestPassingScore,
  })
  const passingScore = serverPassingScore ?? configuredPassingScore

  const testTitle =
    testType === 'challenge'
      ? (isVietnamese ? `Bài test thử thách cuối chương - ${chapter?.title || ''}` : `Chapter Challenge Test - ${chapter?.title || ''}`)
      : testType === 'post-mini'
      ? (isVietnamese ? `Bài kiểm tra cuối chương - ${chapter?.title || ''}` : `Chapter End Test - ${chapter?.title || ''}`)
      : testType === 'final-test'
      ? (isVietnamese ? 'Bài thi tốt nghiệp khóa học (Exit Test)' : 'Course Final Graduation Test (Exit Test)')
      : (isVietnamese ? `Bài luyện tập trắc nghiệm (${chapter?.title || ''})` : `Multiple Choice Practice (${chapter?.title || ''})`)

  const configuredDurationMinutes = useMemo(
    () =>
      resolveCourseTestDurationMinutes({
        testType,
        assessmentConfig,
        challengeDurationMinutes: chapter?.challenge_duration_minutes,
        fallbackDurationMinutes: durationMinutes,
      }),
    [testType, assessmentConfig, chapter?.challenge_duration_minutes, durationMinutes]
  )
  const effectiveDurationMinutes = serverDurationMinutes ?? configuredDurationMinutes

  const hasInitializedRef = useRef(false)
  const mountedRef = useRef(true)
  const handleSubmitTestRef = useRef<
    (
      isTimeout?: boolean,
      isExit?: boolean,
      overrideAnswers?: Record<number, number>,
      overrideQuestions?: CourseTestQuestion[]
    ) => Promise<void>
  >(async () => {})
  const sessionIdRef = useRef<string | null>(null)
  const clientAttemptKeyRef = useRef<string | null>(null)
  const getClientAttemptKey = useCallback(() => {
    if (!clientAttemptKeyRef.current) clientAttemptKeyRef.current = crypto.randomUUID()
    return clientAttemptKeyRef.current
  }, [])
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const expiresAtMsRef = useRef<number | null>(null)
  const serverClockOffsetMsRef = useRef(0)
  const examClockStoppedRef = useRef(false)
  const warned5mRef = useRef(false)
  const warned1mRef = useRef(false)
  const hasAutoSubmittedRef = useRef(false)
  const selectedAnswersRef = useRef<Record<number, number>>({})
  const rawQuestionsRef = useRef<CourseTestQuestion[]>([])
  const leaveStateRef = useRef({ active: false, sent: false })
  const [timeLeft, setTimeLeft] = useState<number>(effectiveDurationMinutes * 60)

  useEffect(() => {
    selectedAnswersRef.current = selectedAnswers
  }, [selectedAnswers])

  useEffect(() => {
    rawQuestionsRef.current = rawQuestions
  }, [rawQuestions])

  useEffect(() => {
    leaveStateRef.current.active = isOpen && Boolean(sessionId) && !isSubmitted && !awaitingGrading && !isSaving && testType !== 'exercise'
    if (sessionId) leaveStateRef.current.sent = false
  }, [isOpen, sessionId, isSubmitted, awaitingGrading, isSaving, testType])

  useEffect(() => {
    const submitOnLeave = () => {
      const state = leaveStateRef.current
      const id = sessionIdRef.current
      if (!state.active || state.sent || !id) return
      state.sent = true
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current)
        syncTimeoutRef.current = null
      }
      const answers = Object.entries(selectedAnswersRef.current).map(([index, selected_index]) => ({
        question_index: Number(index), selected_index,
      }))
      void courseService.submitCourseTestOnLeave(id, answers).catch(() => { state.sent = false })
    }
    window.addEventListener('pagehide', submitOnLeave)
    return () => {
      window.removeEventListener('pagehide', submitOnLeave)
      queueMicrotask(() => {
        if (!mountedRef.current) submitOnLeave()
      })
    }
  }, [])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current)
        syncTimeoutRef.current = null
      }
    }
  }, [])

  const anchorExamDeadline = useCallback(
    (expiresAt?: string | null, fallbackTotalSecs?: number, session?: { status: string; submitted_at?: string | null; server_now?: string }) => {
      const totalSecs = Math.max(0, fallbackTotalSecs ?? effectiveDurationMinutes * 60)
      if (session?.server_now) {
        const serverNow = Date.parse(session.server_now)
        if (Number.isFinite(serverNow)) serverClockOffsetMsRef.current = serverNow - Date.now()
      }
      const clock = resolveCourseTestClock(expiresAt, totalSecs, Date.now() + serverClockOffsetMsRef.current, session)
      expiresAtMsRef.current = clock.deadlineMs
      examClockStoppedRef.current = clock.stopped
      hasAutoSubmittedRef.current = false
      warned5mRef.current = totalSecs <= 300
      warned1mRef.current = totalSecs <= 60
      const remaining = clock.remaining
      setTimeLeft(remaining)
      return remaining
    },
    [effectiveDurationMinutes]
  )

  const stopExamClock = useCallback((submittedAt?: string) => {
    const deadline = expiresAtMsRef.current
    if (deadline !== null) {
      const clock = resolveCourseTestClock(new Date(deadline).toISOString(), effectiveDurationMinutes * 60, Date.now() + serverClockOffsetMsRef.current, {
        status: 'AWAITING_GRADING', submitted_at: submittedAt || new Date(Date.now() + serverClockOffsetMsRef.current).toISOString(),
      })
      setTimeLeft(clock.remaining)
    }
    examClockStoppedRef.current = true
    expiresAtMsRef.current = null
  }, [effectiveDurationMinutes])

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    if (hrs > 0)
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(
        secs
      ).padStart(2, '0')}`
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  const buildAnswersToSync = useCallback((answersMap: Record<number, number>) => {
    const questions = rawQuestionsRef.current
    return Object.entries(answersMap).map(([idxStr, oIdx]) => {
      const numIdx = Number(idxStr)
      const q = questions[numIdx]
      return {
        question_index: numIdx,
        question_id: q?._id || q?.id,
        selected_index: oIdx,
        selected_option: q?.options?.[oIdx] ?? '',
      }
    })
  }, [])

  const flushMcqAnswersNow = useCallback(async () => {
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current)
      syncTimeoutRef.current = null
    }
    if (examClockStoppedRef.current) return
    const currentSessionId = sessionIdRef.current
    if (!currentSessionId) return
    const answersToSync = buildAnswersToSync(selectedAnswersRef.current)
    if (answersToSync.length === 0) return
    try {
      const res = await courseService.syncCourseTestAnswers(currentSessionId, answersToSync)
      if (res?.is_expired && !hasAutoSubmittedRef.current) {
        hasAutoSubmittedRef.current = true
        void handleSubmitTestRef.current(true)
      }
    } catch {
      // Non-blocking flush; final submission still sends full MCQ answers payload.
    }
  }, [buildAnswersToSync])

  const handleSelectOption = (qIdx: number, optIdx: number) => {
    if (isSubmitted || awaitingGrading) return
    setSelectedAnswers((prev) => {
      const next = { ...prev, [qIdx]: optIdx }
      selectedAnswersRef.current = next
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current)
      syncTimeoutRef.current = setTimeout(() => {
        syncTimeoutRef.current = null
        const currentSessionId = sessionIdRef.current
        if (currentSessionId) {
          const answersToSync = buildAnswersToSync(next)
          courseService.syncCourseTestAnswers(currentSessionId, answersToSync).catch(() => {})
        }
      }, 1500)

      return next
    })
  }

  const handleRetry = useCallback(() => {
    clientAttemptKeyRef.current = crypto.randomUUID()
    clearTestDraftStorage(courseId, testType, chapter?.id)
    sessionIdRef.current = null
    expiresAtMsRef.current = null
    warned5mRef.current = false
    warned1mRef.current = false
    hasAutoSubmittedRef.current = false
    setSessionId(null)
    setResultAttemptId(null)
    setSkillSubmissions([])
    setAwaitingGrading(false)
    setSkillScores({})
    setSessionQuestions(null)
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current)
      syncTimeoutRef.current = null
    }
    selectedAnswersRef.current = {}
    setSelectedAnswers({})
    setIsSubmitted(false)
    setScoreResult(null)
    setWrongQuestionsList([])
    setRevealedQuestions(null)
    setTimeLeft(effectiveDurationMinutes * 60)

    setIsStartingSession(true)
    setSessionInitDone(false)
    courseService
      .startCourseTestSession(courseId, chapter?.id || 'final', {
        client_attempt_key: getClientAttemptKey(),
        test_type: testType,
        duration_minutes: effectiveDurationMinutes,
        passing_score: passingScore,
        order_index: Number(chapter?.order || 1),
        raw_questions: rawQuestions,
        retry: true,
      })
      .then((sessionRes) => {
        if (sessionRes && sessionRes.session_id) {
          sessionIdRef.current = sessionRes.session_id
          setSessionId(sessionRes.session_id)
          setSkillSubmissions(sessionRes.skill_submissions || [])
          setSessionPrompts({ speaking: sessionRes.skill_profiles?.speaking?.task_prompt, writing: sessionRes.skill_profiles?.writing?.task_prompt })
          setSkillProfiles(sessionRes.skill_profiles || {})
          setSessionSkillTasks(sessionRes.skill_tasks || {})
          if (typeof sessionRes.passing_score === 'number') setServerPassingScore(sessionRes.passing_score)
          const resolvedDurationMins =
            typeof sessionRes.duration_minutes === 'number' && sessionRes.duration_minutes > 0
              ? sessionRes.duration_minutes
              : effectiveDurationMinutes
          if (typeof sessionRes.duration_minutes === 'number' && sessionRes.duration_minutes > 0) setServerDurationMinutes(sessionRes.duration_minutes)
          if (sessionRes.minimum_scores) setMinimumScores(sessionRes.minimum_scores)
          if (sessionRes.questions?.length) {
            rawQuestionsRef.current = sessionRes.questions
            setSessionQuestions(sessionRes.questions)
          }
          if (sessionRes.status !== 'IN_PROGRESS') {
            setAwaitingGrading(true)
            setResultAttemptId(sessionRes.session_id)
            setIsSubmitted(true)
          }
          const remaining = anchorExamDeadline(sessionRes.expires_at, resolvedDurationMins * 60, sessionRes)
          if (remaining <= 0 && sessionRes.status === 'IN_PROGRESS' && !hasAutoSubmittedRef.current) {
            hasAutoSubmittedRef.current = true
            void handleSubmitTestRef.current(
              true,
              false,
              undefined,
              sessionRes.questions?.length ? sessionRes.questions : undefined
            )
          }
        }
      })
      .catch((error) => {
        const msg = error instanceof Error ? error.message : 'Chưa mở được phiên thi'
        setSessionStartError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsStartingSession(false)
        setSessionInitDone(true)
      })
  }, [
    courseId,
    testType,
    chapter?.id,
    chapter?.order,
    effectiveDurationMinutes,
    passingScore,
    rawQuestions,
    anchorExamDeadline,
    getClientAttemptKey,
  ])

  const onBeforeSubmitSkillsRef = useRef(onBeforeSubmitSkills)
  useEffect(() => {
    onBeforeSubmitSkillsRef.current = onBeforeSubmitSkills
  }, [onBeforeSubmitSkills])

  const handleSubmitTest = useCallback(
    async (
      isTimeout = false,
      isExit = false,
      overrideAnswers?: Record<number, number>,
      overrideQuestions?: CourseTestQuestion[],
      overrideSkillSubmissions?: SpeakingSubmissionResponse[]
    ) => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current)
        syncTimeoutRef.current = null
      }
      if (!sessionIdRef.current && testType !== 'exercise') { toast.error('Chưa có phiên thi hợp lệ. Vui lòng mở lại bài kiểm tra.'); return }
      let effectiveSubmissions = overrideSkillSubmissions ?? skillSubmissions
      if (!overrideSkillSubmissions && !awaitingGrading && onBeforeSubmitSkillsRef.current) {
        try {
          setIsSaving(true)
          const batchSubmitted = await onBeforeSubmitSkillsRef.current()
          if (batchSubmitted.length > 0) {
            const merged = [...effectiveSubmissions]
            for (const sub of batchSubmitted) {
              const idx = merged.findIndex(
                (item) => item.skill === sub.skill && (item.task_index ?? 0) === (sub.task_index ?? 0)
              )
              if (idx >= 0) merged[idx] = sub
              else merged.push(sub)
            }
            effectiveSubmissions = merged
            setSkillSubmissions(merged)
          }
        } catch {
          if (!isTimeout && !isExit) {
            setIsSaving(false)
            setShowSubmitConfirm(false)
            return
          }
        }
      }
      if (
        !isTimeout &&
        !isExit &&
        requiredSkills.length > 0 &&
        !awaitingGrading &&
        requiredSkills.some(
          (skill) => countSkillSubmissions(effectiveSubmissions, skill) < skillTaskCount(skill)
        )
      ) {
        const missingLabels = requiredSkills
          .filter((skill) => countSkillSubmissions(effectiveSubmissions, skill) < skillTaskCount(skill))
          .map((skill) => {
            const missing = skillTaskCount(skill) - countSkillSubmissions(effectiveSubmissions, skill)
            const label = skill === 'SPEAKING' ? 'Nói (Speaking)' : 'Viết (Writing)'
            return skillTaskCount(skill) > 1 ? `${label} (còn ${missing} câu)` : label
          })
        toast.info(
          `Hãy hoàn thành ${missingLabels.join(' và ')} trước khi nộp toàn bộ bài kiểm tra.`
        )
        setIsSaving(false)
        setShowSubmitConfirm(false)
        return
      }
      const effectiveAnswers = overrideAnswers ?? selectedAnswersRef.current
      const effectiveQuestions =
        overrideQuestions && overrideQuestions.length > 0
          ? overrideQuestions
          : rawQuestions.length > 0
            ? rawQuestions
            : rawQuestionsRef.current
      const answersPayload = effectiveQuestions.map((q, idx) => {
        const chosen = effectiveAnswers[idx]
        const options = q.options ?? []
        return {
          question_index: idx,
          question_id: q._id || q.id || String(idx),
          selected_index: chosen !== undefined ? chosen : -1,
          selected_option: chosen !== undefined && options[chosen] !== undefined ? options[chosen] : '',
        }
      })

      let fallbackCorrect = 0
      const fallbackWrongs: WrongQuestionItem[] = []
      effectiveQuestions.forEach((q, idx) => {
        const chosen = effectiveAnswers[idx]
        const options = q.options ?? []
        const correctIdx = getCorrectOptionIndex(q, options)
        if (chosen !== undefined && chosen === correctIdx) {
          fallbackCorrect++
        } else {
          fallbackWrongs.push({
            question_number: idx + 1,
            question_text: q.question_text,
            user_selected_answer:
              chosen !== undefined
                ? options[chosen] ?? String.fromCharCode(65 + chosen)
                : '',
            correct_answer: String(
              typeof correctIdx === 'number' && correctIdx >= 0 && options[correctIdx]
                ? options[correctIdx]
                : (q.correct_answer || '')
            ),
            category: chapter?.title || '',
          })
        }
      })
      const fallbackScore = effectiveQuestions.length > 0 ? Math.round((fallbackCorrect / effectiveQuestions.length) * 100) : 100

      setIsSaving(true)
      try {
        let finalScore = fallbackScore
        let finalCorrect = fallbackCorrect
        let finalTotal = effectiveQuestions.length
        let finalPassed = fallbackScore >= passingScore
        let finalWrongs: WrongQuestionItem[] = fallbackWrongs
        let completeRes: unknown = null

        const applyGradedResult = (
          gradedList?: GradedQuestionItem[],
          wrongs?: WrongQuestionItem[]
        ) => {
          if (Array.isArray(gradedList) && gradedList.length > 0) {
            const updated = effectiveQuestions.map((q, idx) => {
              const graded = gradedList.find(
                (g) => g.question_index === idx || (g.question_id && g.question_id === (q._id || q.id))
              )
              if (graded) {
                return {
                  ...q,
                  correct_index: graded.correct_index,
                  correct_answer: graded.correct_answer,
                  explanation: graded.explanation || q.explanation,
                }
              }
              return q
            })
            setRevealedQuestions(updated)
          } else if (Array.isArray(wrongs)) {
            const updated = effectiveQuestions.map((q, idx) => {
              const wrongItem = wrongs.find((w) => w.question_number === idx + 1)
              if (wrongItem) {
                let wCorrectIdx = -1
                const opts = q.options ?? []
                const wUpper = String(wrongItem.correct_answer || '').trim().toUpperCase()
                if (wUpper === 'A') wCorrectIdx = 0
                else if (wUpper === 'B') wCorrectIdx = 1
                else if (wUpper === 'C') wCorrectIdx = 2
                else if (wUpper === 'D') wCorrectIdx = 3
                else {
                  wCorrectIdx = opts.findIndex((opt) => opt.toLowerCase() === wrongItem.correct_answer.toLowerCase())
                }
                return {
                  ...q,
                  correct_index: wCorrectIdx,
                  correct_answer: wrongItem.correct_answer,
                  explanation: wrongItem.explanation || q.explanation,
                }
              } else {
                const chosen = effectiveAnswers[idx]
                return {
                  ...q,
                  correct_index: chosen !== undefined ? chosen : 0,
                  correct_answer: chosen !== undefined && q.options?.[chosen] ? q.options[chosen] : '',
                }
              }
            })
            setRevealedQuestions(updated)
          }
        }

        if (testType === 'challenge' && chapter?.id) {
          const saveRes = await courseService.submitModuleChallenge(courseId, chapter.id, {
            session_id: sessionIdRef.current || undefined,
            score: fallbackScore,
            correct_count: fallbackCorrect,
            total_questions: effectiveQuestions.length,
            passing_score: passingScore,
            order_index: Number(chapter.order || 1),
            answers: answersPayload,
          })
          if (saveRes.assessment_status === 'AWAITING_GRADING') {
            clearTestDraftStorage(courseId, testType, chapter?.id)
            void queryClient.invalidateQueries({ queryKey: toeicKeys.courseAttempts() })
            void queryClient.invalidateQueries({ queryKey: progressKeys.testAttempts() })
            void queryClient.invalidateQueries({ queryKey: progressKeys.courses() })
            void queryClient.invalidateQueries({ queryKey: ['notifications'] })
            if (mountedRef.current) {
              stopExamClock(saveRes.submitted_at)
              setAwaitingGrading(true)
              setSkillScores(saveRes.skill_scores || {})
              setMissingSkills(saveRes.missing_skills || [])
              setShowSubmitConfirm(false)
              if (!isExit) {
                const pendingAttemptId = (saveRes as { session_id?: string }).session_id || sessionIdRef.current
                setResultAttemptId(pendingAttemptId)
                setIsSubmitted(true)
              }
            }
            toast.info(saveRes.message)
            return
          }
          setSkillScores(saveRes.skill_scores || {})
          if (typeof saveRes.passing_score === 'number') setServerPassingScore(saveRes.passing_score)
          completeRes = saveRes
          finalScore = saveRes.score
          finalPassed = saveRes.is_passed
          if (typeof saveRes.correct_count === 'number') finalCorrect = saveRes.correct_count
          if (typeof saveRes.total_questions === 'number') finalTotal = saveRes.total_questions
          if (Array.isArray(saveRes.wrong_questions)) finalWrongs = saveRes.wrong_questions
          if (saveRes.highest_score) setBestScore(saveRes.highest_score)
          if (Array.isArray(saveRes.attempts)) setAttemptsList(filterModuleAttemptsByType(saveRes.attempts, testType))
          applyGradedResult(saveRes.graded_questions, saveRes.wrong_questions)
        } else if (testType === 'post-mini' && chapter?.id) {
          const saveRes = await courseService.submitModulePostMini(courseId, chapter.id, {
            session_id: sessionIdRef.current || undefined,
            score: fallbackScore,
            correct_count: fallbackCorrect,
            total_questions: effectiveQuestions.length,
            order_index: Number(chapter.order || 1),
            answers: answersPayload,
          })
          if (saveRes.assessment_status === 'AWAITING_GRADING') {
            clearTestDraftStorage(courseId, testType, chapter?.id)
            void queryClient.invalidateQueries({ queryKey: toeicKeys.courseAttempts() })
            void queryClient.invalidateQueries({ queryKey: progressKeys.testAttempts() })
            void queryClient.invalidateQueries({ queryKey: progressKeys.courses() })
            void queryClient.invalidateQueries({ queryKey: ['notifications'] })
            if (mountedRef.current) {
              stopExamClock(saveRes.submitted_at)
              setAwaitingGrading(true)
              setSkillScores(saveRes.skill_scores || {})
              setMissingSkills(saveRes.missing_skills || [])
              setShowSubmitConfirm(false)
              if (!isExit) {
                const pendingAttemptId = (saveRes as { session_id?: string }).session_id || sessionIdRef.current
                setResultAttemptId(pendingAttemptId)
                setIsSubmitted(true)
              }
            }
            toast.info(saveRes.message)
            return
          }
          setSkillScores(saveRes.skill_scores || {})
          if (typeof saveRes.passing_score === 'number') setServerPassingScore(saveRes.passing_score)
          completeRes = saveRes
          finalScore = saveRes.score
          if (typeof saveRes.is_passed === 'boolean') finalPassed = saveRes.is_passed
          if (typeof saveRes.correct_count === 'number') finalCorrect = saveRes.correct_count
          if (typeof saveRes.total_questions === 'number') finalTotal = saveRes.total_questions
          if (Array.isArray(saveRes.wrong_questions)) finalWrongs = saveRes.wrong_questions
          if (saveRes.progression_comparison && saveRes.progression_comparison.score_diff !== 0) {
            setGrowthDiff({
              scoreDiff: saveRes.progression_comparison.score_diff,
              percent: saveRes.progression_comparison.percentage_improvement,
            })
            setProgressionNote(saveRes.progression_comparison.comparison_note)
          }
          if (saveRes.is_new_high_score) setIsNewHighScore(true)
          if (saveRes.highest_score) setBestScore(saveRes.highest_score)
          if (Array.isArray(saveRes.attempts)) setAttemptsList(filterModuleAttemptsByType(saveRes.attempts, testType))
          applyGradedResult(saveRes.graded_questions, saveRes.wrong_questions)
        } else if (testType === 'final-test') {
          const saveRes = await courseService.submitCourseFinalTest(courseId, {
            session_id: sessionIdRef.current || undefined,
            score: fallbackScore,
            correct_count: fallbackCorrect,
            total_questions: effectiveQuestions.length,
            answers: answersPayload,
          })
          if (saveRes.assessment_status === 'AWAITING_GRADING') {
            clearTestDraftStorage(courseId, testType, chapter?.id)
            void queryClient.invalidateQueries({ queryKey: toeicKeys.courseAttempts() })
            void queryClient.invalidateQueries({ queryKey: progressKeys.testAttempts() })
            void queryClient.invalidateQueries({ queryKey: progressKeys.courses() })
            void queryClient.invalidateQueries({ queryKey: ['notifications'] })
            if (mountedRef.current) {
              stopExamClock(saveRes.submitted_at)
              setAwaitingGrading(true)
              setSkillScores(saveRes.skill_scores || {})
              setMissingSkills(saveRes.missing_skills || [])
              setShowSubmitConfirm(false)
              if (!isExit) {
                const pendingAttemptId = (saveRes as { session_id?: string }).session_id || sessionIdRef.current
                setResultAttemptId(pendingAttemptId)
                setIsSubmitted(true)
              }
            }
            toast.info(saveRes.message)
            return
          }
          setSkillScores(saveRes.skill_scores || {})
          if (typeof saveRes.passing_score === 'number') setServerPassingScore(saveRes.passing_score)
          completeRes = saveRes
          finalScore = saveRes.final_test_score
          if (typeof saveRes.is_passed === 'boolean') finalPassed = saveRes.is_passed
          if (typeof saveRes.correct_count === 'number') finalCorrect = saveRes.correct_count
          if (typeof saveRes.total_questions === 'number') finalTotal = saveRes.total_questions
          if (Array.isArray(saveRes.wrong_questions)) finalWrongs = saveRes.wrong_questions
          if (saveRes.is_new_high_score) setIsNewHighScore(true)
          if (saveRes.highest_score) setBestScore(saveRes.highest_score)
          if (Array.isArray(saveRes.final_test_attempts)) setAttemptsList(saveRes.final_test_attempts)
          applyGradedResult(saveRes.graded_questions, saveRes.wrong_questions)
        }

        const enrichedWrongs = finalWrongs.map((w, idx) => {
          const qIdx = (w.question_number || idx + 1) - 1
          const rawQ = effectiveQuestions[qIdx]
          return {
            ...w,
            question_id: w.question_id || rawQ?.id || rawQ?._id,
            domain: courseMistakeDomain(rawQ, w),
            context_id: rawQ?.context_id,
            exercise_type: rawQ?.exercise_type,
            grammar_knowledge_id: rawQ?.grammar_knowledge_id,
          }
        })

        clearTestDraftStorage(courseId, testType, chapter?.id)
        void queryClient.invalidateQueries({ queryKey: toeicKeys.courseAttempts() })
        void queryClient.invalidateQueries({ queryKey: progressKeys.testAttempts() })
        void queryClient.invalidateQueries({ queryKey: progressKeys.courses() })
        void queryClient.invalidateQueries({ queryKey: ['notifications'] })
        refreshGamificationAfterActivity(queryClient)

        if (!mountedRef.current) {
          toast.info(
            isVietnamese
              ? `Bài kiểm tra khóa học đã có kết quả (${finalScore}%). Bạn có thể xem trong khóa học hoặc mục Thông báo.`
              : `Your course test result is ready (${finalScore}%). View it in your course or Notifications.`
          )
          return
        }

        setWrongQuestionsList(enrichedWrongs)
        setScoreResult({
          correctCount: finalCorrect,
          totalQuestions: finalTotal,
          score: finalScore,
          isPassed: finalPassed,
        })
        const reviewAttemptId = isExit
          ? null
          : (completeRes as { session_id?: string } | null)?.session_id || sessionIdRef.current
        setResultAttemptId(reviewAttemptId)
        setIsSubmitted(true)
        setAwaitingGrading(false)
        setShowSubmitConfirm(false)

        if (isTimeout) {
          toast.warning(isVietnamese ? 'Hết thời gian làm bài! Đã tự động nộp bài.' : 'Time is up! Exam auto-submitted.')
        } else if (isExit) {
          toast.success(
            isVietnamese
              ? 'Đã tự động nộp bài và lưu vào Lịch sử bài kiểm tra.'
              : 'Auto-submitted and saved to Exam History.'
          )
        } else {
          toast.success(isVietnamese ? `Nộp bài thành công! Điểm: ${finalScore}%` : `Submitted successfully! Score: ${finalScore}%`)
        }

        if (enrichedWrongs.length > 0 && !sessionIdRef.current) {
          const mistakes = enrichedWrongs.map((w, idx) => {
            const qIdx = (w.question_number || idx + 1) - 1
            const rawQ = effectiveQuestions[qIdx]
            return {
              question_id: rawQ?.id || rawQ?._id || `${courseId}_${chapter?.id || testType}_q${qIdx + 1}`,
              question_text: w.question_text,
              options: rawQ?.options || [],
              user_answer: w.user_selected_answer,
              correct_answer: w.correct_answer,
              explanation: w.explanation || '',
              topic_name_vi: w.category || '',
              source_context: `${testTitle} (${testType})`,
              source_type: testType === 'final-test' ? 'COURSE_FINAL_TEST' : 'COURSE_CHAPTER_TEST',
              source_id: courseId,
              source_title: testTitle,
              domain: w.domain,
              context_id: w.context_id,
              exercise_type: w.exercise_type,
              grammar_knowledge_id: w.grammar_knowledge_id,
            }
          })
          void mistakeService.recordBatchMistakes({ mistakes }).catch(() => {
            toast.warning(isVietnamese ? 'Đã có kết quả, nhưng chưa lưu được câu sai để ôn tập. Vui lòng kiểm tra Sổ tay lỗi sai.' : 'Results are ready, but mistakes could not be saved for review. Please check your mistake notebook.')
          })
        }

        onComplete?.(finalScore, finalPassed, completeRes)
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Chưa lưu được kết quả. Bài làm vẫn được giữ để thử lại.')
        if (mountedRef.current) setShowSubmitConfirm(false)
        if (isExit) throw error
      } finally {
        if (mountedRef.current) setIsSaving(false)

      }
    },
    [
      rawQuestions,
      passingScore,
      courseId,
      chapter,
      isVietnamese,
      testType,
      testTitle,
      onComplete, requiredSkills, awaitingGrading, skillSubmissions, queryClient, skillTaskCount,
      stopExamClock,
    ]
  )

  useEffect(() => {
    handleSubmitTestRef.current = handleSubmitTest
  }, [handleSubmitTest])

  const lastGradedFinalize = useRef('')
  useEffect(() => {
    const skillsToCheck = requiredSkills.length > 0 ? requiredSkills : (['SPEAKING', 'WRITING'] as const)
    if (
      !awaitingGrading ||
      isSaving ||
      !sessionId ||
      !skillsToCheck.every(
        (skill) =>
          countSkillSubmissions(skillSubmissions, skill, ['AI_GRADED', 'TEACHER_REVIEWED']) >=
          skillTaskCount(skill)
      )
    )
      return
    const key = `${sessionId}:${skillSubmissions.map(item => `${item._id}:${item.status}:${item.review_revision || 0}`).join('|')}`
    if (lastGradedFinalize.current === key) return
    lastGradedFinalize.current = key
    void handleSubmitTestRef.current()
  }, [awaitingGrading, isSaving, sessionId, skillSubmissions, requiredSkills, skillTaskCount])


  useEffect(() => {
    if (!isOpen) {
      hasInitializedRef.current = false
      expiresAtMsRef.current = null
      warned5mRef.current = false
      warned1mRef.current = false
      hasAutoSubmittedRef.current = false
      return
    }
    if (hasInitializedRef.current) return
    hasInitializedRef.current = true

    const totalSecs = effectiveDurationMinutes * 60

    if (isRetry) {
      clearTestDraftStorage(courseId, testType, chapter?.id)
      selectedAnswersRef.current = {}
      setSelectedAnswers({})
      setTimeLeft(totalSecs)
      hasAutoSubmittedRef.current = false
      expiresAtMsRef.current = null

      setIsStartingSession(true)
      courseService
        .startCourseTestSession(courseId, chapter?.id || 'final', {
          client_attempt_key: getClientAttemptKey(),
          test_type: testType,
          duration_minutes: effectiveDurationMinutes,
          passing_score: passingScore,
          order_index: Number(chapter?.order || 1),
          raw_questions: rawQuestions,
          retry: true,
        })
        .then((sessionRes) => {
          if (sessionRes && sessionRes.session_id) {
            sessionIdRef.current = sessionRes.session_id
            setSessionId(sessionRes.session_id)
            setSkillSubmissions(sessionRes.skill_submissions || [])
            setSessionPrompts({ speaking: sessionRes.skill_profiles?.speaking?.task_prompt, writing: sessionRes.skill_profiles?.writing?.task_prompt })
            setSkillProfiles(sessionRes.skill_profiles || {})
            setSessionSkillTasks(sessionRes.skill_tasks || {})
            if (typeof sessionRes.passing_score === 'number') setServerPassingScore(sessionRes.passing_score)
            const resolvedDurationMins =
              typeof sessionRes.duration_minutes === 'number' && sessionRes.duration_minutes > 0
                ? sessionRes.duration_minutes
                : effectiveDurationMinutes
            if (typeof sessionRes.duration_minutes === 'number' && sessionRes.duration_minutes > 0) setServerDurationMinutes(sessionRes.duration_minutes)
            if (sessionRes.minimum_scores) setMinimumScores(sessionRes.minimum_scores)
            if (sessionRes.questions?.length) {
              rawQuestionsRef.current = sessionRes.questions
              setSessionQuestions(sessionRes.questions)
            }
            if (sessionRes.status !== 'IN_PROGRESS') {
            setAwaitingGrading(true)
            setResultAttemptId(sessionRes.session_id)
            setIsSubmitted(true)
          }
            const remaining = anchorExamDeadline(sessionRes.expires_at, resolvedDurationMins * 60, sessionRes)
            if (remaining <= 0 && sessionRes.status === 'IN_PROGRESS' && !hasAutoSubmittedRef.current) {
              hasAutoSubmittedRef.current = true
              void handleSubmitTestRef.current(
                true,
                false,
                undefined,
                sessionRes.questions?.length ? sessionRes.questions : undefined
              )
            }
          } else {
            anchorExamDeadline(null, totalSecs)
          }
        })
        .catch((error) => {
          const msg = error instanceof Error ? error.message : 'Chưa mở được phiên thi'
          setSessionStartError(msg)
          toast.error(msg)
          if (testType === 'exercise') {
            anchorExamDeadline(null, totalSecs)
          }
        })
        .finally(() => {
          setIsStartingSession(false)
          setSessionInitDone(true)
        })
      return
    }

    clearTestDraftStorage(courseId, testType, chapter?.id)

    setTimeLeft(totalSecs)
    hasAutoSubmittedRef.current = false
    expiresAtMsRef.current = null
    setIsStartingSession(true)

    courseService
      .startCourseTestSession(courseId, chapter?.id || 'final', {
        client_attempt_key: getClientAttemptKey(),
        test_type: testType,
        duration_minutes: effectiveDurationMinutes,
        passing_score: passingScore,
        order_index: Number(chapter?.order || 1),
        raw_questions: rawQuestions,
      })
      .then((sessionRes) => {
        if (sessionRes && sessionRes.session_id) {
          sessionIdRef.current = sessionRes.session_id
          setSessionId(sessionRes.session_id)
          setSkillSubmissions(sessionRes.skill_submissions || [])
          setSessionPrompts({ speaking: sessionRes.skill_profiles?.speaking?.task_prompt, writing: sessionRes.skill_profiles?.writing?.task_prompt })
          setSkillProfiles(sessionRes.skill_profiles || {})
          setSessionSkillTasks(sessionRes.skill_tasks || {})
          if (typeof sessionRes.passing_score === 'number') setServerPassingScore(sessionRes.passing_score)
          const resolvedDurationMins =
            typeof sessionRes.duration_minutes === 'number' && sessionRes.duration_minutes > 0
              ? sessionRes.duration_minutes
              : effectiveDurationMinutes
          if (typeof sessionRes.duration_minutes === 'number' && sessionRes.duration_minutes > 0) setServerDurationMinutes(sessionRes.duration_minutes)
          if (sessionRes.minimum_scores) setMinimumScores(sessionRes.minimum_scores)
          const resolvedQuestions = sessionRes.questions?.length
            ? sessionRes.questions
            : rawQuestionsRef.current
          if (sessionRes.questions?.length) {
            rawQuestionsRef.current = sessionRes.questions
            setSessionQuestions(sessionRes.questions)
          }
          if (sessionRes.status !== 'IN_PROGRESS') {
            setAwaitingGrading(true)
            setResultAttemptId(sessionRes.session_id)
            setIsSubmitted(true)
          }

          let restoredMap: Record<number, number> | undefined
          if (
            Array.isArray(sessionRes.interim_answers) &&
            sessionRes.interim_answers.length > 0
          ) {
            const nextRestored: Record<number, number> = {}
            sessionRes.interim_answers.forEach((ans) => {
              if (
                typeof ans.question_index === 'number' &&
                typeof ans.selected_index === 'number' &&
                ans.selected_index >= 0
              ) {
                nextRestored[ans.question_index] = ans.selected_index
              }
            })
            if (Object.keys(nextRestored).length > 0) {
              restoredMap = nextRestored
              selectedAnswersRef.current = nextRestored
              setSelectedAnswers(nextRestored)
            }
          }

          const remaining = anchorExamDeadline(sessionRes.expires_at, resolvedDurationMins * 60, sessionRes)
          if (remaining <= 0 && sessionRes.status === 'IN_PROGRESS') {
            if (!hasAutoSubmittedRef.current) {
              hasAutoSubmittedRef.current = true
              void handleSubmitTestRef.current(true, false, restoredMap, resolvedQuestions)
            }
            return
          }
        } else {
          anchorExamDeadline(null, totalSecs)
        }
      })
      .catch((error) => {
        const msg = error instanceof Error ? error.message : 'Chưa mở được phiên thi'
        setSessionStartError(msg)
        toast.error(msg)
        if (testType === 'exercise') {
          anchorExamDeadline(null, totalSecs)
        }
      })
      .finally(() => {
        setIsStartingSession(false)
        setSessionInitDone(true)
      })
  }, [
    effectiveDurationMinutes,
    isOpen,
    isVietnamese,
    courseId,
    chapter?.id,
    chapter?.order,
    testType,
    passingScore,
    rawQuestions,
    isRetry,
    anchorExamDeadline,
    getClientAttemptKey,
  ])

  // Wall-clock server-anchored countdown: immune to background tab throttling
  useEffect(() => {
    if (!isOpen || !sessionInitDone || isStartingSession || isSubmitted || awaitingGrading || examClockStoppedRef.current) return
    if (!sessionId && testType !== 'exercise') return

    if (expiresAtMsRef.current === null) {
      anchorExamDeadline(null, effectiveDurationMinutes * 60)
    }

    const syncRemaining = () => {
      if (examClockStoppedRef.current) return
      const deadlineMs = expiresAtMsRef.current
      if (deadlineMs === null) return
      const remaining = Math.max(0, Math.ceil((deadlineMs - Date.now() - serverClockOffsetMsRef.current) / 1000))
      setTimeLeft((prev) => (prev === remaining ? prev : remaining))

      if (remaining > 0 && remaining <= 60 && !warned1mRef.current) {
        warned1mRef.current = true
        warned5mRef.current = true
        toast.warning('Chỉ còn 1 phút! Bài kiểm tra sẽ tự động nộp khi hết giờ.')
      } else if (remaining > 60 && remaining <= 300 && !warned5mRef.current) {
        warned5mRef.current = true
        toast.warning('Còn 5 phút cuối cùng của bài kiểm tra!')
      }

      if (remaining <= 0 && !hasAutoSubmittedRef.current) {
        hasAutoSubmittedRef.current = true
        void handleSubmitTestRef.current(true)
      }
    }

    syncRemaining()
    const timer = window.setInterval(syncRemaining, 500)
    const handleWindowFocus = () => syncRemaining()
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncRemaining()
      }
    }

    window.addEventListener('focus', handleWindowFocus)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', handleWindowFocus)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [isOpen, sessionInitDone, isStartingSession, isSubmitted, awaitingGrading, sessionId, testType, effectiveDurationMinutes, anchorExamDeadline])

  const wasKickedOutRef = useRef(false)
  useEffect(() => {
    const unsubscribe = useAuthStore.subscribe(() => {
      const isKickedOut = useAuthStore.getState().isKickedOut
      if (isKickedOut && !wasKickedOutRef.current && isOpen && !isSubmitted && !awaitingGrading) {
        wasKickedOutRef.current = true
        toast.warning(
          'Tài khoản của bạn vừa đăng nhập ở thiết bị khác. Hệ thống đã tự động nộp bài và chấm điểm ở thời điểm này!'
        )
        void handleSubmitTest(false)
      }
    })
    return unsubscribe
  }, [isOpen, isSubmitted, awaitingGrading, handleSubmitTest])

  return {
    sessionId,
    isStartingSession,
    sessionInitDone,
    sessionStartError,
    effectiveDurationMinutes,
    skillSubmissions, setSkillSubmissions, awaitingGrading, skillScores, missingSkills, skillProfiles, minimumScores,
    is4Skills,
    hasSpeakingPrompt,
    hasWritingPrompt,
    speakingTasks,
    writingTasks,
    effectiveSpeakingPrompt,
    effectiveSpeakingFileUrl,
    effectiveWritingPrompt,
    effectiveWritingFileUrl,
    showHistoryModal,
    setShowHistoryModal,
    attemptsList,
    bestScore,
    isNewHighScore,
    activeSection,
    setActiveSection,
    selectedAnswers,
    isSubmitted,
    scoreResult,
    resultAttemptId,
    isSaving,
    progressionNote,
    growthDiff,
    wrongQuestionsList,
    showExitConfirm,
    setShowExitConfirm,
    showSubmitConfirm,
    setShowSubmitConfirm,
    rawQuestions: revealedQuestions || rawQuestions,
    testAudioUrl,
    passingScore,
    testTitle,
    timeLeft,
    formatTime,
    handleSelectOption,
    flushMcqAnswersNow,
    handleRetry,
    handleSubmitTest,
  }
}
