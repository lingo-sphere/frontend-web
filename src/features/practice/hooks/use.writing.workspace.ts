import { resolvePracticeDifficulty } from '@/features/practice/lib/practice-difficulty'
import { readSkillDraft, writeSkillDraft } from '@/features/practice/lib/skill-draft'
import { getTimeSeconds, getSavedTimeModePreference } from '@/features/practice/lib/writing-time-mode'
// Hook quản lý trạng thái bài tập luyện viết, lưu bản nháp và gửi chấm điểm bài luận AI.

import { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams, useSearchParams } from '@/lib/navigation'
import { useApp } from '@/contexts/app.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { practiceService } from '@/features/practice/services/practice.service'
import { useWritingExercisesQuery, useWritingExerciseByIdQuery, useWritingRecommendationsQuery } from '@/features/practice/hooks/use.practice.query'
import { practiceKeys } from '@/features/practice/keys/practice.keys'
import { refreshGamificationAfterActivity } from '@/features/progress/utils/gamification-refresh'
import { useLanguage } from '@/hooks/use.language'
import { toast } from '@/store/toast.store'
import {
  buildFreeAiQuotaToastMessage,
  isFreeAiQuotaError,
} from '@/features/practice/lib/ai-quota-message'
import type {
  WritingExercise,
  WritingSubmission,
  WritingStats,
  WritingProgress,
  WritingLevel,
  ExerciseType,
  WritingSkillType,
  WritingRecommendation,
} from '@/features/practice/types/writing'
import { tUi } from '@/i18n/ui.text'

export type WritingView = 'home' | 'exercises' | 'detail' | 'workspace' | 'result' | 'history'

function toWritingLevel(val?: string, difficulty?: string, cefr?: string): WritingLevel {
  const valid: WritingLevel[] = ['BASIC', 'INTERMEDIATE', 'ADVANCED']
  if (val && (valid as string[]).includes(val)) {
    return val as WritingLevel
  }
  if (difficulty === 'EASY' || cefr === 'A2') return 'BASIC'
  if (difficulty === 'HARD' || cefr === 'B2' || cefr === 'C1') return 'ADVANCED'
  return 'INTERMEDIATE'
}

function toExerciseType(val?: string): ExerciseType {
  const valid: ExerciseType[] = [
    'DESCRIBE_PICTURE',
    'WRITE_EMAIL',
    'EXPRESS_OPINION',
    'SENTENCE_ARRANGEMENT',
    'PARAPHRASING',
    'KEYWORD_WRITING',
    'TOPIC_WRITING',
    'DIARY',
  ]
  if (val && (valid as string[]).includes(val)) {
    return val as ExerciseType
  }
  return 'DESCRIBE_PICTURE'
}

function mapBackendToWritingExercise(item: any): WritingExercise {
  return {
    id: item._id,
    code: item.code,
    grading_standard: item.grading_standard || 'PRACTICAL', task_requirements: item.task_requirements || [], image_description: item.image_description || '',
    title: item.title,
    title_vi: item.title_vi || item.title,
    description: item.description || '',
    description_vi: item.description_vi || item.description || '',
    domain: 'WRITING',
    context_id: item.context_id,
    context_path: item.context_path || [],
    exercise_type: toExerciseType(item.exercise_type),
    estimated_minutes: item.estimated_minutes || 10,
    writing_level: toWritingLevel(item.writing_level, item.difficulty_level, item.cefr_level),
    toeic_part: item.toeic_part || 1,
    prompt_en: item.prompt_en || item.prompt_text || item.task_prompt || item.title,
    prompt_vi: item.prompt_vi || item.prompt_text_vi || item.title_vi,
    instruction_en: item.instruction_en || item.instructions || item.description || '',
    instruction_vi: item.instruction_vi || '',
    instructions: item.instruction_vi || item.instruction_en || item.instructions || item.description,
    prompt_image_id: item.prompt_image_id || item.image_media_id || item.media_id,
    media_id: item.media_id || item.prompt_image_id,
    reference_media_id: item.reference_media_id,
    directions: item.directions || [],
    directions_vi: item.directions_vi || [],
    source_text: item.source_text || item.incoming_email?.body || '',
    source_text_vi: item.source_text_vi || '',
    incoming_email: item.incoming_email || (item.source_text ? { body: item.source_text } : undefined),
    background_context: item.background_context,
    background_context_vi: item.background_context_vi,
    guiding_questions: item.guiding_questions || [],
    guiding_questions_vi: item.guiding_questions_vi || [],
    keywords: item.keywords || [],
    grammar_knowledge_id: item.grammar_knowledge_id,
    target_grammar_knowledge_ids: Array.isArray(item.target_grammar_knowledge_ids) ? item.target_grammar_knowledge_ids : [],
    min_words: item.min_words ?? 45,
    max_words: item.max_words ?? 85,
    difficulty_level: resolvePracticeDifficulty(item.difficulty_level, item.writing_level, item.cefr_level),
    cefr_level: item.cefr_level || 'B1',
    total_attempts: typeof item.total_attempts === 'number' ? item.total_attempts : 0,
    avg_score: typeof item.avg_score === 'number' ? item.avg_score : undefined,
    status: 'PUBLISHED',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
}

function mapBackendToSubmission(sub: any): WritingSubmission {
  const aiEval = sub.ai_evaluation || {}
  const exerciseId = typeof sub.exercise_id === 'object' ? sub.exercise_id?._id : sub.exercise_id
  const exercise = sub.exercise || (sub.task_snapshot
    ? { ...sub.task_snapshot, _id: exerciseId, cefr_level: sub.task_snapshot.writing_level }
    : typeof sub.exercise_id === 'object' ? sub.exercise_id : null)
  return {
    teacher_review: sub.teacher_review,
    exercise: exercise ? mapBackendToWritingExercise(exercise) : undefined,
    writing_srs_version: sub.writing_srs_version, writing_srs_summary: sub.writing_srs_summary,
    grading_standard: sub.grading_standard, grading_version: sub.grading_version, raw_score: sub.raw_score, max_score: sub.max_score, grading_model: sub.grading_model,
    id: sub._id || sub.id,
    user_id: sub.user_id,
    exercise_id: exerciseId,
    content: sub.content || '',
    word_count: sub.word_count || 0,
    version_number: sub.version_number || 1,
    drafts: [],
    is_draft: sub.is_draft || false,
    overall_score: sub.overall_score ?? undefined,
    task_achievement_score: sub.task_achievement_score,
    coherence_score: sub.coherence_score,
    lexical_resource_score: sub.lexical_resource_score,
    grammatical_accuracy_score: sub.grammatical_accuracy_score,
    naturalness_score: sub.naturalness_score,
    register_score: sub.register_score,
    parent_submission_id: sub.parent_submission_id,
    scaffold_blocks: sub.scaffold_blocks || [],
    writing_time_seconds: sub.writing_time_seconds || 0,
    domain: 'WRITING',
    status: sub.status || 'COMPLETED',
    submitted_at: sub.submitted_at || sub.created_at,
    created_at: sub.created_at,
    ai_evaluation: {
      ...aiEval,
      overall_feedback: aiEval.detailed_feedback || aiEval.overall_feedback || '',
      errors: (aiEval.grammar_errors || []).map((err: any) => ({
        type: ['GRAMMAR', 'SPELLING', 'PUNCTUATION', 'VOCABULARY', 'STYLE', 'FORMAT'].includes(err.category) ? err.category : err.type || 'GRAMMAR',
        original: err.original || '',
        correction: err.corrected || err.correction || '',
        explanation: err.explanation || '',
        rule_code: err.rule_code, target_phrase: err.target_phrase, position: err.position, validation_status: err.validation_status, locations: err.locations,
      })),
      suggested_version: aiEval.improved_version || aiEval.suggested_version || sub.content,
      overall_strengths: aiEval.strengths?.join(' ') || aiEval.overall_strengths,
      overall_weaknesses: aiEval.weaknesses?.join(' ') || aiEval.overall_weaknesses,
      improvement_tips: aiEval.actionable_tips || aiEval.improvement_tips || [],
    },
  }
}

export function useWritingWorkspace() {
  const queryClient = useQueryClient()
  const { showAction } = useApp()
  const { isVietnamese } = useLanguage()
  const navigate = useNavigate()
  const params = useParams()
  const searchParams = useSearchParams()
  const userId = useAuthStore((state) => state.user?.user_id)
  const pageParam = Number(searchParams.get('page') || 1)
  const historyPage = Number.isSafeInteger(pageParam) && pageParam > 0 ? pageParam : 1
  const requestedContextId = searchParams.get('context_id') || ''
  const requestedGrammarId = searchParams.get('grammar_knowledge_id') || ''
  const [historyStandard, setHistoryStandard] = useState<'all' | 'TOEIC' | 'PRACTICAL'>('all')
  const [historyLevel, setHistoryLevel] = useState<'all' | WritingLevel>('all')
  const [historySort, setHistorySort] = useState<'recent' | 'highest_score' | 'lowest_score'>('recent')
  const reviewSessionId = searchParams.get('review_session') || undefined
  const parentSubmissionId = searchParams.get('parent') || undefined
  const attemptId = searchParams.get('attempt') || undefined
  const rawPath = params?.slug || params?.['*']
  const path = Array.isArray(rawPath) ? rawPath.join('/') : rawPath || ''

  // Parse view từ URL
  const initialView = useMemo((): WritingView => {
    if (path.startsWith('exercises')) return 'exercises'
    if (path.startsWith('exercise/')) return 'detail'
    if (path.startsWith('workspace/')) return 'workspace'
    if (path.startsWith('result/')) return 'result'
    if (path.startsWith('history')) return 'history'
    return 'exercises'
  }, [path])

  const currentView = initialView
  const [selectedExercise, setSelectedExercise] = useState<WritingExercise | null>(null)
  const [currentSubmission, setCurrentSubmission] = useState<WritingSubmission | null>(null)
  const historyQuery = useQuery({
    queryKey: ['writing', 'history', userId, historyPage, historyStandard, historyLevel, historySort],
    queryFn: async () => {
      const response = await practiceService.getMyWritingSubmissions(undefined, {
        page: historyPage,
        limit: 10,
        grading_standard: historyStandard !== 'all' ? historyStandard : undefined,
        writing_level: historyLevel !== 'all' ? historyLevel : undefined,
        sort_by: historySort,
      })
      return response?.data || response
    },
    enabled: Boolean(userId) && currentView === 'history',
  })
  const historySubmissions: WritingSubmission[] = useMemo(() => {
    const items = historyQuery.data?.items || (Array.isArray(historyQuery.data) ? historyQuery.data : [])
    return items.map(mapBackendToSubmission)
  }, [historyQuery.data])
  const scoreGroups: NonNullable<WritingStats['score_groups']> = historyQuery.data?.score_groups || []
  useEffect(() => {
    if (currentView !== 'history' || !historyQuery.data || historyQuery.isFetching) return
    const lastPage = Math.max(1, Number(historyQuery.data.total_pages || 1))
    if (historyPage > lastPage) {
      navigate(`/writing/history${lastPage > 1 ? `?page=${lastPage}` : ''}`, { replace: true })
    }
  }, [currentView, historyQuery.data, historyQuery.isFetching, historyPage, navigate])
  const [isInitialized, setIsInitialized] = useState(false)
  const [initError, setInitError] = useState<string | null>(null)

  // Extract exercise ID từ URL (CHỈ cho exercise/ và workspace/, KHÔNG cho result/)
  const exerciseIdFromUrl = useMemo((): string | null => {
    if (!path) return null
    // Chỉ match exercise/ và workspace/, KHÔNG match result/
    const match = path.match(/^(?:exercise|workspace)\/([^\/]+)/)
    return match?.[1] || null
  }, [path])

  // Extract submission ID từ URL (cho result view)
  const submissionIdFromUrl = useMemo((): string | null => {
    if (!path) return null
    const match = path.match(/^result\/([^\/]+)/)
    return match?.[1] || null
  }, [path])

  const writingExerciseQueryParams =
    requestedContextId || requestedGrammarId
      ? {
          ...(requestedContextId ? { context_id: requestedContextId } : {}),
          ...(requestedGrammarId ? { grammar_knowledge_id: requestedGrammarId } : {}),
        }
      : undefined
  const { data: rawWritingExercises = [], isLoading: isLoadingExercises } = useWritingExercisesQuery(
    writingExerciseQueryParams
  )

  // Exercise list mapped
  const exerciseList: WritingExercise[] = useMemo(() => {
    return rawWritingExercises.map(mapBackendToWritingExercise)
  }, [rawWritingExercises])

  // Fetch single exercise by ID từ URL (khi direct access)
  const { data: fetchedExerciseById, isLoading: isLoadingExerciseById, error: exerciseError } = useWritingExerciseByIdQuery(exerciseIdFromUrl)

  // Initialize: load exercise/submission từ URL params
  useEffect(() => {
    if (!isInitialized) return
    let cancelled = false

    // Case 1: Direct access với exercise ID
    if (exerciseIdFromUrl && selectedExercise?.id !== exerciseIdFromUrl) {
      // Thử tìm trong exerciseList trước
      const found = exerciseList.find((ex) => ex.id === exerciseIdFromUrl)
      if (found) {
        setSelectedExercise(found)
        return
      }
      // Nếu không có trong list, sẽ dùng fetchedExerciseById từ query
    }

    // Case 2: Direct access với submission ID (result view)
    if (currentView === 'result' && submissionIdFromUrl && currentSubmission?.id !== submissionIdFromUrl) {
      // Fetch submission từ API
      practiceService.getWritingSubmissionById(submissionIdFromUrl)
        .then((res: any) => {
          if (cancelled) return
          const sub = mapBackendToSubmission(res)
          setCurrentSubmission(sub)
          // Tìm exercise đầy đủ từ exerciseList, bổ sung/ghi đè bằng dữ liệu từ res.exercise nếu có
          const listMatch = exerciseList.find((e) => e.id === sub.exercise_id)
          const mappedResEx = res.exercise ? mapBackendToWritingExercise(res.exercise) : null
          const ex = listMatch && mappedResEx
            ? {
                ...listMatch,
                ...Object.fromEntries(
                  Object.entries(mappedResEx).filter(([, v]) => v !== '' && v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0))
                ),
              } as WritingExercise
            : mappedResEx || listMatch
          if (ex) setSelectedExercise(ex)
          else setInitError(tUi('Không còn thông tin đề bài để xem kết quả'))
        })
        .catch((err) => {
          if (cancelled) return
          console.error('[useWritingWorkspace] Error fetching submission:', err)
          setInitError(tUi('Không thể tải kết quả bài làm'))
        })
    }
    return () => { cancelled = true }
  }, [isInitialized, exerciseIdFromUrl, submissionIdFromUrl, currentView, selectedExercise, currentSubmission, exerciseList])

  // Set selectedExercise khi fetchedExerciseById available
  useEffect(() => {
    if (fetchedExerciseById && fetchedExerciseById._id === exerciseIdFromUrl && selectedExercise?.id !== exerciseIdFromUrl) {
      const mapped = mapBackendToWritingExercise(fetchedExerciseById)
      setSelectedExercise(mapped)
    }
  }, [fetchedExerciseById, selectedExercise, exerciseIdFromUrl])

  // Set error nếu fetch failed
  useEffect(() => {
    if (exerciseError && exerciseIdFromUrl) {
      setInitError(tUi('Không thể tải bài tập. Vui lòng thử lại.'))
    }
  }, [exerciseError, exerciseIdFromUrl])

  // Mark as initialized sau khi exercise list loaded
  useEffect(() => {
    if (!isLoadingExercises && !isInitialized) {
      setIsInitialized(true)
    }
  }, [isLoadingExercises, isInitialized])

  // Draft state
  const draftScope = `${userId}:${selectedExercise?.id}:${reviewSessionId || attemptId || parentSubmissionId || 'practice'}`
  const [draft, setDraft] = useState<{ scope?: string; content: string }>({ content: '' })
  const draftContent = draft.scope === draftScope ? draft.content : ''
  const setDraftContent = useCallback((content: string) => {
    setDraft({ scope: draftScope, content })
  }, [draftScope])
  const [draftVersion, setDraftVersion] = useState<number>(1)

  // Xác định thời gian làm bài chính xác (ưu tiên URL query param -> sessionStorage -> preference đã lưu -> normal mode)
  const getInitialTimeSeconds = useCallback((ex: WritingExercise | null, querySeconds?: string | null): number => {
    if (querySeconds && !isNaN(Number(querySeconds)) && Number(querySeconds) > 0) {
      return Number(querySeconds)
    }
    if (typeof window !== 'undefined' && ex?.id) {
      const stored = sessionStorage.getItem(`writing_time_${ex.id}`)
      if (stored && !isNaN(Number(stored)) && Number(stored) > 0) {
        return Number(stored)
      }
    }
    if (ex) {
      const savedPref = getSavedTimeModePreference(ex.exercise_type)
      const estimatedMins = ex.estimated_minutes || 10
      if (savedPref) {
        return getTimeSeconds(ex.exercise_type, savedPref.mode, estimatedMins)
      }
      return getTimeSeconds(ex.exercise_type, 'normal', estimatedMins)
    }
    return 10 * 60
  }, [])

  const [timeSeconds, setTimeSeconds] = useState<number>(() => {
    const timeParam = searchParams.get('time')
    if (timeParam && !isNaN(Number(timeParam)) && Number(timeParam) > 0) {
      return Number(timeParam)
    }
    return 10 * 60
  })

  // Đồng bộ timeSeconds khi query param hoặc selectedExercise thay đổi
  useEffect(() => {
    const timeParam = searchParams.get('time')
    if (timeParam && !isNaN(Number(timeParam)) && Number(timeParam) > 0) {
      setTimeSeconds(Number(timeParam))
    } else if (selectedExercise && currentView === 'workspace') {
      const resolved = getInitialTimeSeconds(selectedExercise, timeParam)
      setTimeSeconds(resolved)
    }
  }, [searchParams, selectedExercise, currentView, getInitialTimeSeconds])

  // Sync selectedExercise khi exerciseList load xong
  useEffect(() => {
    if (isInitialized && exerciseIdFromUrl && !selectedExercise && exerciseList.length > 0) {
      const found = exerciseList.find((ex) => ex.id === exerciseIdFromUrl)
      if (found) {
        setSelectedExercise(found)
      }
    }
  }, [isInitialized, exerciseIdFromUrl, selectedExercise, exerciseList])

  // TOEIC task bands and practical performance are not averaged together.
  const stats: WritingStats = useMemo(() => {
    const total = historySubmissions.length

    const practical = historySubmissions.filter(submission => submission.grading_standard === 'PRACTICAL' && ['writing-v2', 'writing-v3', 'writing-v4'].includes(submission.grading_version || ''))
    const average = (selector: (s: WritingSubmission) => number | null | undefined) => {
      const values = practical.map(selector).filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
      if (!values.length) return null
      const raw = values.reduce((a, b) => a + b, 0) / values.length
      const clamped = Math.max(0, Math.min(100, raw))
      return Math.round(clamped * 10) / 10
    }

    const avgScore = average((s) => s.overall_score ?? 0)
    const avgGrammar = average((s) => s.grammatical_accuracy_score)
    const avgVocab = average((s) => s.lexical_resource_score)
    const avgTask = average((s) => s.task_achievement_score)
    const avgCoherence = average((s) => s.coherence_score)
    const avgNaturalness = average((s) => s.naturalness_score)
    const avgRegister = average((s) => s.register_score)

    const avgTime =
      total > 0
        ? Math.round(
          historySubmissions.reduce((sum, s) => sum + (s.writing_time_seconds || 0), 0) /
          total /
          60
        )
        : 0

    return {
      practical_submissions: practical.length, score_groups: scoreGroups,
      total_submissions: total,
      average_score: avgScore,
      total_words_written: historySubmissions.reduce((sum, s) => sum + (s.word_count || 0), 0),
      average_grammar_accuracy: avgGrammar,
      average_vocabulary_usage: avgVocab,
      average_writing_time_minutes: avgTime,
      score_breakdown: {
        task_achievement: avgTask,
        coherence: avgCoherence,
        vocabulary: avgVocab,
        grammar: avgGrammar,
        naturalness: avgNaturalness,
        register: avgRegister,
      },
    }
  }, [historySubmissions, scoreGroups])

  // Get user ID from auth store

  // Fetch recommendations from API
  const { data: recommendationData } = useWritingRecommendationsQuery(userId || null, 4)

  // Derive recommendations from API response
  const recommendations: WritingRecommendation[] = useMemo(() => {
    return recommendationData?.recommendations || []
  }, [recommendationData])

  // Determine weakest skill from stats
  const weakestSkill: WritingSkillType = useMemo(() => {
    const skills: { skill: WritingSkillType; score: number | null }[] = [
      { skill: 'grammatical_accuracy', score: stats.score_breakdown.grammar },
      { skill: 'lexical_resource', score: stats.score_breakdown.vocabulary },
      { skill: 'coherence', score: stats.score_breakdown.coherence },
      { skill: 'task_achievement', score: stats.score_breakdown.task_achievement },
      { skill: 'naturalness', score: stats.score_breakdown.naturalness },
      { skill: 'register', score: stats.score_breakdown.register },
    ]
    // Sort by score ascending (lowest = weakest)
    const known = skills.filter((item): item is { skill: WritingSkillType; score: number } => typeof item.score === 'number')
    known.sort((a, b) => a.score - b.score)
    return known[0]?.skill || 'grammatical_accuracy'
  }, [stats])

  // Map skill type to display name

  const progress: WritingProgress = useMemo(() => {
    // These values are displayed as CSS `width: N%` so they must be in [0, 100].
    // Backend already returns sub-scores on a 0-100 scale, so we only clamp.
    const clampPct = (n: number | null) => n === null ? 0 : Math.max(0, Math.min(100, n))
    return {
      grammar: clampPct(stats.score_breakdown.grammar),
      vocabulary: clampPct(stats.score_breakdown.vocabulary),
      coherence: clampPct(stats.score_breakdown.coherence),
      weakest_area: weakestSkill,
      weakest_context: recommendationData?.analysis?.context_performance?.[0]?.context_id,
      recommendations,
    }
  }, [stats, weakestSkill, recommendations, recommendationData])

  // Navigation handlers
  const handleGoHome = useCallback(() => {
    setInitError(null)
    setSelectedExercise(null)
    setCurrentSubmission(null)
    navigate('/writing')
  }, [navigate])

  const handleGoExercises = useCallback(() => {
    setInitError(null)
    setSelectedExercise(null)
    setCurrentSubmission(null)
    setDraftContent('')
    navigate('/writing')
  }, [navigate, setDraftContent])

  const handleGoHistory = useCallback(() => {
    setInitError(null)
    navigate('/writing/history')
  }, [navigate])

  const handleHistoryPage = useCallback((page: number) => {
    navigate(`/writing/history${page > 1 ? `?page=${page}` : ''}`)
  }, [navigate])

  const handleHistoryStandardChange = useCallback((standard: 'all' | 'TOEIC' | 'PRACTICAL') => {
    setHistoryStandard(standard)
    if (historyPage > 1) navigate('/writing/history')
  }, [historyPage, navigate])

  const handleHistoryLevelChange = useCallback((level: 'all' | WritingLevel) => {
    setHistoryLevel(level)
    if (historyPage > 1) navigate('/writing/history')
  }, [historyPage, navigate])

  const handleHistorySortChange = useCallback((sort: 'recent' | 'highest_score' | 'lowest_score') => {
    setHistorySort(sort)
    if (historyPage > 1) navigate('/writing/history')
  }, [historyPage, navigate])

  const handleBackFromResult = useCallback(() => {
    if (searchParams.get('from') === 'history') handleHistoryPage(historyPage)
    else handleGoExercises()
  }, [searchParams, historyPage, handleHistoryPage, handleGoExercises])

  const handleSelectExercise = useCallback(
    (exercise: WritingExercise) => {
      setSelectedExercise(exercise)
      setCurrentSubmission(null)
      navigate(`/writing/exercise/${exercise.id}`)
    },
    [navigate]
  )

  const handleStartWriting = useCallback(
    (exercise: WritingExercise, timeSecondsParam?: number) => {
      // Đảm bảo exercise được set
      if (!selectedExercise || selectedExercise.id !== exercise.id) {
        setSelectedExercise(exercise)
      }
      setDraftContent('')
      setDraftVersion(1)
      const savedPref = getSavedTimeModePreference(exercise.exercise_type)
      const seconds = timeSecondsParam || getTimeSeconds(exercise.exercise_type, savedPref?.mode || 'normal', exercise.estimated_minutes || 10)
      setTimeSeconds(seconds)
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(`writing_time_${exercise.id}`, String(seconds))
      }
      navigate(`/writing/workspace/${exercise.id}?time=${seconds}&attempt=${crypto.randomUUID()}`)
    },
    [navigate, selectedExercise, setDraftContent]
  )

  const handleSaveDraft = useCallback(
    (content: string, _wordCount: number) => {
      setDraftContent(content)
      showAction('Đã lưu bản nháp')
    },
    [showAction, setDraftContent]
  )

  const submissionRequest = useRef<{ exercise: string; content: string; id: string } | null>(null)
  const mountedRef = useRef(true)
  const submitCounterRef = useRef(0)
  const activeForegroundSubmitIdRef = useRef(0)
  const submittingWorkspaceKeyRef = useRef('')
  const foregroundAbortRef = useRef<AbortController | null>(null)
  const backgroundExitNotifiedSubmitIdRef = useRef(0)

  const activeWorkspaceKey =
    currentView === 'workspace'
      ? `${selectedExercise?.id || ''}:${attemptId || ''}:${reviewSessionId || ''}`
      : ''
  const activeWorkspaceKeyRef = useRef(activeWorkspaceKey)

  const detachForegroundGrading = useCallback(() => {
    activeForegroundSubmitIdRef.current = 0
    foregroundAbortRef.current?.abort()
    foregroundAbortRef.current = null
  }, [])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      detachForegroundGrading()
    }
  }, [detachForegroundGrading])

  useEffect(() => {
    activeWorkspaceKeyRef.current = activeWorkspaceKey
    if (
      activeForegroundSubmitIdRef.current !== 0 &&
      activeWorkspaceKey !== submittingWorkspaceKeyRef.current
    ) {
      detachForegroundGrading()
    }
  }, [activeWorkspaceKey, detachForegroundGrading])

  const handleBackgroundExit = useCallback(() => {
    const activeSubmitId = activeForegroundSubmitIdRef.current
    if (activeSubmitId !== 0) {
      backgroundExitNotifiedSubmitIdRef.current = activeSubmitId
    }
    detachForegroundGrading()
    void queryClient.invalidateQueries({ queryKey: ['ai', 'quota'] });
      void queryClient.invalidateQueries({ queryKey: ['practice-grading-jobs'] })
    toast.info(
      isVietnamese
        ? 'Bài viết đang được chấm nền. Bạn có thể tiếp tục luyện bài khác và xem kết quả trong Lịch sử.'
        : 'Your writing is being graded in the background. You can continue practicing and check results in History.'
    )
    handleGoExercises()
  }, [detachForegroundGrading, queryClient, isVietnamese, handleGoExercises])

  const handleSubmitWriting = useCallback(
    async (content: string, _wordCount: number, writingTimeSeconds: number) => {
      if (!selectedExercise) return false
      const authUser = useAuthStore.getState().user
      if (!authUser) {
        toast.error(tUi('Vui lòng đăng nhập để nộp bài và nhận đánh giá AI!'))
        return false
      }

      const exerciseId = selectedExercise.id
      const submitId = ++submitCounterRef.current
      const controller = new AbortController()
      activeForegroundSubmitIdRef.current = submitId
      submittingWorkspaceKeyRef.current = activeWorkspaceKeyRef.current
      foregroundAbortRef.current = controller

      const isForeground = () =>
        mountedRef.current &&
        activeForegroundSubmitIdRef.current === submitId &&
        activeWorkspaceKeyRef.current === submittingWorkspaceKeyRef.current &&
        !controller.signal.aborted

      try {
        const draftKey = `practice-writing-request:${authUser.user_id}:${reviewSessionId || parentSubmissionId || 'practice'}:${exerciseId}`
        const saved = await readSkillDraft<{ exercise: string; content: string; id: string }>(draftKey).catch(() => undefined)
        if (saved?.content === content && saved.exercise === exerciseId) submissionRequest.current = saved
        if (submissionRequest.current?.exercise !== exerciseId || submissionRequest.current.content !== content) submissionRequest.current = { exercise: exerciseId, content, id: crypto.randomUUID() }
        const currentRequestId = submissionRequest.current.id
        await writeSkillDraft(draftKey, submissionRequest.current).catch(() => {})
        const payload = {
          request_id: currentRequestId,
          review_session_id: reviewSessionId,
          parent_submission_id: parentSubmissionId,
          exercise_id: exerciseId,
          user_content: content,
          time_spent_seconds: writingTimeSeconds,
        }

        const backendRes: any = await practiceService.submitWritingSubmission(payload, { signal: controller.signal })
        const subData = backendRes?.data || backendRes

        if (['PENDING', 'PROCESSING', 'FAILED'].includes(subData?.status) && subData?.request_id) {
          await writeSkillDraft(draftKey, undefined).catch(() => {});
          if (submissionRequest.current?.id === currentRequestId) {
            submissionRequest.current = null;
          }
          void queryClient.invalidateQueries({ queryKey: ['ai', 'quota'] });
          void queryClient.invalidateQueries({ queryKey: ['practice-grading-jobs'] });
          if (subData?.status === 'FAILED') {
            const quotaDenied = isFreeAiQuotaError(subData?.error_code, subData?.error)
            toast.warning(
              quotaDenied
                ? buildFreeAiQuotaToastMessage(subData?.quota_resets_at, 'Bài viết', 'Your writing')
                : subData?.error || tUi('Bài viết đã lưu nhưng chưa chấm được. Xem lịch sử để thử lại hoặc nhờ giáo viên hỗ trợ.')
            )
          } else if (isForeground() || backgroundExitNotifiedSubmitIdRef.current !== submitId) {
            toast.info(
              isVietnamese
                ? 'Đã lưu bài viết. Bạn có thể học tiếp; hệ thống sẽ thông báo khi có kết quả.'
                : 'Your writing has been saved. You can keep practicing and view results in History.'
            );
          }
          if (isForeground()) {
            navigate('/writing/history', { bypassGuard: true });
          }
          return true;
        }
        const newSubmission: WritingSubmission = mapBackendToSubmission(subData)

        await writeSkillDraft(draftKey, undefined).catch(() => {})
        if (submissionRequest.current?.id === currentRequestId) {
          submissionRequest.current = null
        }
        void queryClient.invalidateQueries({ queryKey: ['writing', 'history'] })
        void queryClient.invalidateQueries({ queryKey: ['ai', 'quota'] })
        void queryClient.invalidateQueries({ queryKey: ['practice-grading-jobs'] })
        queryClient.invalidateQueries({ queryKey: practiceKeys.writing() })
        queryClient.invalidateQueries({ queryKey: ['writing-srs'] })
        refreshGamificationAfterActivity(queryClient)
        if (isForeground()) {
          setCurrentSubmission(newSubmission)
          navigate(`/writing/result/${newSubmission.id}`, { bypassGuard: true })
        } else {
          toast.info(
            isVietnamese
              ? 'Bài viết đã có kết quả. Bạn có thể xem trong Lịch sử làm bài.'
              : 'Your writing has been graded. You can view it in History.'
          )
        }
        return true
      } catch (submitErr: any) {
        void queryClient.invalidateQueries({ queryKey: ['ai', 'quota'] })
        console.error('[useWritingWorkspace] Submit error:', submitErr)
        if (isForeground()) {
          setDraftContent(content)
        }
        const errCode = submitErr?.error_code || submitErr?.response?.data?.error_code
        const errMsg = submitErr instanceof Error ? submitErr.message : tUi('Chưa chấm được bài. Nội dung được giữ lại; vui lòng thử lại.')
        const displayMsg = isFreeAiQuotaError(errCode, errMsg)
          ? buildFreeAiQuotaToastMessage(submitErr?.quota_resets_at, 'Bài viết', 'Your writing')
          : errMsg
        if (isForeground()) {
          showAction(displayMsg)
        } else {
          toast.error(displayMsg)
        }
        return false
      } finally {
        if (activeForegroundSubmitIdRef.current === submitId) {
          activeForegroundSubmitIdRef.current = 0
          foregroundAbortRef.current = null
        }
      }
    },
    [selectedExercise, reviewSessionId, parentSubmissionId, navigate, queryClient, showAction, setDraftContent, isVietnamese]
  )

  const handleViewSubmission = useCallback(
    (submission: WritingSubmission) => {
      setSelectedExercise(null)
      setCurrentSubmission(null)
      setInitError(null)
      navigate(`/writing/result/${submission.id}?from=history&page=${historyPage}`)
    },
    [historyPage, navigate]
  )

  const handlePracticeAgain = useCallback(() => {
    if (!selectedExercise) return
    setDraftContent('')
    setDraftVersion((currentSubmission?.version_number || 1) + 1)
    const savedPref = getSavedTimeModePreference(selectedExercise.exercise_type)
    const seconds = getTimeSeconds(selectedExercise.exercise_type, savedPref?.mode || 'normal', selectedExercise.estimated_minutes || 10)
    setTimeSeconds(seconds)
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(`writing_time_${selectedExercise.id}`, String(seconds))
    }
    navigate(`/writing/workspace/${selectedExercise.id}?time=${seconds}&attempt=${crypto.randomUUID()}${currentSubmission ? `&parent=${currentSubmission.id}` : ''}`)
  }, [selectedExercise, currentSubmission, navigate, setDraftContent])

  const handleNextExercise = useCallback(() => {
    if (!selectedExercise || exerciseList.length === 0) return
    const currentIndex = exerciseList.findIndex((ex) => ex.id === selectedExercise.id)
    const nextExercise = exerciseList[(currentIndex + 1) % exerciseList.length]
    setSelectedExercise(nextExercise)
    setDraftContent('')
    setDraftVersion(1)
    const savedPref = getSavedTimeModePreference(nextExercise.exercise_type)
    const seconds = getTimeSeconds(nextExercise.exercise_type, savedPref?.mode || 'normal', nextExercise.estimated_minutes || 10)
    setTimeSeconds(seconds)
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(`writing_time_${nextExercise.id}`, String(seconds))
    }
    navigate(`/writing/workspace/${nextExercise.id}?time=${seconds}&attempt=${crypto.randomUUID()}`)
  }, [selectedExercise, exerciseList, navigate, setDraftContent])

  return {
    // State
    reviewSessionId,
    attemptId,
    currentView,
    exerciseList,
    selectedExercise,
    currentSubmission,
    historySubmissions,
    historyPage,
    historyTotal: Number(historyQuery.data?.total || 0),
    historyTotalPages: Number(historyQuery.data?.total_pages || 0),
    historyStandard,
    historyLevel,
    historySort,
    handleHistoryStandardChange,
    handleHistoryLevelChange,
    handleHistorySortChange,
    isLoadingHistory: historyQuery.isPending,
    historyError: historyQuery.error?.message || null,
    refetchHistory: historyQuery.refetch,
    draftContent,
    draftVersion,
    timeSeconds,
    stats,
    progress,
    // Loading states
    isLoading: currentView !== 'history' && (!isInitialized || isLoadingExercises || (!!exerciseIdFromUrl && (isLoadingExerciseById || selectedExercise?.id !== exerciseIdFromUrl)) ||
      (currentView === 'result' && (!currentSubmission || currentSubmission.id !== submissionIdFromUrl || !selectedExercise))),
    isLoadingExercise: isLoadingExerciseById,
    error: initError || (exerciseError ? tUi('Không thể tải bài tập') : null),
    // Handlers
    handleGoHome,
    handleGoExercises,
    handleGoHistory,
    handleHistoryPage,
    handleBackFromResult,
    handleSelectExercise,
    handleStartWriting,
    handleSaveDraft,
    handleSubmitWriting,
    handleBackgroundExit,
    handleViewSubmission,
    handlePracticeAgain,
    handleNextExercise,
  }
}
