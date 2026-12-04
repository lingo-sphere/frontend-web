// Trang kết quả luyện nói Speaking bố cục toàn chiều rộng với thẻ điểm số, chi tiết lượt thoại và phân tích AI/giáo viên.
'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { useTranslation } from 'react-i18next'
import {
  Play,
  Pause,
  ChevronDown,
  Target,
  Activity,
  FileText,
  BookOpen,
  Copy,
  Check,
  X,
  AlertTriangle,
  Sparkles,
  Headphones,
  ClipboardList,
  UserCheck,
  Bot,
} from 'lucide-react'
import { Button } from '@/components/button'
import { usePracticeReview } from '@/features/practice/hooks/use.practice.review'
import { PracticeReviewPanel } from '@/features/practice/components/practice.review.panel'
import { WritingTaskAssessmentView } from '@/features/practice/components/writing.task.assessment'
import { SpeakingLearningFeedback } from '@/features/practice/components/speaking.learning.feedback'
import { SpeakingVocabularySaving } from '@/features/practice/components/speaking.vocabulary.saving'
import { SpeakingResultHero } from '@/features/practice/components/speaking.result.hero'
import { SpeakingResultDialogueTurns } from '@/features/practice/components/speaking.result.dialogue.turns'
import {
  SpeakingCriteriaBreakdownPanel,
  SpeakingLegacyAnalysisItem,
} from '@/features/practice/components/speaking.result.criteria.panel'
import { speakingIssueWordTarget } from '@/features/practice/lib/speaking-vocabulary'
import type {
  SpeakingAttempt,
  SpeakingExercise,
  SpeakingLearningIssue,
} from '@/features/practice/types/speaking'
import { resolveMediaUrlAsync } from '@/utils/media.utils'

interface SpeakingResultProps {
  submission: SpeakingAttempt
  exercise: SpeakingExercise
  onBack: () => void
  onPracticeAgain: () => void
  onPracticeIssue?: (issue: SpeakingLearningIssue) => void
  onNextExercise: () => void
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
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
  const [resolvedImage, setResolvedImage] = useState<{ mediaId: string; url: string } | null>(null)
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false)

  const reviewState = usePracticeReview(
    'SPEAKING',
    submission.id,
    Number.isFinite(submission.overall_score)
  )
  const evaluation = submission.ai_evaluation
  const shouldLoadPicture = Boolean(
    exercise.prompt_media_id && exercise.exercise_type === 'DESCRIBE_PICTURE'
  )
  const imageUrl =
    shouldLoadPicture &&
    resolvedImage &&
    resolvedImage.mediaId === exercise.prompt_media_id
      ? resolvedImage.url
      : ''

  useEffect(() => {
    const mediaId = exercise.prompt_media_id
    if (!mediaId || exercise.exercise_type !== 'DESCRIBE_PICTURE') {
      return
    }
    let isMounted = true
    resolveMediaUrlAsync(mediaId)
      .then((url) => {
        if (isMounted) setResolvedImage({ mediaId, url: url || '' })
      })
      .catch(() => {
        if (isMounted) setResolvedImage({ mediaId, url: '' })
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

  const speakBotModelSpeechSynthesis = (text: string) => {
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
          audio.onerror = () => speakBotModelSpeechSynthesis(textEn)
          await audio.play()
          return
        }
      } catch {}
    }

    speakBotModelSpeechSynthesis(textEn)
  }

  const exType = (exercise.exercise_type || 'READ_ALOUD').toUpperCase()
  const isDialogue = exType === 'SHORT_DIALOGUE'
  const isControlled = ['READ_ALOUD', 'REPEAT_AFTER_AUDIO', 'SHADOW_SPEAKING'].includes(exType)
  const isGuided = ['DESCRIBE_PICTURE', 'ANSWER_QUESTION'].includes(exType)
  const toeic = evaluation?.grading_standard === 'TOEIC'

  const toScore100 = (val: number) => {
    const num = val || 0
    if (
      ['speaking-v2', 'azure-speaking-v1', 'speaking-v3', 'speaking-v4'].includes(
        submission.grading_version || ''
      ) ||
      submission.grading_version?.startsWith('teacher:') ||
      ['speaking-v2', 'azure-speaking-v1', 'speaking-v3', 'speaking-v4'].includes(
        evaluation?.grading_version || ''
      )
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
    : allScores.filter((s) => s.visible).map(({ label, value }) => ({ label, value }))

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

  const scenario = exercise.dialogue_scenario
  const hasPromptContent = Boolean(
    imageUrl ||
      exercise.source_text ||
      exercise.prompt_text_en ||
      exercise.prompt_text_vi ||
      scenario?.setting ||
      scenario?.setting_vi ||
      scenario?.overall_goals_vi?.length
  )

  const transcriptionWarnings = evaluation?.transcription_warnings || []
  const hasTranscriptionWarnings = transcriptionWarnings.length > 0
  const hasReviewPanel = reviewState.enabled

  return (
    <main className="w-full space-y-5 px-4 py-5 sm:px-6 lg:px-8">
      <SpeakingResultHero
        submission={submission}
        exercise={exercise}
        vi={vi}
        toeic={toeic}
        isDialogue={isDialogue}
        overallScore100={overallScore100}
        rawScore={evaluation?.raw_score}
        maxScore={evaluation?.max_score}
        scores={scores}
        effectiveDurationText={formatTime(effectiveDuration)}
        wordCount={wordCount}
        learningIssuesCount={learningIssuesCount}
        submittedAtText={submittedAtText}
        onBack={onBack}
        onPracticeAgain={onPracticeAgain}
        onNextExercise={onNextExercise}
      />

      {(hasReviewPanel || hasTranscriptionWarnings) && (
        <div
          className={`grid grid-cols-1 gap-5 items-stretch ${
            hasReviewPanel && hasTranscriptionWarnings ? 'xl:grid-cols-12' : ''
          }`}
        >
          {hasReviewPanel && (
            <div className={hasTranscriptionWarnings ? 'xl:col-span-7' : ''}>
              <PracticeReviewPanel
                state={reviewState}
                className="h-full space-y-3 rounded-3xl border border-indigo-200/80 dark:border-indigo-900/60 bg-gradient-to-br from-indigo-50/55 via-surface to-surface dark:from-indigo-950/25 dark:via-surface dark:to-surface p-5 text-sm shadow-xs"
              />
            </div>
          )}

          {hasTranscriptionWarnings && (
            <div
              role="status"
              className={`flex flex-col justify-between gap-3 rounded-3xl border border-amber-300/90 bg-amber-50/85 p-5 text-sm text-amber-950 shadow-xs dark:border-amber-800/70 dark:bg-amber-950/35 dark:text-amber-100 ${
                hasReviewPanel ? 'xl:col-span-5' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  <AlertTriangle size={18} />
                </div>
                <div className="space-y-1">
                  <p className="font-extrabold text-amber-950 dark:text-amber-200">
                    {vi
                      ? 'Cần nghe lại một số đoạn nhận dạng chưa chắc chắn'
                      : 'Some recognized speech needs checking'}
                  </p>
                  <p className="text-xs sm:text-[13px] leading-relaxed text-amber-900/90 dark:text-amber-200/90">
                    {vi
                      ? 'Kết quả có phần nhận dạng độ tin cậy thấp. Hãy đối chiếu với audio gốc; hệ thống không dùng phần lời chưa chắc chắn để kết luận lỗi ngữ pháp hoặc từ vựng.'
                      : 'Some speech was recognized with low confidence. Check the original recording; uncertain speech is excluded from grammar and vocabulary error findings.'}
                  </p>
                </div>
              </div>

              {exercise.exercise_type === 'SHORT_DIALOGUE' && (
                <div className="flex flex-wrap items-center gap-2 border-t border-amber-300/60 pt-3 dark:border-amber-800/50">
                  <span className="text-xs font-bold text-amber-900 dark:text-amber-300">
                    {vi ? 'Lượt cần kiểm tra:' : 'Turns to check:'}
                  </span>
                  {transcriptionWarnings.map((row) => (
                    <span
                      key={row.turn_number}
                      className="rounded-lg border border-amber-300 bg-white/80 px-2.5 py-0.5 text-xs font-extrabold text-amber-900 dark:border-amber-700 dark:bg-amber-900/40 dark:text-amber-200"
                    >
                      {vi ? `Lượt ${row.turn_number}` : `Turn ${row.turn_number}`}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="grid w-full grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          {hasPromptContent && (
            <details
              open
              className="group rounded-3xl border border-border/80 bg-surface p-5 shadow-xs sm:p-6"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <ClipboardList size={16} />
                  </div>
                  <span className="text-sm font-extrabold uppercase tracking-wider text-text-primary">
                    {vi ? 'Đề bài & Yêu cầu' : 'Prompt & Requirements'}
                  </span>
                </div>
                <ChevronDown className="h-4 w-4 shrink-0 text-text-tertiary transition-transform group-open:rotate-180" />
              </summary>

              <div className="mt-4 space-y-4 border-t border-border/70 pt-4 text-xs sm:text-sm text-text-secondary">
                {imageUrl && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setIsImagePreviewOpen(true)}
                      className="relative block h-64 w-full overflow-hidden rounded-2xl border border-border bg-surface-subtle cursor-pointer sm:h-72"
                    >
                      <Image
                        unoptimized
                        fill
                        sizes="(min-width: 1024px) 55vw, 100vw"
                        src={imageUrl}
                        alt={exercise.title}
                        className="object-contain"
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
                          className="absolute right-4 top-4 rounded-full bg-white/20 p-2 text-white hover:bg-white/40 cursor-pointer"
                        >
                          <X className="h-6 w-6" />
                        </button>
                        <div
                          className="relative h-[85vh] w-[90vw]"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Image
                            unoptimized
                            fill
                            sizes="90vw"
                            src={imageUrl}
                            alt={exercise.title}
                            className="rounded-xl object-contain"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {scenario && (
                  <div className="space-y-3 rounded-2xl border border-border/70 bg-surface-subtle/50 p-4">
                    {(scenario.setting_vi || scenario.setting) && (
                      <p className="text-sm font-medium leading-relaxed text-text-primary">
                        {vi && scenario.setting_vi ? scenario.setting_vi : scenario.setting}
                      </p>
                    )}

                    {(scenario.user_role || scenario.ai_role) && (
                      <div className="flex flex-wrap items-center gap-2">
                        {scenario.user_role && (
                          <span className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200/80 bg-indigo-50/80 px-3 py-1 text-xs font-bold text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300">
                            <UserCheck size={13} />
                            <span>
                              {vi ? 'Bạn thủ vai:' : 'Your role:'} {scenario.user_role}
                            </span>
                          </span>
                        )}
                        {scenario.ai_role && (
                          <span className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1 text-xs font-semibold text-text-secondary">
                            <Bot size={13} className="text-primary" />
                            <span>
                              {vi ? 'AI Bot:' : 'AI Bot:'} {scenario.ai_role}
                            </span>
                          </span>
                        )}
                      </div>
                    )}

                    {!!scenario.overall_goals_vi?.length && (
                      <div className="space-y-1.5 border-t border-border/60 pt-3">
                        <span className="block text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary">
                          {vi ? 'Mục tiêu giao tiếp' : 'Communication goals'}
                        </span>
                        <ul className="list-disc space-y-1 pl-5 text-xs sm:text-[13px] leading-relaxed text-text-secondary">
                          {scenario.overall_goals_vi.map((goal, idx) => (
                            <li key={idx}>{goal}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {exercise.source_text && (
                  <div className="space-y-1.5 rounded-2xl border border-border/60 bg-surface-subtle/60 p-4">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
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
                  <div className="rounded-2xl border border-border/70 bg-surface-subtle/60 p-4">
                    <span className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
                      {vi ? 'Đề bài' : 'Prompt'}
                    </span>
                    {exercise.prompt_text_en && (
                      <p className="whitespace-pre-wrap text-sm sm:text-[15px] font-medium leading-relaxed text-text-primary">
                        {exercise.prompt_text_en}
                      </p>
                    )}
                    {vi && exercise.prompt_text_vi && (
                      <p className="mt-2.5 whitespace-pre-wrap border-t border-border/60 pt-2.5 text-xs sm:text-[13px] leading-relaxed text-text-secondary">
                        {exercise.prompt_text_vi}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </details>
          )}

          {!isDialogue && (
            <section className="space-y-4 rounded-3xl border border-border/80 bg-surface p-5 shadow-xs sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Headphones size={16} />
                  </div>
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-text-primary">
                    {vi ? 'Bài nói & Bản gỡ băng của bạn' : 'Your Recording & Transcript'}
                  </h2>
                </div>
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
                        <span>{vi ? 'Đã chép' : 'Copied'}</span>
                      </>
                    ) : (
                      <>
                        <Copy size={13} className="mr-1" />
                        <span>{vi ? 'Sao chép' : 'Copy'}</span>
                      </>
                    )}
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-surface-subtle/70 p-3.5">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-10 w-10 shrink-0 rounded-full bg-surface shadow-xs transition hover:bg-primary hover:text-white cursor-pointer"
                  onClick={handlePlayAudio}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
                </Button>
                <div className="flex-1">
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
                <span className="shrink-0 text-xs font-semibold text-text-secondary tabular-nums">
                  {formatTime(playbackPosition)} / {formatTime(effectiveDuration)}
                </span>
              </div>

              <div className="select-text text-[15px] leading-[1.85] text-text-primary">
                {transcriptText ? (
                  <p className="whitespace-pre-wrap">{transcriptText}</p>
                ) : (
                  <p className="text-sm italic text-text-tertiary">
                    {vi
                      ? 'Không ghi nhận được lời nói trong bản thu.'
                      : 'No speech transcript captured.'}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs text-text-secondary">
                <div className="flex flex-wrap items-center gap-4">
                  <span>
                    {vi ? 'Thời lượng:' : 'Duration:'}{' '}
                    <strong className="text-text-primary tabular-nums">
                      {formatTime(effectiveDuration)}
                    </strong>
                  </span>
                  <span>
                    {vi ? 'Số từ:' : 'Words:'}{' '}
                    <strong className="text-text-primary tabular-nums">{wordCount}</strong>
                  </span>
                </div>
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                  {vi ? 'Đã lưu bản ghi âm' : 'Recording saved'}
                </span>
              </div>
            </section>
          )}

          {isDialogue && (
            <SpeakingResultDialogueTurns
              submission={submission}
              exercise={exercise}
              vi={vi}
              playingTurnKey={playingTurnKey}
              onPlayTurnAudio={handlePlayTurnAudio}
              onPlayTurnBotModel={handlePlayTurnBotModel}
            />
          )}

          <section className="space-y-3 rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/6 via-surface to-surface p-5 shadow-xs sm:p-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Sparkles size={16} />
              </div>
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-primary">
                {vi ? 'Nhận xét tổng thể từ AI' : 'Overall AI Feedback'}
              </h2>
            </div>
            <div className="whitespace-pre-wrap rounded-2xl border border-border/70 bg-surface p-4 text-sm leading-relaxed text-text-primary">
              {evaluation?.overall_feedback || evaluation?.detailed_feedback ? (
                evaluation.overall_feedback || evaluation.detailed_feedback
              ) : (
                <span className="italic text-text-tertiary">
                  {vi
                    ? 'Chưa có nhận xét tổng thể cho lượt này.'
                    : 'Overall feedback unavailable.'}
                </span>
              )}
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-5">
          <div className="grid grid-cols-2 rounded-2xl border border-border/80 bg-surface-subtle/80 p-1.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setRightTab('assessment')}
              className={`rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all cursor-pointer ${
                rightTab === 'assessment'
                  ? 'bg-surface text-primary shadow-xs ring-1 ring-border/70'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {vi
                ? `Sửa lỗi & Luyện tập (${learningIssuesCount})`
                : `Fixes & Practice (${learningIssuesCount})`}
            </button>
            <button
              type="button"
              onClick={() => setRightTab('criteria')}
              className={`rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all cursor-pointer ${
                rightTab === 'criteria'
                  ? 'bg-surface text-primary shadow-xs ring-1 ring-border/70'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {vi ? 'Phân tích & Định hướng' : 'Analysis & Insights'}
            </button>
          </div>

          {rightTab === 'assessment' ? (
            <div className="space-y-5">
              {activeAssessment && (
                <WritingTaskAssessmentView
                  skill="SPEAKING"
                  assessment={activeAssessment}
                  policy={
                    reviewState.query.data?.review?.teacher_grading?.score_policy ||
                    evaluation?.score_policy
                  }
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
                    <SpeakingLegacyAnalysisItem
                      icon={Target}
                      title={vi ? 'Phân tích phát âm' : 'Pronunciation Analysis'}
                      score={evaluation.pronunciation_analysis.score}
                      issues={evaluation.pronunciation_analysis.issues}
                      suggestions={evaluation.pronunciation_analysis.suggestions}
                      scoreBg={getScoreBg}
                      isVietnamese={vi}
                    />
                  )}
                  {evaluation?.fluency_analysis && (
                    <SpeakingLegacyAnalysisItem
                      icon={Activity}
                      title={vi ? 'Phân tích lưu loát' : 'Fluency Analysis'}
                      score={evaluation.fluency_analysis.score}
                      issues={evaluation.fluency_analysis.issues}
                      suggestions={evaluation.fluency_analysis.suggestions}
                      scoreBg={getScoreBg}
                      isVietnamese={vi}
                    />
                  )}
                  {evaluation?.grammar_analysis && (
                    <SpeakingLegacyAnalysisItem
                      icon={FileText}
                      title={vi ? 'Phân tích ngữ pháp' : 'Grammar Analysis'}
                      score={evaluation.grammar_analysis.score}
                      issues={evaluation.grammar_analysis.issues}
                      suggestions={evaluation.grammar_analysis.suggestions}
                      scoreBg={getScoreBg}
                      isVietnamese={vi}
                    />
                  )}
                  {evaluation?.vocabulary_analysis && (
                    <SpeakingLegacyAnalysisItem
                      icon={BookOpen}
                      title={vi ? 'Phân tích từ vựng' : 'Vocabulary Analysis'}
                      score={evaluation.vocabulary_analysis.score}
                      issues={evaluation.vocabulary_analysis.issues}
                      suggestions={evaluation.vocabulary_analysis.suggestions}
                      scoreBg={getScoreBg}
                      isVietnamese={vi}
                    />
                  )}
                </div>
              ) : (
                <div className="space-y-1.5 rounded-3xl border border-border/80 bg-surface p-6 text-center shadow-xs">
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
            <SpeakingCriteriaBreakdownPanel
              submission={submission}
              toScore100={toScore100}
              vi={vi}
              insightGroups={insightGroups}
            />
          )}
        </div>
      </div>
    </main>
  )
}
