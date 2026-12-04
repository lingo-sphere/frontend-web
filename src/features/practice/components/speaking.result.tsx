'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  Volume2,
  Target,
  Activity,
  FileText,
  BookOpen,
  Users,
  Copy,
  Check,
  X,
  Layers,
  Quote,
} from 'lucide-react'
import { Button } from '@/components/button'
import { Badge } from '@/components/badge'
import { usePracticeReview } from '@/features/practice/hooks/use.practice.review'
import { PracticeReviewPanel } from '@/features/practice/components/practice.review.panel'
import { WritingTaskAssessmentView } from '@/features/practice/components/writing.task.assessment'
import { SpeakingLearningFeedback } from '@/features/practice/components/speaking.learning.feedback'
import { SpeakingVocabularySaving } from '@/features/practice/components/speaking.vocabulary.saving'
import { speakingIssueWordTarget } from '@/features/practice/lib/speaking-vocabulary'
import type { SpeakingAttempt, SpeakingExercise, SpeakingLearningIssue } from '@/features/practice/types/speaking'
import { resolveMediaUrlAsync } from '@/utils/media.utils'

interface SpeakingResultProps {
  submission: SpeakingAttempt
  exercise: SpeakingExercise
  onBack: () => void
  onPracticeAgain: () => void
  onPracticeIssue?: (issue: SpeakingLearningIssue) => void
  onNextExercise: () => void
}

export function SpeakingResult({
  submission,
  exercise,
  onBack,
  onPracticeAgain,
  onPracticeIssue,
  onNextExercise,
}: SpeakingResultProps) {
  const { i18n } = useTranslation()
  const vi = i18n.language.startsWith('vi')

  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackPosition, setPlaybackPosition] = useState(0)
  const [actualAudioDuration, setActualAudioDuration] = useState<number>(0)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const [playingTurnKey, setPlayingTurnKey] = useState<string | null>(null)
  const turnAudioRef = useRef<HTMLAudioElement | null>(null)
  const [rightTab, setRightTab] = useState<'assessment' | 'criteria'>('assessment')
  const [copiedTranscript, setCopiedTranscript] = useState(false)
  const [imageUrl, setImageUrl] = useState<string>('')
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false)

  const reviewState = usePracticeReview(
    'SPEAKING',
    submission.id,
    Number.isFinite(submission.overall_score)
  )
  const evaluation = submission.ai_evaluation

  useEffect(() => {
    let isMounted = true
    const mediaId = exercise.prompt_media_id
    if (!mediaId || exercise.exercise_type !== 'DESCRIBE_PICTURE') {
      setImageUrl('')
      return
    }
    resolveMediaUrlAsync(mediaId)
      .then((url) => {
        if (isMounted) setImageUrl(url || '')
      })
      .catch(() => {
        if (isMounted) setImageUrl('')
      })
    return () => {
      isMounted = false
    }
  }, [exercise.prompt_media_id, exercise.exercise_type])

  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      return
    }
    const tick = () => {
      if (audioRef.current) {
        setPlaybackPosition(audioRef.current.currentTime)
        if (Number.isFinite(audioRef.current.duration) && audioRef.current.duration > 0) {
          setActualAudioDuration(audioRef.current.duration)
        }
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [isPlaying])

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
      if (turnAudioRef.current) {
        turnAudioRef.current.pause()
        turnAudioRef.current = null
      }
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  const handlePlayTurnAudio = async (
    turnKey: string,
    audioUrl?: string,
    mediaId?: string,
    offset?: number,
    duration?: number
  ) => {
    if (playingTurnKey === turnKey) {
      if (turnAudioRef.current) turnAudioRef.current.pause()
      if (window.speechSynthesis) window.speechSynthesis.cancel()
      setPlayingTurnKey(null)
      return
    }

    if (turnAudioRef.current) turnAudioRef.current.pause()
    if (window.speechSynthesis) window.speechSynthesis.cancel()

    let src = audioUrl
    if (!src && mediaId) {
      src = (await resolveMediaUrlAsync(mediaId)) || undefined
    }
    if (src) src = (await resolveMediaUrlAsync(src)) || undefined
    if (!src) return

    const audio = new Audio(src)
    if (offset != null) {
      audio.onloadedmetadata = () => {
        audio.currentTime = Math.max(0, offset - 0.25)
      }
    }
    if (offset != null && duration != null) {
      audio.ontimeupdate = () => {
        if (audio.currentTime >= offset + duration + 0.5) {
          audio.pause()
          setPlayingTurnKey(null)
        }
      }
    }
    turnAudioRef.current = audio
    setPlayingTurnKey(turnKey)

    audio.onended = () => setPlayingTurnKey(null)
    audio.onerror = () => setPlayingTurnKey(null)
    audio.play().catch(() => setPlayingTurnKey(null))
  }

  const speakBotModelSpeechSynthesis = (text: string, turnKey: string) => {
    if (!('speechSynthesis' in window)) {
      setPlayingTurnKey(null)
      return
    }
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'en-US'
    utterance.rate = 0.95
    utterance.onend = () => setPlayingTurnKey(null)
    utterance.onerror = () => setPlayingTurnKey(null)
    window.speechSynthesis.speak(utterance)
  }

  const handlePlayTurnBotModel = async (
    turnKey: string,
    textEn: string,
    promptAudioId?: string
  ) => {
    if (playingTurnKey === turnKey) {
      if (turnAudioRef.current) turnAudioRef.current.pause()
      if (window.speechSynthesis) window.speechSynthesis.cancel()
      setPlayingTurnKey(null)
      return
    }

    if (turnAudioRef.current) turnAudioRef.current.pause()
    if (window.speechSynthesis) window.speechSynthesis.cancel()

    setPlayingTurnKey(turnKey)

    if (promptAudioId) {
      try {
        const resolved = await resolveMediaUrlAsync(promptAudioId)
        if (resolved) {
          const audio = new Audio(resolved)
          turnAudioRef.current = audio
          audio.onended = () => setPlayingTurnKey(null)
          audio.onerror = () => speakBotModelSpeechSynthesis(textEn, turnKey)
          await audio.play()
          return
        }
      } catch {}
    }

    speakBotModelSpeechSynthesis(textEn, turnKey)
  }

  const exType = (exercise.exercise_type || 'READ_ALOUD').toUpperCase()
  const isDialogue = exType === 'SHORT_DIALOGUE'
  const isControlled = ['READ_ALOUD', 'REPEAT_AFTER_AUDIO', 'SHADOW_SPEAKING'].includes(exType)
  const isGuided = ['DESCRIBE_PICTURE', 'ANSWER_QUESTION'].includes(exType)
  const toeic = evaluation?.grading_standard === 'TOEIC'

  const toScore100 = (val: number) => {
    const num = val || 0
    if (
      ['speaking-v2', 'azure-speaking-v1', 'speaking-v3', 'speaking-v4'].includes(submission.grading_version || '') ||
      submission.grading_version?.startsWith('teacher:') ||
      ['speaking-v2', 'azure-speaking-v1', 'speaking-v3', 'speaking-v4'].includes(evaluation?.grading_version || '')
    ) {
      return num
    }
    return num <= 10 && num > 0 ? num * 10 : num
  }

  const allScores = [
    { label: vi ? 'Phát âm' : 'Pronunciation', value: toScore100(submission.pronunciation_score || 0), visible: true },
    { label: vi ? 'Lưu loát' : 'Fluency', value: toScore100(submission.fluency_score || 0), visible: true },
    { label: vi ? 'Ngữ pháp' : 'Grammar', value: toScore100(submission.grammar_score || 0), visible: !isControlled },
    { label: vi ? 'Từ vựng' : 'Vocabulary', value: toScore100(submission.vocabulary_score || 0), visible: !isControlled },
    { label: vi ? 'Tự nhiên' : 'Naturalness', value: toScore100(submission.coherence_score || 0), visible: !isControlled && !isGuided },
    { label: vi ? 'Nhiệm vụ' : 'Task', value: toScore100(submission.content_score || 0), visible: !isControlled },
  ]
  const scores = submission.grading_version?.startsWith('teacher:')
    ? []
    : allScores.filter((s) => s.visible)

  const handlePlayAudio = async () => {
    let audioSrc = submission.audio_url || submission.recording_media_id
    if (!audioSrc) return

    if (!audioRef.current) {
      audioSrc = (await resolveMediaUrlAsync(audioSrc)) || ''
      if (!audioSrc) return
      const audio = new Audio(audioSrc)
      audioRef.current = audio
      const syncDuration = () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          setActualAudioDuration(audio.duration)
        }
      }
      audio.onloadedmetadata = syncDuration
      audio.ondurationchange = syncDuration
      audio.ontimeupdate = () => {
        setPlaybackPosition(audio.currentTime)
        syncDuration()
      }
      audio.onended = () => {
        setIsPlaying(false)
        setPlaybackPosition(0)
      }
    }

    if (isPlaying) {
      audioRef.current.pause()
      setIsPlaying(false)
    } else {
      if (audioRef.current.ended) {
        audioRef.current.currentTime = 0
      }
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false))
    }
  }

  const getScoreColor = (value: number) => {
    const val = toScore100(value)
    if (val >= 80) return 'text-indigo-600 dark:text-indigo-400'
    if (val >= 60) return 'text-amber-600 dark:text-amber-400'
    return 'text-rose-600 dark:text-rose-400'
  }

  const getScoreBg = (value: number) => {
    const val = toScore100(value)
    if (val >= 80) {
      return 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-900/60'
    }
    if (val >= 60) {
      return 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/60'
    }
    return 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60'
  }

  const overallScore100 =
    reviewState.query.data?.overall_score ?? toScore100(submission.overall_score ?? 0)
  const learningIssuesCount = evaluation?.learning_issues?.length || 0
  const transcriptText = submission.transcription || ''
  const wordCount = transcriptText.trim() ? transcriptText.trim().split(/\s+/).length : 0
  const azureDuration = evaluation?.azure_assessments?.[0]?.assessment?.duration_seconds || 0
  const effectiveDuration = Math.max(
    actualAudioDuration || 0,
    azureDuration || 0,
    submission.recording_duration_seconds || 0,
    playbackPosition || 0
  )

  const submittedAtText = useMemo(() => {
    const raw = submission.completed_at || submission.created_at
    if (!raw) return ''
    const d = new Date(raw)
    if (Number.isNaN(d.getTime())) return ''
    return d.toLocaleString(vi ? 'vi-VN' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour12: false,
    })
  }, [submission.completed_at, submission.created_at, vi])

  const handleCopyTranscript = async () => {
    if (!transcriptText) return
    try {
      await navigator.clipboard.writeText(transcriptText)
      setCopiedTranscript(true)
      setTimeout(() => setCopiedTranscript(false), 2000)
    } catch {}
  }

  const insightGroups = [
    {
      title: vi ? 'Điểm mạnh nổi bật' : 'Key Strengths',
      dot: 'bg-emerald-500',
      items: evaluation?.strengths || [],
    },
    {
      title: vi ? 'Trọng tâm cần khắc phục' : 'Focus Areas',
      dot: 'bg-amber-500',
      items: evaluation?.weaknesses || [],
    },
    {
      title: vi ? 'Định hướng cải thiện' : 'Next Steps',
      dot: 'bg-primary',
      items: evaluation?.actionable_tips || evaluation?.improvement_tips || [],
    },
  ]

  const activeAssessment =
    reviewState.query.data?.review?.teacher_grading?.task_assessment ||
    evaluation?.task_assessment

  return (
    <main className="mx-auto max-w-[1360px] space-y-5 px-4 py-5 sm:px-6">
      {/* Top Navigation Bar (Synced with WritingResult) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-text-secondary hover:text-text-primary transition cursor-pointer"
        >
          <ArrowLeft size={16} />
          {vi ? 'Quay lại danh sách' : 'Back to exercises'}
        </button>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onPracticeAgain}
            className="flex items-center gap-1.5"
          >
            <RotateCcw size={14} />
            {vi ? 'Luyện lại' : 'Try again'}
          </Button>
          <Button
            size="sm"
            onClick={onNextExercise}
            className="flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white shadow-xs"
          >
            {vi ? 'Bài tiếp theo' : 'Next exercise'}
            <ChevronRight size={15} />
          </Button>
        </div>
      </div>

      {/* TOP SUMMARY SCORE BANNER (Stitch Layout) */}
      <section className="w-full rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-xs flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-5">
        {/* Left Metadata & Context */}
        <div className="flex flex-col gap-2.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
            <span className="rounded-md bg-primary/10 px-2.5 py-0.5 font-bold text-primary uppercase tracking-wide">
              {toeic
                ? vi
                  ? 'Nhiệm vụ TOEIC Speaking'
                  : 'TOEIC Speaking'
                : exercise.exercise_type
                ? exercise.exercise_type.replace(/_/g, ' ')
                : 'Speaking'}
            </span>
            {exercise.cefr_level && (
              <Badge variant="secondary" className="text-[11px] font-semibold">
                CEFR {exercise.cefr_level}
              </Badge>
            )}
            <Badge variant="outline" className="text-[11px] font-semibold">
              {vi ? 'Lần' : 'Attempt'} {submission.attempt_number || 1}
            </Badge>
            {submission.is_best_attempt && (
              <span className="inline-flex items-center rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                {vi ? 'Điểm cao nhất' : 'Best score'}
              </span>
            )}
            {submittedAtText && (
              <span className="text-text-tertiary">• {submittedAtText}</span>
            )}
          </div>

          <h1 className="text-lg sm:text-xl font-extrabold text-text-primary tracking-tight">
            {vi && exercise.title_vi ? exercise.title_vi : exercise.title}
          </h1>

          <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
            <span className="rounded-lg bg-surface-subtle px-2.5 py-1 border border-border/60">
              <strong className="text-primary">
                {formatTime(effectiveDuration)}
              </strong>{' '}
              {vi ? 'thu âm' : 'recorded'}
            </span>
            {isDialogue && submission.dialogue_turns_results?.length ? (
              <span className="rounded-lg bg-surface-subtle px-2.5 py-1 border border-border/60">
                <strong className="text-text-primary">
                  {submission.dialogue_turns_results.length}
                </strong>{' '}
                {vi ? 'lượt thoại' : 'turns'}
              </span>
            ) : (
              <span className="rounded-lg bg-surface-subtle px-2.5 py-1 border border-border/60">
                <strong className="text-text-primary">{wordCount}</strong>{' '}
                {vi ? 'từ nhận dạng' : 'words'}
              </span>
            )}
            <span className="rounded-lg bg-surface-subtle px-2.5 py-1 border border-border/60">
              <strong className="text-text-primary">{learningIssuesCount}</strong>{' '}
              {vi ? 'điểm lưu ý' : 'issues'}
            </span>
          </div>
        </div>

        {/* Right Scoring Grid */}
        <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-3 shrink-0">
          {/* Overall Score Dark Badge */}
          <div className="flex flex-col items-center justify-center rounded-xl bg-slate-900 dark:bg-slate-950 text-white px-5 py-3 min-w-[132px] shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              {toeic ? 'TOEIC Band' : 'Overall Score'}
            </span>
            <div className="mt-0.5 text-2xl sm:text-3xl font-black tracking-tight">
              {toeic && evaluation?.raw_score !== undefined && evaluation?.max_score !== undefined
                ? `${evaluation.raw_score}/${evaluation.max_score}`
                : Math.round(overallScore100)}
            </div>
            <span className="mt-0.5 text-[11px] font-medium text-indigo-300">
              {exercise.cefr_level ? `CEFR ${exercise.cefr_level}` : '/ 100'}
            </span>
          </div>

          {/* Sub-criteria mini cards */}
          {scores.length > 0 && (
            <div
              className={`grid gap-2 flex-1 sm:flex-initial ${
                scores.length <= 2
                  ? 'grid-cols-2'
                  : scores.length <= 4
                  ? 'grid-cols-2 sm:grid-cols-4'
                  : 'grid-cols-2 sm:grid-cols-3'
              }`}
            >
              {scores.map((item) => {
                const val = Math.round(item.value)
                return (
                  <div
                    key={item.label}
                    className="rounded-xl bg-surface-subtle/70 border border-border/70 p-2.5 flex flex-col justify-between min-w-[92px]"
                  >
                    <span className="text-[11px] font-bold text-text-secondary truncate">
                      {item.label}
                    </span>
                    <div className="mt-1 flex items-baseline justify-between gap-1">
                      <span className="text-sm font-extrabold text-text-primary tabular-nums">
                        {val}
                      </span>
                      <span className="text-[10px] text-text-tertiary">/100</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-border/60 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          val >= 80
                            ? 'bg-indigo-500'
                            : val >= 60
                            ? 'bg-primary'
                            : 'bg-amber-500'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(5, val))}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* Teacher Review Status Panel */}
      <PracticeReviewPanel state={reviewState} />

      {!!evaluation?.transcription_warnings?.length && (
        <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
          <p className="font-semibold">{vi ? 'Cần nghe lại một số đoạn nhận dạng chưa chắc chắn' : 'Some recognized speech needs checking'}</p>
          <p className="mt-1">{vi ? 'Kết quả có phần nhận dạng độ tin cậy thấp. Hãy đối chiếu với audio gốc; hệ thống không dùng phần lời chưa chắc chắn để kết luận lỗi ngữ pháp hoặc từ vựng.' : 'Some speech was recognized with low confidence. Check the original recording; uncertain speech is excluded from grammar and vocabulary error findings.'}</p>
          {exercise.exercise_type === 'SHORT_DIALOGUE' && <p className="mt-1">{vi ? 'Lượt cần kiểm tra: ' : 'Turns to check: '}{evaluation.transcription_warnings.map(row => row.turn_number).join(', ')}</p>}
        </div>
      )}

      {/* MAIN DUAL-COLUMN WORKSPACE (7 Left / 5 Right) */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7 COLS): PROMPT + SPEECH PLAYBACK & TRANSCRIPT + AI FEEDBACK */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Prompt & Requirements Collapsible Card */}
          <details open className="group rounded-2xl border border-border bg-surface p-5 shadow-xs">
            <summary className="flex items-start justify-between gap-3 cursor-pointer list-none">
              <div className="space-y-1 min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary block">
                  {vi ? 'Đề bài & Yêu cầu' : 'Prompt & Requirements'}
                </span>
              </div>
              <ChevronDown className="w-4 h-4 text-text-tertiary shrink-0 mt-1 transition-transform group-open:rotate-180" />
            </summary>

            <div className="mt-4 pt-4 border-t border-border/60 space-y-4 text-xs sm:text-sm text-text-secondary">
              {imageUrl && (
                <div>
                  <button
                    type="button"
                    onClick={() => setIsImagePreviewOpen(true)}
                    className="block w-full overflow-hidden rounded-xl border border-border bg-surface-subtle cursor-pointer"
                  >
                    <img
                      src={imageUrl}
                      alt={exercise.title}
                      className="max-h-72 w-full object-contain"
                    />
                  </button>
                  {isImagePreviewOpen && (
                    <div
                      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
                      onClick={() => setIsImagePreviewOpen(false)}
                    >
                      <button
                        type="button"
                        aria-label={vi ? 'Đóng ảnh' : 'Close image'}
                        onClick={() => setIsImagePreviewOpen(false)}
                        className="absolute top-4 right-4 rounded-full bg-white/20 p-2 text-white hover:bg-white/40 cursor-pointer"
                      >
                        <X className="h-6 w-6" />
                      </button>
                      <img
                        src={imageUrl}
                        alt={exercise.title}
                        className="max-h-[90vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                  )}
                </div>
              )}

              {exercise.source_text && (
                <div className="rounded-xl bg-surface-subtle/60 border border-border/60 p-3.5 space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary block">
                    {vi ? 'Đoạn văn mẫu' : 'Source text'}
                  </span>
                  <p className="whitespace-pre-wrap leading-relaxed text-text-primary">
                    {exercise.source_text}
                  </p>
                  {vi && exercise.source_text_vi && (
                    <p className="whitespace-pre-wrap text-xs italic text-text-secondary">
                      {exercise.source_text_vi}
                    </p>
                  )}
                </div>
              )}

              {(exercise.prompt_text_en || exercise.prompt_text_vi) && (
                <div className="rounded-xl border border-border/70 bg-surface-subtle/70 p-4">
                  <span className="mb-2 text-[11px] font-bold uppercase tracking-wider text-text-tertiary block">
                    {vi ? 'Đề bài' : 'Prompt'}
                  </span>
                  {exercise.prompt_text_en && (
                    <p className="whitespace-pre-wrap text-sm sm:text-[15px] font-medium leading-relaxed text-text-primary">
                      {exercise.prompt_text_en}
                    </p>
                  )}
                  {vi && exercise.prompt_text_vi && (
                    <p className="mt-2.5 border-t border-border/60 pt-2.5 whitespace-pre-wrap text-xs sm:text-[13px] leading-relaxed text-text-secondary">
                      {exercise.prompt_text_vi}
                    </p>
                  )}
                </div>
              )}
            </div>
          </details>

          {/* Speech Audio & Transcript Card (Non-Dialogue) */}
          {!isDialogue && (
            <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/70">
                <h2 className="text-sm font-bold uppercase tracking-wider text-text-secondary">
                  {vi ? 'Bài nói & Bản gỡ băng của bạn' : 'Your Recording & Transcript'}
                </h2>
                {transcriptText && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCopyTranscript}
                    className="h-8 px-2.5 text-xs text-text-secondary hover:text-text-primary"
                  >
                    {copiedTranscript ? (
                      <>
                        <Check size={13} className="mr-1 text-indigo-500" />
                        {vi ? 'Đã chép' : 'Copied'}
                      </>
                    ) : (
                      <>
                        <Copy size={13} className="mr-1" />
                        {vi ? 'Sao chép' : 'Copy'}
                      </>
                    )}
                  </Button>
                )}
              </div>

              {/* Compact Audio Player Bar */}
              <div className="flex items-center gap-3 rounded-xl bg-surface-subtle/70 p-3 sm:p-3.5 border border-border/60">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-10 w-10 shrink-0 rounded-full bg-surface shadow-xs hover:bg-primary hover:text-white transition cursor-pointer"
                  onClick={handlePlayAudio}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
                </Button>
                <div className="flex-1 space-y-1">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-border/80">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${Math.min(
                          100,
                          (playbackPosition / Math.max(0.1, effectiveDuration)) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
                <span className="text-xs font-medium text-text-secondary tabular-nums shrink-0">
                  {formatTime(playbackPosition)} / {formatTime(effectiveDuration)}
                </span>
              </div>

              {/* Transcript Content */}
              <div className="text-[15px] leading-[1.85] text-text-primary select-text">
                {transcriptText ? (
                  <p className="whitespace-pre-wrap">{transcriptText}</p>
                ) : (
                  <p className="italic text-text-tertiary text-sm">
                    {vi ? 'Không ghi nhận được lời nói trong bản thu.' : 'No speech transcript captured.'}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-border/60 flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
                <div className="flex flex-wrap items-center gap-4">
                  <span>
                    {vi ? 'Thời lượng:' : 'Duration:'}{' '}
                    <strong className="text-text-primary">
                      {formatTime(effectiveDuration)}
                    </strong>
                  </span>
                  <span>
                    {vi ? 'Số từ:' : 'Words:'}{' '}
                    <strong className="text-text-primary">{wordCount}</strong>
                  </span>
                </div>
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                  {vi ? 'Đã lưu bản ghi âm' : 'Recording saved'}
                </span>
              </div>
            </section>
          )}

          {/* Dialogue Turn-by-Turn Breakdown (SHORT_DIALOGUE) */}
          {isDialogue && submission.dialogue_turns_results && submission.dialogue_turns_results.length > 0 && (
            <section className="rounded-2xl border border-border bg-surface p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-border/70">
                <div className="flex items-center gap-2">
                  <Users size={17} className="text-primary" />
                  <h2 className="text-sm font-bold uppercase tracking-wider text-text-secondary">
                    {vi ? 'Chi tiết từng lượt đối thoại' : 'Turn-by-turn Dialogue'}
                  </h2>
                </div>
                <Badge variant="outline" className="text-xs">
                  {submission.difficulty_chosen || 'MEDIUM'}
                </Badge>
              </div>

              <div className="space-y-3">
                {submission.dialogue_turns_results.map((storedTurn) => {
                  const aiTurn = evaluation?.turn_evaluations?.find(
                    (row) => row.turn_number === storedTurn.turn_number
                  )
                  const savedAudio = storedTurn.audio_data?.startsWith('data:audio/') ? storedTurn.audio_data : undefined
                  const audioUrl = storedTurn.audio_url?.startsWith('blob:') ? savedAudio : storedTurn.audio_url || savedAudio
                  const turnRes = {
                    ...storedTurn,
                    audio_url: audioUrl,
                    goal_accomplished: aiTurn?.goal_accomplished,
                    user_transcription: aiTurn?.user_transcript,
                    better_alternative: aiTurn?.better_alternative,
                    feedback: aiTurn?.feedback,
                  }
                  const turnScenario = exercise.dialogue_scenario?.turns.find(
                    (t) => t.turn_number === turnRes.turn_number
                  )

                  return (
                    <div
                      key={turnRes.turn_number}
                      className="rounded-xl border border-border bg-surface-subtle/30 p-4 text-xs sm:text-sm space-y-2.5"
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span className="text-primary font-bold">
                          {vi ? 'Lượt' : 'Turn'} {turnRes.turn_number}:{' '}
                          {turnScenario?.speaker_name || (vi ? 'Bạn nói' : 'Your turn')}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                            turnRes.goal_accomplished === 'YES'
                              ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300'
                              : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                          }`}
                        >
                          {turnRes.goal_accomplished === 'YES'
                            ? vi
                              ? 'Đạt mục tiêu'
                              : 'Goal met'
                            : vi
                            ? 'Cần cải thiện'
                            : 'Needs work'}
                        </span>
                      </div>

                      {turnScenario?.user_guidance && (
                        <p className="text-xs text-text-secondary">
                          <strong className="text-text-primary">{vi ? 'Mục tiêu: ' : 'Goal: '}</strong>
                          {turnScenario.user_guidance.turn_goal_vi || turnScenario.user_guidance.goal_vi}
                        </p>
                      )}

                      <div className="rounded-lg bg-surface p-3 border border-border/60 text-text-primary">
                        &quot;{turnRes.user_transcription || '[Không ghi nhận câu thoại]'}&quot;
                      </div>

                      {turnRes.better_alternative && (
                        <div className="text-xs sm:text-sm text-indigo-800 dark:text-indigo-300 bg-indigo-50/70 dark:bg-indigo-950/30 rounded-lg p-2.5 border border-indigo-200 dark:border-indigo-900/50">
                          <span className="font-bold mr-1">
                            {vi ? 'Diễn đạt tự nhiên hơn:' : 'Better phrasing:'}
                          </span>
                          {turnRes.better_alternative}
                        </div>
                      )}

                      {turnRes.feedback && (
                        <p className="text-xs sm:text-sm text-text-secondary">{turnRes.feedback}</p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/50">
                        {(turnRes.audio_url || turnRes.recording_media_id) && (
                          <button
                            type="button"
                            onClick={() =>
                              handlePlayTurnAudio(
                                `user-${turnRes.turn_number}`,
                                turnRes.audio_url,
                                turnRes.recording_media_id
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary px-3 py-1.5 text-xs font-semibold transition cursor-pointer"
                          >
                            {playingTurnKey === `user-${turnRes.turn_number}` ? (
                              <>
                                <Pause size={13} className="animate-pulse" />
                                <span>{vi ? 'Tạm dừng' : 'Pause'}</span>
                              </>
                            ) : (
                              <>
                                <Play size={13} fill="currentColor" />
                                <span>{vi ? 'Nghe lại giọng bạn' : 'Play My Voice'}</span>
                              </>
                            )}
                          </button>
                        )}

                        {turnScenario?.text_en && (
                          <button
                            type="button"
                            onClick={() =>
                              handlePlayTurnBotModel(
                                `bot-${turnRes.turn_number}`,
                                turnScenario.text_en,
                                turnScenario.prompt_audio_id
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-surface hover:bg-surface-subtle text-text-secondary hover:text-text-primary px-3 py-1.5 text-xs font-medium transition cursor-pointer"
                          >
                            {playingTurnKey === `bot-${turnRes.turn_number}` ? (
                              <>
                                <Pause size={13} className="text-primary animate-pulse" />
                                <span className="text-primary font-semibold">
                                  {vi ? 'Đang phát mẫu...' : 'Playing Model...'}
                                </span>
                              </>
                            ) : (
                              <>
                                <Volume2 size={13} />
                                <span>{vi ? 'Nghe phát âm chuẩn' : 'Native Model'}</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* Overall AI Feedback Card (Synced with WritingResult's bottom-left primary/5 card) */}
          <section className="rounded-2xl border border-primary/25 bg-primary/5 p-5 sm:p-6 shadow-xs space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-primary">
              {vi ? 'Nhận xét tổng thể từ AI' : 'Overall AI Feedback'}
            </h2>
            <div className="rounded-xl bg-surface p-4 text-[14px] leading-relaxed text-text-primary whitespace-pre-wrap border border-border/60">
              {evaluation?.overall_feedback || evaluation?.detailed_feedback ? (
                evaluation.overall_feedback || evaluation.detailed_feedback
              ) : (
                <span className="italic text-text-tertiary">
                  {vi ? 'Chưa có nhận xét tổng thể cho lượt này.' : 'Overall feedback unavailable.'}
                </span>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (5 COLS): INTERACTIVE EXAMINER & DIAGNOSTICS */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Tab Switcher inside Right Panel (Synced with WritingResult) */}
          <div className="grid grid-cols-2 rounded-xl bg-surface-subtle p-1 border border-border">
            <button
              type="button"
              onClick={() => setRightTab('assessment')}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                rightTab === 'assessment'
                  ? 'bg-surface text-primary shadow-2xs'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {vi ? `Sửa lỗi & Luyện tập (${learningIssuesCount})` : `Fixes & Practice (${learningIssuesCount})`}
            </button>
            <button
              type="button"
              onClick={() => setRightTab('criteria')}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                rightTab === 'criteria'
                  ? 'bg-surface text-primary shadow-2xs'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {vi ? 'Phân tích & Định hướng' : 'Analysis & Insights'}
            </button>
          </div>

          {rightTab === 'assessment' ? (
            <div className="space-y-4">
              {activeAssessment && (
                <WritingTaskAssessmentView
                  skill="SPEAKING"
                  assessment={activeAssessment}
                  policy={reviewState.query.data?.review?.teacher_grading?.score_policy || evaluation?.score_policy}
                  source={
                    reviewState.query.data?.review?.teacher_grading
                      ? vi
                        ? 'Đánh giá giáo viên hiện tại'
                        : 'Current teacher assessment'
                      : vi
                      ? 'Đánh giá AI'
                      : 'AI assessment'
                  }
                />
              )}

              {evaluation?.acoustic_provider_version || learningIssuesCount > 0 ? (
                <SpeakingVocabularySaving
                  targets={(evaluation?.learning_issues || [])
                    .filter((issue) => issue.kind === 'PRONUNCIATION')
                    .map((issue) => speakingIssueWordTarget(issue, submission.id))}
                >
                  {(actions) => (
                    <SpeakingLearningFeedback
                      attemptId={submission.id}
                      issues={evaluation?.learning_issues || []}
                      assessments={evaluation?.azure_assessments}
                      renderSaveAction={(issue) =>
                        actions.renderSaveButton(speakingIssueWordTarget(issue, submission.id))
                      }
                      onPractice={onPracticeIssue || onPracticeAgain}
                      onPlay={(issue) => {
                        const turn = submission.dialogue_turns_results?.find(
                          (t) => t.turn_number === issue.turn_number
                        )
                        void handlePlayTurnAudio(
                          `issue-${issue.turn_number}-${issue.offset_seconds}`,
                          turn?.audio_url || submission.audio_url,
                          turn?.recording_media_id || submission.recording_media_id,
                          issue.offset_seconds,
                          issue.duration_seconds
                        )
                      }}
                    />
                  )}
                </SpeakingVocabularySaving>
              ) : !evaluation?.grading_version ? (
                <div className="space-y-3">
                  {evaluation?.pronunciation_analysis && (
                    <AnalysisItem
                      icon={Target}
                      title={vi ? 'Phân tích phát âm' : 'Pronunciation Analysis'}
                      score={evaluation.pronunciation_analysis.score}
                      issues={evaluation.pronunciation_analysis.issues}
                      suggestions={evaluation.pronunciation_analysis.suggestions}
                      scoreColor={getScoreColor}
                      scoreBg={getScoreBg}
                      isVietnamese={vi}
                    />
                  )}
                  {evaluation?.fluency_analysis && (
                    <AnalysisItem
                      icon={Activity}
                      title={vi ? 'Phân tích lưu loát' : 'Fluency Analysis'}
                      score={evaluation.fluency_analysis.score}
                      issues={evaluation.fluency_analysis.issues}
                      suggestions={evaluation.fluency_analysis.suggestions}
                      scoreColor={getScoreColor}
                      scoreBg={getScoreBg}
                      isVietnamese={vi}
                    />
                  )}
                  {evaluation?.grammar_analysis && (
                    <AnalysisItem
                      icon={FileText}
                      title={vi ? 'Phân tích ngữ pháp' : 'Grammar Analysis'}
                      score={evaluation.grammar_analysis.score}
                      issues={evaluation.grammar_analysis.issues}
                      suggestions={evaluation.grammar_analysis.suggestions}
                      scoreColor={getScoreColor}
                      scoreBg={getScoreBg}
                      isVietnamese={vi}
                    />
                  )}
                  {evaluation?.vocabulary_analysis && (
                    <AnalysisItem
                      icon={BookOpen}
                      title={vi ? 'Phân tích từ vựng' : 'Vocabulary Analysis'}
                      score={evaluation.vocabulary_analysis.score}
                      issues={evaluation.vocabulary_analysis.issues}
                      suggestions={evaluation.vocabulary_analysis.suggestions}
                      scoreColor={getScoreColor}
                      scoreBg={getScoreBg}
                      isVietnamese={vi}
                    />
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-border bg-surface p-6 text-center space-y-1.5">
                  <h3 className="text-sm font-bold text-text-primary">
                    {vi ? 'Không phát hiện lỗi sai nào!' : 'No errors detected!'}
                  </h3>
                  <p className="text-xs text-text-secondary">
                    {vi
                      ? 'Phát âm, ngữ pháp và từ vựng của bạn ở lượt này rất tốt.'
                      : 'Your pronunciation, grammar, and vocabulary look solid.'}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              <SpeakingEvaluationCard submission={submission} toScore100={toScore100} vi={vi} />

              {/* Unified Action Plan Card (Synced with WritingResult) */}
              <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-text-secondary">
                  {vi ? 'Tổng hợp & Định hướng' : 'Summary & Action Plan'}
                </h2>
                <div className="divide-y divide-border/60">
                  {insightGroups.map(({ title, dot, items }) => (
                    <div key={title} className="py-3 first:pt-1 last:pb-1 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full shrink-0 ${dot}`} />
                        <h3 className="text-xs sm:text-sm font-bold text-text-primary">{title}</h3>
                      </div>
                      {items.length > 0 ? (
                        <ul className="space-y-1 pl-4 list-disc text-xs sm:text-[13px] text-text-secondary leading-relaxed">
                          {items.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="pl-4 text-xs text-text-tertiary italic">
                          {vi ? 'Không có ghi chú thêm.' : 'No additional points.'}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

function AnalysisItem({
  icon: IconComponent,
  title,
  score,
  issues,
  suggestions,
  scoreBg,
  isVietnamese,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>
  title: string
  score: number
  issues: string[]
  suggestions: string[]
  scoreColor: (v: number) => string
  scoreBg: (v: number) => string
  isVietnamese: boolean
}) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden transition">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center justify-between p-3.5 text-left hover:bg-surface-subtle/50 transition cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <IconComponent size={18} className="text-primary" />
          <span className="text-sm font-semibold text-text-primary">{title}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-md border px-2 py-0.5 text-xs font-bold ${scoreBg(score)}`}>
            {score.toFixed(1)}
          </span>
          {expanded ? (
            <ChevronUp size={15} className="text-text-secondary" />
          ) : (
            <ChevronDown size={15} className="text-text-secondary" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-border/70 bg-surface-subtle/30 p-3.5 space-y-3 text-xs sm:text-sm">
          {issues.length > 0 && (
            <div>
              <p className="mb-1.5 text-xs font-bold text-rose-600 dark:text-rose-400">
                {isVietnamese ? 'Vấn đề cần lưu ý:' : 'Issues:'}
              </p>
              <ul className="space-y-1.5">
                {issues.map((issue, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-text-secondary">
                    <XCircle size={13} className="mt-0.5 shrink-0 text-rose-500" />
                    <span>{issue}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {suggestions.length > 0 && (
            <div>
              <p className="mb-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                {isVietnamese ? 'Gợi ý cải thiện:' : 'Suggestions:'}
              </p>
              <ul className="space-y-1">
                {suggestions.map((suggestion, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-text-secondary">
                    <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-indigo-500" />
                    <span>{suggestion}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function SpeakingEvaluationCard({
  submission,
  toScore100,
  vi,
}: {
  submission: SpeakingAttempt
  toScore100: (val: number) => number
  vi: boolean
}) {
  const criteria = [
    ['pronunciation', 'pronunciation_score', 'Phát âm', 'Pronunciation'],
    ['fluency', 'fluency_score', 'Lưu loát', 'Fluency'],
    ['grammatical_accuracy', 'grammar_score', 'Ngữ pháp', 'Grammatical accuracy'],
    ['lexical_resource', 'vocabulary_score', 'Từ vựng', 'Lexical resource'],
    ['task_achievement', 'content_score', 'Đáp ứng yêu cầu', 'Task achievement'],
    ['naturalness', 'coherence_score', 'Diễn đạt tự nhiên', 'Naturalness'],
  ] as const

  const getTone = (score: number) => {
    if (score >= 80) return { bar: 'bg-indigo-500', badge: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300' }
    if (score >= 65) return { bar: 'bg-primary', badge: 'bg-primary/10 text-primary' }
    if (score >= 50) return { bar: 'bg-amber-500', badge: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300' }
    return { bar: 'bg-rose-500', badge: 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300' }
  }

  return (
    <section
      aria-label={vi ? 'Sáu tiêu chí Speaking' : 'Six speaking criteria'}
      className="space-y-4"
    >
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Layers size={16} />
        </div>
        <h2 className="text-sm font-bold uppercase tracking-wider text-text-secondary">
          {vi ? 'Phân tích 6 tiêu chí chi tiết' : '6-Criteria Breakdown'}
        </h2>
      </div>

      {submission.ai_evaluation?.grading_standard === 'TOEIC' && (
        <p className="rounded-xl border border-border bg-surface-subtle/50 p-3 text-xs text-text-secondary">
          {vi
            ? 'Các chỉ số này dùng để phân tích điểm mạnh - điểm yếu cho bài nói, không phải điểm thành phần TOEIC chính thức.'
            : 'These diagnostics explain your speaking strengths and gaps. They are not official TOEIC subscores.'}
        </p>
      )}

      <div className="min-w-0 space-y-2">
        {criteria.map(([key, field, labelVi, labelEn]) => {
          const rawScore = submission.ai_evaluation?.criteria_scores?.[key] ?? submission[field]
          const detail = submission.ai_evaluation?.criteria_feedback?.[key]
          const numeric = typeof rawScore === 'number' && Number.isFinite(rawScore)
          const value = numeric ? Math.min(100, Math.max(0, Math.round(toScore100(rawScore)))) : 0
          const tone = getTone(value)

          return (
            <details
              key={key}
              className="group min-w-0 overflow-hidden rounded-xl border border-border/80 bg-surface open:border-primary/30"
            >
              <summary className="cursor-pointer list-none rounded-xl px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                <h3 className="flex min-w-0 items-center gap-3 text-sm">
                  <span className="min-w-0 flex-1 break-words font-semibold leading-snug text-text-primary">
                    {vi ? labelVi : labelEn}
                  </span>
                  <span
                    className={`shrink-0 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${
                      numeric ? tone.badge : 'bg-surface-subtle text-text-secondary'
                    }`}
                  >
                    {numeric ? `${value}/100` : rawScore === null ? 'N/A' : '—'}
                  </span>
                  <ChevronDown size={16} aria-hidden="true" className="shrink-0 text-text-secondary group-open:rotate-180" />
                </h3>
              </summary>

              <div className="min-w-0 space-y-3 border-t border-border/60 px-4 py-3 text-sm">
                {numeric && (
                  <div
                    role="progressbar"
                    aria-label={vi ? labelVi : labelEn}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={value}
                    className="h-1.5 overflow-hidden rounded-full bg-surface-subtle"
                  >
                    <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${value}%` }} />
                  </div>
                )}

                {detail?.comment ? (
                  <p className="whitespace-pre-wrap break-words leading-relaxed text-text-secondary">
                    {detail.comment}
                  </p>
                ) : (
                  <p className="text-text-secondary">
                    {rawScore === null
                      ? vi
                        ? 'Tiêu chí này không áp dụng cho dạng bài này.'
                        : 'This criterion does not apply to this task.'
                      : vi
                      ? 'Chưa có nhận xét chi tiết cho tiêu chí này.'
                      : 'Detailed feedback is not available for this criterion.'}
                  </p>
                )}

                {!!detail?.evidence?.length && (
                  <div className="min-w-0 space-y-2">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
                      <Quote size={13} aria-hidden="true" className="shrink-0 text-primary" />
                      {vi ? 'Trích dẫn từ bài nói' : 'Evidence from your speech'}
                    </p>
                    {detail.evidence.map((quote, index) => (
                      <blockquote
                        key={index}
                        lang="en"
                        className="whitespace-pre-wrap break-words rounded-r-lg border-l-2 border-primary/50 bg-surface-subtle/50 px-3 py-2 text-sm italic leading-relaxed text-text-primary"
                      >
                        “{quote}”
                      </blockquote>
                    ))}
                  </div>
                )}
              </div>
            </details>
          )
        })}
      </div>
    </section>
  )
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}
