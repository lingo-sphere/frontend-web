import { resolvePracticeDifficulty } from '@/features/practice/lib/practice-difficulty'
import type { RecordingSubmission } from '@/features/practice/hooks/use.speaking.session'
import { longestSpeakingStreak, resolveSpeakingPolicy, getSavedSpeakingTimeModePreference } from '@/features/practice/lib/speaking-policy'
import { api } from '@/services/api.client'
import { readSkillDraft, writeSkillDraft } from '@/features/practice/lib/skill-draft';
// Hook quản lý trạng thái bài tập luyện nói, quy trình thu âm và chấm điểm phát âm AI.

import { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { practiceService, type BackendSpeakingExercise } from '@/features/practice/services/practice.service'
import {
  useSpeakingExercisesQuery,
  useSpeakingProfileQuery,
  useSpeakingAttemptsQuery,
} from '@/features/practice/hooks/use.practice.query'
import { practiceKeys } from '@/features/practice/keys/practice.keys'
import { refreshGamificationAfterActivity } from '@/features/progress/utils/gamification-refresh'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useNavigate, useParams, useSearchParams } from '@/lib/navigation'
import { useLanguage } from '@/hooks/use.language'
import { toast } from '@/store/toast.store'
import {
  buildFreeAiQuotaToastMessage,
  isFreeAiQuotaError,
} from '@/features/practice/lib/ai-quota-message'
import type {
  SpeakingExercise,
  SpeakingAttempt,
  RecordingState,
  SpeakingStats,
  SpeakingProgress,
  SpeakingExerciseType,
  DifficultyLevel,
  DialogueTurnAttemptResult,
} from '@/features/practice/types/speaking'
import { tUi } from '@/i18n/ui.text'

export type SpeakingView = 'home' | 'list' | 'workspace' | 'result' | 'history'

function toSpeakingExerciseType(val?: string): SpeakingExerciseType {
  const valid: SpeakingExerciseType[] = [
    'READ_ALOUD',
    'DESCRIBE_PICTURE',
    'SHORT_DIALOGUE',
    'ANSWER_QUESTION',
    'OPINION_RESPONSE',
    'TOPIC',
    'RESPOND_SITUATION',
    'PRONUNCIATION',
    'SHADOWING',
  ]
  if (val && (valid as string[]).includes(val)) {
    return val as SpeakingExerciseType
  }
  return 'READ_ALOUD'
}

const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      const result = reader.result as string
      const base64 = result
      resolve(base64)
    }
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

export function useSpeakingWorkspace() {
  const queryClient = useQueryClient()
  const { isVietnamese } = useLanguage()
  const navigate = useNavigate()
  const params = useParams<{ slug?: string[] }>()
  const searchParams = useSearchParams()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const requestedContextId = searchParams?.get('context_id') || ''
  const requestedGrammarId = searchParams?.get('grammar_knowledge_id') || ''
  const pageParam = Number(searchParams?.get('page') || 1)
  const historyPage = Number.isSafeInteger(pageParam) && pageParam > 0 ? pageParam : 1
  const [historySort, setHistorySort] = useState<'recent' | 'highest' | 'lowest'>('recent')
  const resultId = params.slug?.[0] === 'result' ? params.slug[1] : undefined
  const resultQuery = useQuery({
    queryKey: ['speaking-result', resultId], enabled: !!resultId && /^[a-f\d]{24}$/i.test(resultId),
    queryFn: () => api.get<Record<string, any>>(`/practice/review-results/SPEAKING/${resultId}/submission`),
  })
  const catalogRoute = params.slug?.[0]
  const [view, setView] = useState<SpeakingView>(catalogRoute === 'history' ? 'history' : 'list')
  const [previousRoute, setPreviousRoute] = useState(catalogRoute)
  if (previousRoute !== catalogRoute) {
    setPreviousRoute(catalogRoute)
    if (!catalogRoute || catalogRoute === 'history') setView(catalogRoute === 'history' ? 'history' : 'list')
  }
  const [selectedExercise, setSelectedExercise] = useState<SpeakingExercise | null>(null)
  const [selectedTier, setSelectedTier] = useState<DifficultyLevel>('MEDIUM')


  const [pendingSpeaking, setPendingSpeaking] = useState<{ payload: Record<string, any> } | null>(null)
  const mountedRef = useRef(true)
  const submitCounterRef = useRef(0)
  const activeForegroundSubmitIdRef = useRef(0)
  const submittingWorkspaceKeyRef = useRef('')
  const foregroundAbortRef = useRef<AbortController | null>(null)
  const backgroundExitNotifiedSubmitIdRef = useRef(0)
  const speakingRequestRef = useRef<{ hash: string; id: string } | null>(null)
  const [currentSubmission, setCurrentSubmission] = useState<SpeakingAttempt | null>(null)
  const [historyAttempts, setHistoryAttempts] = useState<SpeakingAttempt[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [gradingProgress, setGradingProgress] = useState<{ completed: number; pending: number } | undefined>(undefined)
  const [recordingState, setRecordingState] = useState<RecordingState>({
    phase: 'idle',
    preparationTimeLeft: 0,
    speakingTimeLeft: 0,
    duration: 0,
    audioUrl: null,
    isPlaying: false,
    playbackPosition: 0,
  })

  const speakingExerciseQueryParams =
    requestedContextId || requestedGrammarId
      ? {
          ...(requestedContextId ? { context_id: requestedContextId } : {}),
          ...(requestedGrammarId ? { grammar_knowledge_id: requestedGrammarId } : {}),
        }
      : undefined
  const { data: rawSpeakingExercises = [], isLoading: isLoadingExercises, error: exercisesError, refetch: refetchExercises } = useSpeakingExercisesQuery(
    speakingExerciseQueryParams
  )
  const { data: userSpeakingProfile } = useSpeakingProfileQuery()
  const { data: remoteAttempts = [], isLoading: isLoadingStatsAttempts, error: statsAttemptsError, refetch: refetchStatsAttempts } = useSpeakingAttemptsQuery(50)
  const paginatedHistoryQuery = useQuery({
    queryKey: ['speaking', 'history', historyPage, historySort],
    queryFn: () => practiceService.getMySpeakingAttemptsPaginated({ page: historyPage, limit: 10, sort_by: historySort }),
    enabled: isAuthenticated && view === 'history',
  })

  useEffect(() => {
    if (!isLoadingStatsAttempts && !statsAttemptsError) {
      setHistoryAttempts(remoteAttempts)
    }
  }, [remoteAttempts, isLoadingStatsAttempts, statsAttemptsError])

  useEffect(() => {
    if (view !== 'history' || !paginatedHistoryQuery.data || paginatedHistoryQuery.isFetching) return
    const lastPage = Math.max(1, Number(paginatedHistoryQuery.data.total_pages || 1))
    if (historyPage > lastPage) {
      navigate(`/speaking/history${lastPage > 1 ? `?page=${lastPage}` : ''}`, { replace: true })
    }
  }, [view, paginatedHistoryQuery.data, paginatedHistoryQuery.isFetching, historyPage, navigate])

  const paginatedHistoryAttempts: SpeakingAttempt[] = useMemo(
    () => (paginatedHistoryQuery.data?.items || []) as SpeakingAttempt[],
    [paginatedHistoryQuery.data]
  )
  const historyTotal = Number(paginatedHistoryQuery.data?.total || 0)
  const historyTotalPages = Number(paginatedHistoryQuery.data?.total_pages || 1)
  const isLoadingHistory = view === 'history' ? paginatedHistoryQuery.isPending : isLoadingStatsAttempts
  const historyError = view === 'history' ? paginatedHistoryQuery.error : statsAttemptsError
  const refetchHistory = view === 'history' ? paginatedHistoryQuery.refetch : refetchStatsAttempts

  const exerciseList: SpeakingExercise[] = useMemo(() => {
    return rawSpeakingExercises.map((item: BackendSpeakingExercise) => ({
      id: item._id,
      title: item.title,
      title_vi: item.title_vi || item.title,
      description: item.description || '',
      description_vi: item.description_vi || item.description || '',
      domain: 'SPEAKING',
      exercise_type: toSpeakingExerciseType(item.exercise_type),
      toeic_part: item.toeic_part || 1,
      preparation_time_seconds: item.preparation_time_seconds ?? 30,
      response_time_seconds: item.response_time_seconds ?? 45,
      prompt_text_en: item.prompt_text_en || item.title,
      prompt_text_vi: (item.prompt_text_vi || item.title_vi) ?? undefined,
      context_id: (item as any).context_id,
      context_path: (item as any).context_path || [],
      prompt_media_id: (item as any).prompt_media_id,
      reference_media_id: (item as any).reference_media_id,
      source_text: (item as any).source_text,
      source_text_vi: (item as any).source_text_vi,
      dialogue_scenario: (item as any).dialogue_scenario || null,
      tiered_time_limits: (item as any).tiered_time_limits || null,
      expected_keywords: (item as any).expected_keywords || [],
      expected_structure: (item as any).expected_structure || [],
      target_lexical_item_ids: (item.target_lexical_item_ids as string[]) || [],
      grammar_knowledge_id: typeof (item as Record<string, unknown>).grammar_knowledge_id === 'string'
        ? String((item as Record<string, unknown>).grammar_knowledge_id)
        : undefined,
      target_grammar_knowledge_ids: (item.target_grammar_knowledge_ids as string[]) || [],
      target_phonetics_labels: (item.target_phonetics_labels as string[]) || [],
      target_phonetics_knowledge_ids: (item as any).target_phonetics_knowledge_ids || [],
      difficulty_level: resolvePracticeDifficulty(item.difficulty_level, undefined, item.cefr_level),
      cefr_level: item.cefr_level || 'B1',
      total_attempts: typeof item.total_attempts === 'number' ? item.total_attempts : 0,
      avg_score: typeof item.avg_score === 'number' ? item.avg_score : undefined,
      status: 'PUBLISHED',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }))
  }, [rawSpeakingExercises])

  useEffect(() => {
    if (!resultQuery.data) return
    const row = resultQuery.data
    setCurrentSubmission({ ...row, id: String(row._id || row.id) } as SpeakingAttempt)
    const original = row.exercise || exerciseList.find(item => item.id === String(row.exercise_id))
    if (original) setSelectedExercise({ ...original, id: String(row.exercise_id), title: original.title || 'Bài luyện nói', title_vi: original.title_vi || '', exercise_type: original.exercise_type || row.exercise_type } as SpeakingExercise)
    setView('result')
  }, [resultQuery.data, exerciseList])

  const stats: SpeakingStats = useMemo(() => {
    const currentVersion = historyAttempts.find(item => !item.grading_version?.startsWith('teacher:'))?.grading_version || 'speaking-v4'
    const comparableAttempts = historyAttempts.filter(item => item.grading_version === currentVersion)
    const total = Math.max(userSpeakingProfile?.total_attempts || 0, comparableAttempts.length)

    // Average score: fallback to userSpeakingProfile.overall_proficiency_score if comparableAttempts is empty
    const avgScore = total > 0
      ? (comparableAttempts.length > 0
        ? Math.round(
          (comparableAttempts.reduce((sum, a) => sum + (a.overall_score || 0), 0) / comparableAttempts.length) * 10
        ) / 10
        : (userSpeakingProfile?.overall_proficiency_score || 0))
      : 0

    // Practice minutes
    const totalDurationSeconds = Math.max(
      userSpeakingProfile?.total_speaking_duration_seconds || 0,
      comparableAttempts.reduce((sum, a) => sum + (a.recording_duration_seconds || (a as any).speaking_time_seconds || 0), 0)
    )
    const practiceMinutes = Math.max(
      Math.round(totalDurationSeconds / 60),
      totalDurationSeconds > 0 ? 1 : 0
    )

    // Rubric scores
    const radar = userSpeakingProfile?.radar_scores
    const avgPron = radar?.pronunciation !== undefined
      ? radar.pronunciation
      : (comparableAttempts.length > 0
        ? Math.round((comparableAttempts.reduce((sum, a) => sum + (a.pronunciation_score || 0), 0) / comparableAttempts.length) * 10) / 10
        : 0)

    const avgFluency = radar?.fluency !== undefined
      ? radar.fluency
      : (comparableAttempts.length > 0
        ? Math.round((comparableAttempts.reduce((sum, a) => sum + (a.fluency_score || 0), 0) / comparableAttempts.length) * 10) / 10
        : 0)

    const avgGrammar = radar?.grammar !== undefined
      ? radar.grammar
      : (comparableAttempts.length > 0
        ? Math.round((comparableAttempts.reduce((sum, a) => sum + (a.grammar_score || 0), 0) / comparableAttempts.length) * 10) / 10
        : avgScore)

    const avgVocab = radar?.vocabulary !== undefined
      ? radar.vocabulary
      : (comparableAttempts.length > 0
        ? Math.round((comparableAttempts.reduce((sum, a) => sum + (a.vocabulary_score || 0), 0) / comparableAttempts.length) * 10) / 10
        : avgScore)

    const avgCoherence = radar?.naturalness !== undefined
      ? radar.naturalness
      : (comparableAttempts.length > 0
        ? Math.round((comparableAttempts.reduce((sum, a) => sum + (a.coherence_score || 0), 0) / comparableAttempts.length) * 10) / 10
        : avgScore)

    const avgContent = radar?.task_achievement !== undefined
      ? radar.task_achievement
      : (comparableAttempts.length > 0
        ? Math.round((comparableAttempts.reduce((sum, a) => sum + (a.content_score || 0), 0) / comparableAttempts.length) * 10) / 10
        : avgScore)

    return {
      total_attempts: total,
      average_score: avgScore,
      average_pronunciation: avgPron,
      average_fluency: avgFluency,
      average_grammar: avgGrammar,
      average_vocabulary: avgVocab,
      average_coherence: avgCoherence,
      average_content: avgContent,
      total_practice_minutes: practiceMinutes,
      best_streak: longestSpeakingStreak(comparableAttempts),
    }
  }, [userSpeakingProfile, historyAttempts])

  const progress: SpeakingProgress = useMemo(() => {
    const scores = [
      { name: 'Pronunciation', val: stats.average_pronunciation },
      { name: 'Fluency', val: stats.average_fluency },
      { name: 'Grammar', val: stats.average_grammar },
      { name: 'Vocabulary', val: stats.average_vocabulary },
    ].filter((s) => s.val > 0)

    let weakestArea = 'Pronunciation'
    if (scores.length > 0) {
      scores.sort((a, b) => a.val - b.val)
      weakestArea = scores[0].name
    }

    return {
      pronunciation: Math.round(Math.min(100, Math.max(0, stats.average_pronunciation))),
      fluency: Math.round(Math.min(100, Math.max(0, stats.average_fluency))),
      grammar: Math.round(Math.min(100, Math.max(0, stats.average_grammar))),
      vocabulary: Math.round(Math.min(100, Math.max(0, stats.average_vocabulary))),
      weakest_area: stats.total_attempts > 0 ? weakestArea : 'None',
      recommended_exercises: exerciseList.slice(0, 3).map((e) => e.id),
    }
  }, [stats, exerciseList])

  useEffect(() => {
    const user = useAuthStore.getState().user
    if (!selectedExercise || !user) { setPendingSpeaking(null); return }
    let active = true
    readSkillDraft<{ payload: Record<string, any> }>(`practice-speaking:${user.user_id}:${selectedExercise.id}`).then(draft => {
      if (active) setPendingSpeaking(draft || null)
    }).catch(() => { })
    return () => { active = false }
  }, [selectedExercise])

  const handleGoHome = useCallback(() => {
    setView('home')
    setSelectedExercise(null)
    setCurrentSubmission(null)
    setRecordingState({
      phase: 'idle',
      preparationTimeLeft: 0,
      speakingTimeLeft: 0,
      duration: 0,
      audioUrl: null,
      isPlaying: false,
      playbackPosition: 0,
    })
  }, [])

  const handleGoList = useCallback(() => {
    if (catalogRoute || requestedContextId) navigate('/speaking')
    else setView('list')
  }, [catalogRoute, requestedContextId, navigate])
  const handleGoHistory = useCallback(() => {
    if (catalogRoute === 'history') setView('history')
    else navigate('/speaking/history')
  }, [catalogRoute, navigate])
  const handleHistoryPage = useCallback((page: number) => {
    navigate(`/speaking/history${page > 1 ? `?page=${page}` : ''}`)
  }, [navigate])
  const handleHistorySort = useCallback((sort: 'recent' | 'highest' | 'lowest') => {
    setHistorySort(sort)
    if (historyPage > 1) navigate('/speaking/history')
  }, [historyPage, navigate])

  const handleSelectExercise = useCallback((exercise: SpeakingExercise, chosenTier?: DifficultyLevel) => {
    const { isAuthenticated } = useAuthStore.getState()
    if (!isAuthenticated) {
      toast.warning(tUi('Vui lòng đăng nhập để bắt đầu bài luyện nói!'))
      window.dispatchEvent(new CustomEvent('lingosphere:open-auth-modal'))
      return
    }
    const tier = chosenTier || getSavedSpeakingTimeModePreference() || exercise.difficulty_level || 'MEDIUM'
    setSelectedTier(tier)
    setSelectedExercise(exercise)
    setView('workspace')
    const policy = resolveSpeakingPolicy(exercise, tier)
    setRecordingState({
      phase: 'idle',
      preparationTimeLeft: policy.preparation_time_seconds,
      speakingTimeLeft: policy.response_time_seconds,
      duration: 0,
      audioUrl: null,
      isPlaying: false,
      playbackPosition: 0,
    })
  }, [])

  const handleViewSubmission = useCallback((submission: SpeakingAttempt) => {
    setCurrentSubmission(submission)
    const original = exerciseList.find(item => item.id === String(submission.exercise_id))
    if (original) setSelectedExercise(original)
    setView('result')
    navigate(`/speaking/result/${submission.id}`)
  }, [exerciseList, navigate])

  const handleStartPractice = useCallback(
    (exercise: SpeakingExercise, tier?: DifficultyLevel) => {
      handleSelectExercise(exercise, tier)
    },
    [handleSelectExercise]
  )

  const activeWorkspaceKey = view === 'workspace' ? (selectedExercise?.id || '') : ''
  const activeWorkspaceKeyRef = useRef(activeWorkspaceKey)

  const detachForegroundGrading = useCallback(() => {
    activeForegroundSubmitIdRef.current = 0
    foregroundAbortRef.current?.abort()
    foregroundAbortRef.current = null
    if (mountedRef.current) {
      setIsSubmitting(false)
      setGradingProgress(undefined)
    }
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
        ? 'Bài nói đang được chấm nền. Bạn có thể tiếp tục luyện bài khác và xem kết quả trong Lịch sử.'
        : 'Your speaking is being graded in the background. You can continue practicing and check results in History.'
    )
    handleGoList()
  }, [detachForegroundGrading, queryClient, isVietnamese, handleGoList])

  const handleSubmitRecording = useCallback(
    async (
      transcription: string,
      duration: number,
      audioBlob?: Blob,
      difficultyChosen?: DifficultyLevel,
      dialogueTurnsResults?: DialogueTurnAttemptResult[],
      recordingSubmission?: RecordingSubmission,
      frozenRequest?: { hash: string; id: string; payload: Record<string, any> }
    ) => {
      if (!selectedExercise) return
      const authUser = useAuthStore.getState().user
      if (!authUser) {
        toast.error(tUi('Vui lòng đăng nhập để gửi bài thu âm và nhận đánh giá AI!'))
        return
      }
      if (activeForegroundSubmitIdRef.current !== 0) return
      const exerciseSnapshot = selectedExercise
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

      setIsSubmitting(true)
      setGradingProgress(undefined)
      try {
      let audioBase64: string | undefined = undefined
      if (audioBlob) {
        try {
          audioBase64 = await blobToBase64(audioBlob)
        } catch (e) {
          throw new Error(tUi('Không đọc được bản ghi âm. Bản thu chưa được gửi.'))
        }
      }

      let backendResponse: any = null
      try {
        const payload = frozenRequest?.payload ?? {
          ...recordingSubmission,
          exercise_id: exerciseSnapshot.id, audio_data: audioBase64, mime_type: audioBlob?.type,
          transcription, recording_duration_seconds: duration,
          preparation_time_seconds: exerciseSnapshot.preparation_time_seconds,
          difficulty_chosen: difficultyChosen || exerciseSnapshot.difficulty_level || 'MEDIUM',
          dialogue_turns_results: dialogueTurnsResults || [],
        }
        if (payload.exercise_id !== exerciseSnapshot.id) throw new Error(tUi('Bài chờ chấm không khớp bài đang mở'))
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(payload)))
        const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
        const draftKey = `practice-speaking:${authUser.user_id}:${exerciseSnapshot.id}`
        const draft = await readSkillDraft<{ hash: string; id: string; payload: Record<string, unknown> }>(draftKey).catch(() => undefined)
        const request = frozenRequest ?? (draft?.hash === hash ? draft : speakingRequestRef.current?.hash === hash ? speakingRequestRef.current : { hash, id: crypto.randomUUID() })
        speakingRequestRef.current = request
        await writeSkillDraft(draftKey, { ...request, payload }).catch(() => { })
        if (isForeground()) setPendingSpeaking({ payload })
        backendResponse = await practiceService.submitSpeakingAttempt(
          { ...payload, request_id: request.id },
          value => {
            if (!isForeground()) return
            const completed = Array.isArray(value.completed_turns) ? value.completed_turns.length : 0
            const pending = Array.isArray(value.pending_turns) ? value.pending_turns.length : 0
            setGradingProgress(completed || pending ? { completed, pending } : undefined)
          },
          { signal: controller.signal }
        )
        if (['PENDING', 'PROCESSING', 'FAILED'].includes(backendResponse?.status) && backendResponse?.request_id) {
          await writeSkillDraft(draftKey, undefined).catch(() => {});
          if (isForeground()) setPendingSpeaking(null);
          if (speakingRequestRef.current?.id === request.id) {
            speakingRequestRef.current = null;
          }
          void queryClient.invalidateQueries({ queryKey: ['ai', 'quota'] });
          void queryClient.invalidateQueries({ queryKey: ['practice-grading-jobs'] });
          if (backendResponse.status === 'FAILED') {
            const quotaDenied = isFreeAiQuotaError(backendResponse?.error_code, backendResponse?.error)
            toast.warning(
              quotaDenied
                ? buildFreeAiQuotaToastMessage(backendResponse?.quota_resets_at, 'Bản ghi âm', 'Your recording')
                : backendResponse.error || tUi('Bản thu đã lưu nhưng chưa chấm được. Xem lịch sử để thử lại hoặc nhờ giáo viên kiểm tra.')
            )
          } else if (isForeground() || backgroundExitNotifiedSubmitIdRef.current !== submitId) {
            toast.info(
              isVietnamese
                ? 'Đã lưu bài nói. Bạn có thể học tiếp; hệ thống sẽ thông báo khi có kết quả.'
                : 'Your speaking has been saved. You can keep practicing and view results in History.'
            );
          }
          if (isForeground()) {
            setView('history');
            navigate('/speaking/history', { bypassGuard: true });
          }
          return;
        }
        const saved = backendResponse?.attempt || backendResponse
        if (!saved?._id || !Number.isFinite(saved.overall_score)) throw new Error(tUi('Chưa nhận được kết quả hợp lệ; bài đã lưu để thử lại.'))
        await writeSkillDraft(draftKey, undefined).catch(() => { })
        if (isForeground()) setPendingSpeaking(null)
        if (speakingRequestRef.current?.id === request.id) {
          speakingRequestRef.current = null
        }

        queryClient.invalidateQueries({ queryKey: practiceKeys.speaking() })
        queryClient.invalidateQueries({ queryKey: ['speaking', 'profile', 'my'] })
        queryClient.invalidateQueries({ queryKey: ['speaking', 'attempts', 'my'] })
        queryClient.invalidateQueries({ queryKey: ['speaking', 'history'] })
        queryClient.invalidateQueries({ queryKey: ['ai', 'quota'] })
        queryClient.invalidateQueries({ queryKey: ['practice-grading-jobs'] })
        queryClient.invalidateQueries({ queryKey: ['practice-dashboard'] })
        queryClient.invalidateQueries({ queryKey: ['practice-calendar'] })
        queryClient.invalidateQueries({ queryKey: ['practice-analytics'] })
        refreshGamificationAfterActivity(queryClient)
      } catch (submitErr: any) {
        void queryClient.invalidateQueries({ queryKey: ['ai', 'quota'] })
        console.error('Submit speaking attempt error:', submitErr)
        const errCode = submitErr?.error_code || submitErr?.response?.data?.error_code
        const errMsg = submitErr?.message || tUi('Nộp bài luyện nói thất bại, vui lòng thử lại!')
        toast.error(
          isFreeAiQuotaError(errCode, errMsg)
            ? buildFreeAiQuotaToastMessage(submitErr?.quota_resets_at, 'Bản ghi âm', 'Your recording')
            : errMsg
        )
        return
      }

      if (!backendResponse || (!backendResponse.attempt && !backendResponse._id)) {
        toast.error(tUi('Không nhận được kết quả chấm điểm từ AI, vui lòng thử lại!'))
        return
      }

      if (!isForeground()) {
        toast.info(
          isVietnamese
            ? 'Bài nói đã có kết quả. Bạn có thể xem trong Lịch sử làm bài.'
            : 'Your speaking has been graded. You can view it in History.'
        )
        return
      }

      const attempt = backendResponse?.attempt || backendResponse || {}
      const analysis = backendResponse?.analysis || {}
      const attemptId = String(attempt._id || '')

      const pronunciationScore = attempt.pronunciation_score ?? 0
      const fluencyScore = attempt.fluency_score ?? 0
      const grammarScore = attempt.grammar_score ?? 0
      const vocabularyScore = attempt.vocabulary_score ?? 0
      const coherenceScore = attempt.coherence_score ?? 0
      const contentScore = attempt.content_score ?? 0
      const overallScore = attempt.overall_score ?? 0
      const finalTranscript = attempt.transcription || transcription

      const phonemeIssues = (analysis.pronunciation_analysis?.phoneme_errors || []).map(
        (p: any) => tUi('Âm /{{v0}}/ bị phát âm thành /{{v1}}/ trong từ "{{v2}}"', { v0: p.phoneme_expected, v1: p.phoneme_actual, v2: p.word })
      )
      const mispronouncedSuggestions = (analysis.pronunciation_analysis?.mispronounced_words || []).map(
        (w: any) => tUi('Luyện tập từ: "{{v0}}" (/ {{v1}} /)', { v0: w.word, v1: w.phoneme_expected || '' })
      )

      const fluencyIssues = [
        analysis.fluency_analysis?.words_per_minute ? tUi('Tốc độ nói: {{v0}} WPM', { v0: analysis.fluency_analysis.words_per_minute }) : '',
        analysis.fluency_analysis?.total_pauses_count ? tUi('Số lần ngắt nghỉ: {{v0}}', { v0: analysis.fluency_analysis.total_pauses_count }) : '',
      ].filter(Boolean)

      const grammarIssues = (analysis.grammar_analysis?.error_breakdown || []).map(
        (g: any) => `[${g.error_category}] "${g.original_phrase}" ➔ "${g.corrected_phrase}" (${g.rule_violated_vi})`
      )

      const vocabIssues = analysis.vocabulary_analysis?.cefr_distribution
        ? [tUi('Phân bổ từ vựng: {{v0}}% A1-A2, {{v1}}% B1-B2', { v0: analysis.vocabulary_analysis.cefr_distribution.A1_A2_percent || 0, v1: analysis.vocabulary_analysis.cefr_distribution.B1_B2_percent || 0 })]
        : []
      const vocabSuggestions = (analysis.vocabulary_analysis?.target_keywords_used || []).map(
        (k: string) => tUi('Từ khóa đã vận dụng: "{{v0}}"', { v0: k })
      )

      const coherenceIssues = (analysis.naturalness_analysis?.awkward_expressions || []).map(
        (a: any) => tUi('Cụm diễn đạt: "{{v0}}" ➔ Nên dùng: "{{v1}}"', { v0: a.awkward_phrase, v1: a.natural_alternative })
      )
      const coherenceSuggestions = analysis.naturalness_analysis?.vietnamese_transfer_tendencies || []

      const contentIssues = (analysis.task_achievement_analysis?.missing_ideas || []).map((m: string) => tUi('Ý còn thiếu: {{v0}}', { v0: m }))
      const contentSuggestions = (analysis.task_achievement_analysis?.covered_ideas || []).map((c: string) => tUi('Ý đã đạt: {{v0}}', { v0: c }))

      const feedback = analysis.pedagogical_feedback?.summary_vi || attempt.ai_evaluation?.detailed_feedback || tUi('Đã hoàn thành bài nói và phân tích AI')
      const improvementTips = analysis.pedagogical_feedback?.next_actionable_drills || []

      const newSubmission: SpeakingAttempt = {
        id: attemptId,
        user_id: String(attempt.user_id || ''),
        exercise_id: exerciseSnapshot.id,
        attempt_number: attempt.attempt_number || 1,
        is_best_attempt: typeof attempt.is_best_attempt === 'boolean' ? attempt.is_best_attempt : true,
        recording_duration_seconds: attempt.recording_duration_seconds ?? duration,
        speaking_time_seconds: attempt.recording_duration_seconds ?? duration,
        audio_url: attempt.audio_url || (audioBlob ? URL.createObjectURL(audioBlob) : undefined),
        transcription: finalTranscript,
        difficulty_chosen: difficultyChosen || exerciseSnapshot.difficulty_level || 'MEDIUM',
        dialogue_turns_results: Array.isArray(attempt.dialogue_turns_results) ? attempt.dialogue_turns_results : [],
        grading_version: attempt.grading_version,
        overall_score: overallScore,
        pronunciation_score: pronunciationScore,
        fluency_score: fluencyScore,
        grammar_score: grammarScore,
        vocabulary_score: vocabularyScore,
        coherence_score: coherenceScore,
        content_score: contentScore,
        ai_evaluation: attempt.grading_origin === 'TEACHER' ? undefined : {
          ...attempt.ai_evaluation,
          overall_feedback: feedback,
          pronunciation_analysis: {
            score: pronunciationScore,
            issues: phonemeIssues,
            suggestions: mispronouncedSuggestions,
          },
          fluency_analysis: {
            score: fluencyScore,
            issues: fluencyIssues,
            suggestions: analysis.pedagogical_feedback?.priority_improvements_vi || [],
          },
          grammar_analysis: {
            score: grammarScore,
            issues: grammarIssues,
            suggestions: [],
          },
          vocabulary_analysis: {
            score: vocabularyScore,
            issues: vocabIssues,
            suggestions: vocabSuggestions,
          },
          coherence_analysis: {
            score: coherenceScore,
            issues: coherenceIssues,
            suggestions: coherenceSuggestions,
          },
          content_analysis: {
            score: contentScore,
            issues: contentIssues,
            suggestions: contentSuggestions,
          },
          improvement_tips: improvementTips,
        },
        domain: 'SPEAKING',
        status: 'COMPLETED',
        completed_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      }

      if (!isForeground()) return
      setIsSubmitting(false)
      setCurrentSubmission(newSubmission)
      setHistoryAttempts((prev) => [newSubmission, ...prev])
      setRecordingState((prev) => ({ ...prev, phase: 'reviewing' }))
      setView('result')
      navigate(`/speaking/result/${attemptId}`, { bypassGuard: true })
      } catch (error) {
        toast.error(error instanceof Error ? error.message : tUi('Không thể gửi bản thu'))
      } finally {
        if (activeForegroundSubmitIdRef.current === submitId) {
          activeForegroundSubmitIdRef.current = 0
          foregroundAbortRef.current = null
          if (mountedRef.current) {
            setIsSubmitting(false)
            setGradingProgress(undefined)
          }
        }
      }
    },
    [selectedExercise, queryClient, navigate, isVietnamese]
  )

  const retryPendingSpeaking = useCallback(async () => {
    if (!pendingSpeaking || isSubmitting) return
    const user = useAuthStore.getState().user
    if (!user || !selectedExercise) return
    const draft = await readSkillDraft<{ hash: string; id: string; payload: Record<string, any> }>(`practice-speaking:${user.user_id}:${selectedExercise.id}`).catch(() => undefined)
    if (!draft?.id || !draft.payload) { toast.error(tUi('Chưa tải được bản nộp đã lưu. Vui lòng thử lại.')); return }
    const p = draft.payload
    await handleSubmitRecording(p.transcription || '', p.recording_duration_seconds ?? 0, undefined, p.difficulty_chosen, p.dialogue_turns_results, { recording_session_id: p.recording_session_id, recording_take_id: p.recording_take_id }, draft)
  }, [pendingSpeaking, isSubmitting, selectedExercise, handleSubmitRecording])

  const discardPendingSpeaking = useCallback(async () => {
    const user = useAuthStore.getState().user
    if (user && selectedExercise) {
      const draftKey = `practice-speaking:${user.user_id}:${selectedExercise.id}`
      await writeSkillDraft(draftKey, undefined).catch(() => {})
    }
    speakingRequestRef.current = null
    setPendingSpeaking(null)
  }, [selectedExercise])

  const handlePracticeAgain = useCallback(() => {
    if (!selectedExercise) return
    const policy = resolveSpeakingPolicy(selectedExercise, selectedTier)
    setRecordingState({
      phase: 'idle',
      preparationTimeLeft: policy.preparation_time_seconds,
      speakingTimeLeft: policy.response_time_seconds,
      duration: 0,
      audioUrl: null,
      isPlaying: false,
      playbackPosition: 0,
    })
    setView('workspace')
  }, [selectedExercise, selectedTier])

  const handleNextExercise = useCallback(() => {
    if (!selectedExercise || exerciseList.length === 0) return

    const currentIndex = exerciseList.findIndex((e) => e.id === selectedExercise.id)
    const nextExercise = exerciseList[(currentIndex + 1) % exerciseList.length]
    handleSelectExercise(nextExercise)
  }, [selectedExercise, exerciseList, handleSelectExercise])

  return {
    pendingSpeaking, retryPendingSpeaking,
    view,
    setView,
    exerciseList,
    selectedExercise,
    selectedTier,
    setSelectedTier,
    currentSubmission,
    historyAttempts,
    paginatedHistoryAttempts,
    historyPage,
    historyTotal,
    historyTotalPages,
    historySort,
    handleHistoryPage,
    handleHistorySort,
    recordingState,
    setRecordingState,
    stats,
    progress,
    userSpeakingProfile,
    handleGoHome,
    handleGoList,
    handleGoHistory,
    handleSelectExercise,
    handleViewSubmission,
    handleStartPractice,
    handleSubmitRecording,
    handleBackgroundExit,
    handlePracticeAgain,
    handleNextExercise,
    isSubmitting, gradingProgress,
    isLoadingExercises, exercisesError, refetchExercises,
    isLoadingHistory, historyError, refetchHistory,
    discardPendingSpeaking,
  }
}
