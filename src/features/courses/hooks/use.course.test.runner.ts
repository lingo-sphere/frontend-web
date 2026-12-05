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
import { useAuthStore } from '@/features/auth/store/auth.store'
import { toast } from '@/store/toast.store'
import {
  CourseTestQuestion,
  GradedQuestionItem,
  TestAttemptItem,
  WrongQuestionItem,
  AiExplanationsData,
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
  onComplete?: (score: number, isPassed: boolean, resultData?: unknown) => void
}

export function useCourseTestRunner({
  isOpen,
  courseId,
  chapter,
  testType,
  durationMinutes,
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
  onComplete,
}: UseCourseTestRunnerOptions) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'
  const queryClient = useQueryClient()

  const [sessionQuestions, setSessionQuestions] = useState<CourseTestQuestion[] | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [isStartingSession, setIsStartingSession] = useState(false)
  const [sessionInitDone, setSessionInitDone] = useState(false)
  const [skillSubmissions, setSkillSubmissions] = useState<SpeakingSubmissionResponse[]>([])
  const [awaitingGrading, setAwaitingGrading] = useState(false)
  const [skillScores, setSkillScores] = useState<Record<string, number>>({})
  const [missingSkills, setMissingSkills] = useState<string[]>([])
  const [skillProfiles, setSkillProfiles] = useState<{ speaking?: CourseSkillProfile; writing?: CourseSkillProfile }>({})
  const [sessionPrompts, setSessionPrompts] = useState<{ speaking?: string; writing?: string }>({})

  const hasSpeaking = Boolean(speakingPrompt || chapter?.speaking_prompt)
  const hasWriting = Boolean(writingPrompt || chapter?.writing_prompt)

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
    if (hasSpeaking || hasWriting) return true
    return false
  }, [category, skills, hasSpeaking, hasWriting])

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
  const [isLoadingAi, setIsLoadingAi] = useState(false)
  const [showAiDetails, setShowAiDetails] = useState(false)
  const [aiExplanations, setAiExplanations] = useState<AiExplanationsData | null>(null)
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

  const passingScore =
    testType === 'challenge'
      ? chapter?.challengeTest?.passingScore ||
        chapter?.challenge_passing_score ||
        80
      : 80

  const testTitle =
    testType === 'challenge'
      ? (isVietnamese ? `Bài test thử thách cuối chương - ${chapter?.title || ''}` : `Chapter Challenge Test - ${chapter?.title || ''}`)
      : testType === 'post-mini'
      ? (isVietnamese ? `Bài kiểm tra cuối chương - ${chapter?.title || ''}` : `Chapter End Test - ${chapter?.title || ''}`)
      : testType === 'final-test'
      ? (isVietnamese ? 'Bài thi tốt nghiệp khóa học (Exit Test)' : 'Course Final Graduation Test (Exit Test)')
      : (isVietnamese ? `Bài luyện tập trắc nghiệm (${chapter?.title || ''})` : `Multiple Choice Practice (${chapter?.title || ''})`)

  const effectiveDurationMinutes = useMemo(() => {
    if (typeof durationMinutes === 'number' && durationMinutes > 0) return durationMinutes
    const chDur =
      chapter?.challenge_duration_minutes
    if (typeof chDur === 'number' && chDur > 0) return chDur
    return testType === 'final-test' ? 60 : 15
  }, [durationMinutes, chapter, testType])

  const hasInitializedRef = useRef(false)
  const handleSubmitTestRef = useRef<(isTimeout?: boolean, isExit?: boolean) => Promise<void>>(async () => {})
  const sessionIdRef = useRef<string | null>(null)
  const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const [timeLeft, setTimeLeft] = useState<number>(effectiveDurationMinutes * 60)
  const [hasAutoSubmitted, setHasAutoSubmitted] = useState(false)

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

  const handleSelectOption = (qIdx: number, optIdx: number) => {
    if (isSubmitted || awaitingGrading) return
    setSelectedAnswers((prev) => {
      const next = { ...prev, [qIdx]: optIdx }
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current)
      syncTimeoutRef.current = setTimeout(() => {
        const currentSessionId = sessionIdRef.current
        if (currentSessionId) {
          const answersToSync = Object.entries(next).map(([idxStr, oIdx]) => {
            const numIdx = Number(idxStr)
            const q = rawQuestions[numIdx]
            return {
              question_index: numIdx,
              question_id: q?._id || q?.id,
              selected_index: oIdx,
              selected_option: q?.options?.[oIdx] ?? '',
            }
          })
          courseService.syncCourseTestAnswers(currentSessionId, answersToSync).catch(() => {})
        }
      }, 1500)

      return next
    })
  }

  const handleRetry = useCallback(() => {
    clearTestDraftStorage(courseId, testType, chapter?.id)
    sessionIdRef.current = null
    setSessionId(null)
    setSkillSubmissions([])
    setAwaitingGrading(false)
    setSkillScores({})
    setSessionQuestions(null)
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current)
    }
    setSelectedAnswers({})
    setIsSubmitted(false)
    setScoreResult(null)
    setAiExplanations(null)
    setWrongQuestionsList([])
    setRevealedQuestions(null)
    setShowAiDetails(false)
    setTimeLeft(effectiveDurationMinutes * 60)
    setHasAutoSubmitted(false)

    setIsStartingSession(true)
    setSessionInitDone(false)
    courseService
      .startCourseTestSession(courseId, chapter?.id || 'final', {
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
          if (sessionRes.questions?.length) setSessionQuestions(sessionRes.questions)
          if (sessionRes.status !== 'IN_PROGRESS') setAwaitingGrading(true)
          if (sessionRes.expires_at) {
            const serverRemaining = Math.max(
              0,
              Math.floor((new Date(sessionRes.expires_at).getTime() - Date.now()) / 1000)
            )
            if (serverRemaining > 0) {
              setTimeLeft(serverRemaining)
            }
          }
        }
      })
      .catch((error) => toast.error(error instanceof Error ? error.message : 'Chưa mở được phiên thi'))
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
  ])

  const handleSubmitTest = useCallback(
    async (isTimeout = false, isExit = false) => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current)
      }
      if (!sessionIdRef.current && testType !== 'exercise') { toast.error('Chưa có phiên thi hợp lệ. Vui lòng mở lại bài kiểm tra.'); return }
      if (!isTimeout && !isExit && is4Skills && !awaitingGrading && ['SPEAKING', 'WRITING'].some(skill => !skillSubmissions.some(item => item.skill === skill))) {
        toast.info('Hãy nộp bài Nói và Viết trước khi nộp kết quả tổng. Nếu AI lỗi, bạn có thể thử chấm lại bài đã nộp.')
        setShowSubmitConfirm(false)
        return
      }
      const answersPayload = rawQuestions.map((q, idx) => {
        const chosen = selectedAnswers[idx]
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
      rawQuestions.forEach((q, idx) => {
        const chosen = selectedAnswers[idx]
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
      const fallbackScore = rawQuestions.length > 0 ? Math.round((fallbackCorrect / rawQuestions.length) * 100) : 100

      setIsSaving(true)
      try {
        let finalScore = fallbackScore
        let finalCorrect = fallbackCorrect
        let finalTotal = rawQuestions.length
        let finalPassed = fallbackScore >= passingScore
        let finalWrongs: WrongQuestionItem[] = fallbackWrongs
        let completeRes: unknown = null

        const applyGradedResult = (
          gradedList?: GradedQuestionItem[],
          wrongs?: WrongQuestionItem[]
        ) => {
          if (Array.isArray(gradedList) && gradedList.length > 0) {
            const updated = rawQuestions.map((q, idx) => {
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
            const updated = rawQuestions.map((q, idx) => {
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
                const chosen = selectedAnswers[idx]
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
            total_questions: rawQuestions.length,
            passing_score: passingScore,
            order_index: Number(chapter.order || 1),
            answers: answersPayload,
          })
          if (saveRes.assessment_status === 'AWAITING_GRADING') {
            setAwaitingGrading(true)
            setSkillScores(saveRes.skill_scores || {})
            setMissingSkills(saveRes.missing_skills || [])
            setShowSubmitConfirm(false)
            void queryClient.invalidateQueries({ queryKey: toeicKeys.courseAttempts() })
            void queryClient.invalidateQueries({ queryKey: progressKeys.testAttempts() })
            void queryClient.invalidateQueries({ queryKey: progressKeys.courses() })
            toast.info(saveRes.message)
            return
          }
          setSkillScores(saveRes.skill_scores || {})
          completeRes = saveRes
          finalScore = saveRes.score
          finalPassed = saveRes.is_passed
          if (typeof saveRes.correct_count === 'number') finalCorrect = saveRes.correct_count
          if (typeof saveRes.total_questions === 'number') finalTotal = saveRes.total_questions
          if (Array.isArray(saveRes.wrong_questions)) finalWrongs = saveRes.wrong_questions
          if (saveRes.highest_score) setBestScore(saveRes.highest_score)
          if (Array.isArray(saveRes.attempts)) setAttemptsList(saveRes.attempts)
          applyGradedResult(saveRes.graded_questions, saveRes.wrong_questions)
        } else if (testType === 'post-mini' && chapter?.id) {
          const saveRes = await courseService.submitModulePostMini(courseId, chapter.id, {
            session_id: sessionIdRef.current || undefined,
            score: fallbackScore,
            correct_count: fallbackCorrect,
            total_questions: rawQuestions.length,
            order_index: Number(chapter.order || 1),
            answers: answersPayload,
          })
          if (saveRes.assessment_status === 'AWAITING_GRADING') {
            setAwaitingGrading(true)
            setSkillScores(saveRes.skill_scores || {})
            setMissingSkills(saveRes.missing_skills || [])
            setShowSubmitConfirm(false)
            void queryClient.invalidateQueries({ queryKey: toeicKeys.courseAttempts() })
            void queryClient.invalidateQueries({ queryKey: progressKeys.testAttempts() })
            void queryClient.invalidateQueries({ queryKey: progressKeys.courses() })
            toast.info(saveRes.message)
            return
          }
          setSkillScores(saveRes.skill_scores || {})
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
          if (Array.isArray(saveRes.attempts)) setAttemptsList(saveRes.attempts)
          applyGradedResult(saveRes.graded_questions, saveRes.wrong_questions)
        } else if (testType === 'final-test') {
          const saveRes = await courseService.submitCourseFinalTest(courseId, {
            session_id: sessionIdRef.current || undefined,
            score: fallbackScore,
            correct_count: fallbackCorrect,
            total_questions: rawQuestions.length,
            answers: answersPayload,
          })
          if (saveRes.assessment_status === 'AWAITING_GRADING') {
            setAwaitingGrading(true)
            setSkillScores(saveRes.skill_scores || {})
            setMissingSkills(saveRes.missing_skills || [])
            setShowSubmitConfirm(false)
            void queryClient.invalidateQueries({ queryKey: toeicKeys.courseAttempts() })
            void queryClient.invalidateQueries({ queryKey: progressKeys.testAttempts() })
            void queryClient.invalidateQueries({ queryKey: progressKeys.courses() })
            toast.info(saveRes.message)
            return
          }
          setSkillScores(saveRes.skill_scores || {})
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
          const rawQ = rawQuestions[qIdx]
          return {
            ...w,
            domain: courseMistakeDomain(rawQ, w),
            context_id: rawQ?.context_id,
            exercise_type: rawQ?.exercise_type,
            grammar_knowledge_id: rawQ?.grammar_knowledge_id,
          }
        })

        setWrongQuestionsList(enrichedWrongs)
        setScoreResult({
          correctCount: finalCorrect,
          totalQuestions: finalTotal,
          score: finalScore,
          isPassed: finalPassed,
        })
        setIsSubmitted(true)
        setAwaitingGrading(false)
        clearTestDraftStorage(courseId, testType, chapter?.id)
        setShowSubmitConfirm(false)
        void queryClient.invalidateQueries({ queryKey: toeicKeys.courseAttempts() })
        void queryClient.invalidateQueries({ queryKey: progressKeys.testAttempts() })
        void queryClient.invalidateQueries({ queryKey: progressKeys.courses() })
        refreshGamificationAfterActivity(queryClient)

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
            const rawQ = rawQuestions[qIdx]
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

        if (enrichedWrongs.length > 0) {
          setIsLoadingAi(true)
          setShowAiDetails(true)
          courseService
            .explainTestMistakes(courseId, {
              test_title: testTitle,
              test_type: testType,
              wrong_questions: enrichedWrongs,
            })
            .then((res: { data?: AiExplanationsData } | AiExplanationsData) => {
              const data = 'data' in res && res.data ? res.data : (res as AiExplanationsData)
              setAiExplanations(data)

            })
            .catch(() => setAiExplanations(null))
            .finally(() => setIsLoadingAi(false))
        }

        onComplete?.(finalScore, finalPassed, completeRes)
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Chưa lưu được kết quả. Bài làm vẫn được giữ để thử lại.')
        setShowSubmitConfirm(false)
      } finally {
        setIsSaving(false)

      }
    },
    [
      rawQuestions,
      selectedAnswers,
      passingScore,
      courseId,
      chapter,
      isVietnamese,
      testType,
      testTitle,
      onComplete, is4Skills, awaitingGrading, skillSubmissions, queryClient,
    ]
  )

  useEffect(() => {
    handleSubmitTestRef.current = handleSubmitTest
  }, [handleSubmitTest])

  const lastGradedFinalize = useRef('')
  useEffect(() => {
    if (!awaitingGrading || isSaving || !sessionId || !['SPEAKING', 'WRITING'].every(skill => skillSubmissions.some(item => item.skill === skill && ['AI_GRADED', 'TEACHER_REVIEWED'].includes(item.status)))) return
    const key = `${sessionId}:${skillSubmissions.map(item => `${item._id}:${item.status}:${item.review_revision || 0}`).join('|')}`
    if (lastGradedFinalize.current === key) return
    lastGradedFinalize.current = key
    void handleSubmitTestRef.current()
  }, [awaitingGrading, isSaving, sessionId, skillSubmissions])


  useEffect(() => {
    if (!isOpen) {
      hasInitializedRef.current = false
      return
    }
    if (hasInitializedRef.current) return
    hasInitializedRef.current = true

    const totalSecs = effectiveDurationMinutes * 60

    if (isRetry) {
      clearTestDraftStorage(courseId, testType, chapter?.id)
      setSelectedAnswers({})
      setTimeLeft(totalSecs)
      setHasAutoSubmitted(false)

      setIsStartingSession(true)
      courseService
        .startCourseTestSession(courseId, chapter?.id || 'final', {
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
          if (sessionRes.questions?.length) setSessionQuestions(sessionRes.questions)
          if (sessionRes.status !== 'IN_PROGRESS') setAwaitingGrading(true)
            if (sessionRes.expires_at) {
              const serverRemaining = Math.max(
                0,
                Math.floor((new Date(sessionRes.expires_at).getTime() - Date.now()) / 1000)
              )
              if (serverRemaining > 0) {
                setTimeLeft(serverRemaining)
              }
            }
          }
        })
        .catch(() => {})
        .finally(() => {
          setIsStartingSession(false)
          setSessionInitDone(true)
        })
      return
    }

    clearTestDraftStorage(courseId, testType, chapter?.id)

    setTimeLeft(totalSecs)
    setHasAutoSubmitted(false)
    setIsStartingSession(true)

    courseService
      .startCourseTestSession(courseId, chapter?.id || 'final', {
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
          if (sessionRes.questions?.length) setSessionQuestions(sessionRes.questions)
          if (sessionRes.status !== 'IN_PROGRESS') setAwaitingGrading(true)
          if (sessionRes.expires_at) {
            const serverRemaining = Math.max(
              0,
              Math.floor((new Date(sessionRes.expires_at).getTime() - Date.now()) / 1000)
            )
            if (serverRemaining <= 0 && sessionRes.status === 'IN_PROGRESS') {
              setTimeLeft(0)
              handleSubmitTestRef.current(true)
              return
            }
            setTimeLeft(serverRemaining)
          }

          if (
            Array.isArray(sessionRes.interim_answers) &&
            sessionRes.interim_answers.length > 0
          ) {
            const restoredMap: Record<number, number> = {}
            sessionRes.interim_answers.forEach((ans) => {
              if (
                typeof ans.question_index === 'number' &&
                typeof ans.selected_index === 'number' &&
                ans.selected_index >= 0
              ) {
                restoredMap[ans.question_index] = ans.selected_index
              }
            })
            if (Object.keys(restoredMap).length > 0) {
              setSelectedAnswers(restoredMap)
            }
          }
        }
      })
      .catch((error) => toast.error(error instanceof Error ? error.message : 'Chưa mở được phiên thi'))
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
  ])

  useEffect(() => {
    if (!isOpen || isSubmitted || awaitingGrading || !sessionId || timeLeft <= 0) return
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          if (!hasAutoSubmitted) {
            setHasAutoSubmitted(true)
            handleSubmitTest(true)
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [isOpen, isSubmitted, awaitingGrading, sessionId, timeLeft, hasAutoSubmitted, handleSubmitTest])

  const wasKickedOutRef = useRef(false)
  useEffect(() => {
    const unsubscribe = useAuthStore.subscribe(() => {
      const isKickedOut = useAuthStore.getState().isKickedOut
      if (isKickedOut && !wasKickedOutRef.current && isOpen && !isSubmitted) {
        wasKickedOutRef.current = true
        toast.warning(
          'Tài khoản của bạn vừa đăng nhập ở thiết bị khác. Hệ thống đã tự động nộp bài và chấm điểm ở thời điểm này!'
        )
        void handleSubmitTest(false)
      }
    })
    return unsubscribe
  }, [isOpen, isSubmitted, handleSubmitTest])

  return {
    sessionId,
    isStartingSession,
    sessionInitDone,
    effectiveDurationMinutes,
    skillSubmissions, setSkillSubmissions, awaitingGrading, skillScores, missingSkills, skillProfiles,
    is4Skills,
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
    isSaving,
    progressionNote,
    growthDiff,
    isLoadingAi,
    showAiDetails,
    setShowAiDetails,
    aiExplanations,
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
    handleRetry,
    handleSubmitTest,
  }
}
