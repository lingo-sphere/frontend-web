import { PracticeKeyboard } from '@/features/practice/components/practice.keyboard'
import { resolveSpeakingPolicy, saveSpeakingTimeModePreference } from '@/features/practice/lib/speaking-policy'
import { useSpeakingSession, type RecordingSubmission } from '@/features/practice/hooks/use.speaking.session'
/**
 * @file speaking.workspace.tsx
 * @description Component điều phối toàn diện phiên làm bài thi Speaking và chấm điểm trực tiếp
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react'
import type { SpeakingExercise, RecordingState, SpeakingExerciseType, DialogueTurnAttemptResult } from '@/features/practice/types/speaking'
import { toast } from '@/store/toast.store'
import { SpeakingPromptCard } from '@/features/practice/components/speaking.prompt.card'
import { SpeakingAudioTipsCard } from '@/features/practice/components/speaking.audio.tips'
import { SpeakingRecorderPanel } from '@/features/practice/components/speaking.recorder.panel'
import { SpeakingDialogueWorkspace } from '@/features/practice/components/speaking.dialogue.workspace'
import { PracticeExitConfirmModal } from '@/features/practice/components/practice.exit-confirm.modal'
import { runBypassingNavigationGuard, useNavigationGuard } from '@/lib/navigation.guard'

interface SpeakingWorkspaceProps {
  exercise: SpeakingExercise
  initialTier?: 'EASY' | 'MEDIUM' | 'HARD'
  recordingState: RecordingState
  onUpdateRecording: (
    state: RecordingState | ((prev: RecordingState) => RecordingState)
  ) => void
  onSubmit: (
    transcription: string,
    duration: number,
    audioBlob?: Blob,
    difficultyChosen?: 'EASY' | 'MEDIUM' | 'HARD',
    dialogueTurnsResults?: DialogueTurnAttemptResult[],
    recordingSubmission?: RecordingSubmission
  ) => void
  onBack: () => void
  onBackgroundExit?: () => void
  isSubmitting?: boolean
  gradingProgress?: { completed: number; pending: number }
}

interface ISpeechRecognitionResult {
  [index: number]: { transcript: string }
  length: number
}

interface ISpeechRecognitionEvent {
  results: {
    [index: number]: ISpeechRecognitionResult
    length: number
  }
}

interface ISpeechRecognitionInstance {
  continuous?: boolean
  interimResults?: boolean
  lang: string
  onresult: ((event: ISpeechRecognitionEvent) => void) | null
  onerror?: (() => void) | null
  start: () => void
  stop?: () => void
}

interface SpeechRecognitionConstructor {
  new (): ISpeechRecognitionInstance
}

export function SpeakingWorkspace({
  exercise,
  initialTier,
  recordingState,
  onUpdateRecording,
  onSubmit,
  onBack,
  onBackgroundExit,
  isSubmitting = false,
  gradingProgress,
}: SpeakingWorkspaceProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language.toLowerCase().startsWith('vi')

  if (exercise.exercise_type === 'SHORT_DIALOGUE' && exercise.dialogue_scenario) {
    return (
      <SpeakingDialogueWorkspace
        key={exercise.id}
        exercise={exercise}
        initialTier={initialTier}
        isVietnamese={isVietnamese}
        onBack={onBack}
        onBackgroundExit={onBackgroundExit}
        onSubmit={onSubmit}
        isSubmitting={isSubmitting}
        gradingProgress={gradingProgress}
      />
    )
  }

  return (
    <SpeakingMonologueWorkspace
      key={exercise.id}
      exercise={exercise}
      initialTier={initialTier}
      recordingState={recordingState}
      onUpdateRecording={onUpdateRecording}
      onSubmit={onSubmit}
      onBack={onBack}
      onBackgroundExit={onBackgroundExit}
      isSubmitting={isSubmitting}
      gradingProgress={gradingProgress}
    />
  )
}

function SpeakingMonologueWorkspace({ exercise, initialTier, recordingState, onUpdateRecording, onSubmit, onBack, onBackgroundExit, isSubmitting, gradingProgress }: SpeakingWorkspaceProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language.toLowerCase().startsWith('vi')
  const [selectedTier, setSelectedTier] = useState<'EASY' | 'MEDIUM' | 'HARD'>(initialTier || exercise.difficulty_level || 'MEDIUM')
  const session = useSpeakingSession(exercise, selectedTier)
  const reserveTake = session.reserve
  const getPolicy = session.getPolicy
  const policy = session.policy ?? resolveSpeakingPolicy(exercise, selectedTier)
  const submissionRef = useRef<RecordingSubmission | undefined>(undefined)
  const startingRef = useRef(false)
  const cancelledRecordingRef = useRef(false)
  const mountedRef = useRef(true)
  const streamRef = useRef<MediaStream | null>(null)
  const localUrlRef = useRef<string | null>(null)
  const [showExitConfirm, setShowExitConfirm] = useState(false)

  const [transcription, setTranscription] = useState('')
  const speechRecognitionRef = useRef<ISpeechRecognitionInstance | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const audioBlobRef = useRef<Blob | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => { mountedRef.current = true; return () => {
    mountedRef.current = false
    speechRecognitionRef.current?.stop?.()
    const recorder = mediaRecorderRef.current
    if (recorder) { recorder.onstop = null; if (recorder.state !== 'inactive') recorder.stop() }
    streamRef.current?.getTracks().forEach(track => track.stop())
    audioRef.current?.pause()
    if (localUrlRef.current) URL.revokeObjectURL(localUrlRef.current)
  } }, [])

  const {
    phase,
    preparationTimeLeft,
    speakingTimeLeft,
    duration,
    audioUrl,
    isPlaying,
  } = recordingState

  const startRecording = useCallback(async () => {
    if (startingRef.current || mediaRecorderRef.current?.state === 'recording') return
    startingRef.current = true
    cancelledRecordingRef.current = false
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })

      streamRef.current = stream
      if (!mountedRef.current) { stream.getTracks().forEach(track => track.stop()); return }
      await session.ensure()
      if (!mountedRef.current) { stream.getTracks().forEach(track => track.stop()); return }
      const audioTrack = stream.getAudioTracks()[0]
      if (audioTrack) {
        audioTrack.enabled = true
      }

      const mimeType =
        [
          'audio/webm;codecs=opus',
          'audio/webm',
          'audio/ogg;codecs=opus',
          'audio/mp4',
          'audio/aac',
        ].find((type) => MediaRecorder.isTypeSupported(type)) || ''

      const mediaRecorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined
      )
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop())
        if (cancelledRecordingRef.current) {
          audioChunksRef.current = []
          return
        }
        try {
          submissionRef.current = await reserveTake()
        } catch (err) {
          onUpdateRecording((prev: RecordingState) => ({
            ...prev,
            phase: audioBlobRef.current && localUrlRef.current ? 'reviewing' : 'idle',
          }))
          toast.error(
            isVietnamese
              ? (err instanceof Error ? err.message : 'Không thể ghi nhận lượt thu âm.')
              : 'Could not reserve recording take.',
          )
          return
        }
        const finalMime = mediaRecorder.mimeType || mimeType || 'audio/webm'
        const audioBlob = new Blob(audioChunksRef.current, { type: finalMime })
        audioBlobRef.current = audioBlob
        if (localUrlRef.current) URL.revokeObjectURL(localUrlRef.current)
        const url = URL.createObjectURL(audioBlob)
        localUrlRef.current = url
        onUpdateRecording((prev: RecordingState) => ({
          ...prev,
          audioUrl: url,
          phase: 'reviewing',
        }))
      }

      const win = typeof window !== 'undefined' ? (window as unknown as { SpeechRecognition?: SpeechRecognitionConstructor; webkitSpeechRecognition?: SpeechRecognitionConstructor }) : {}
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition
      if (SpeechRec) {
        try {
          const recognition = new SpeechRec()
          recognition.continuous = true
          recognition.interimResults = true
          recognition.lang = 'en-US'
          recognition.onresult = (evt: ISpeechRecognitionEvent) => {
            let text = ''
            for (let i = 0; i < evt.results.length; i++) {
              text += evt.results[i][0].transcript + ' '
            }
            setTranscription(text.trim())
          }
          recognition.start()
          speechRecognitionRef.current = recognition
        } catch {}
      }

      mediaRecorder.start(250)
      onUpdateRecording((prev: RecordingState) => ({
        ...prev,
        phase: 'recording',
        duration: 0,
        preparationTimeLeft: 0,
        speakingTimeLeft: getPolicy()?.response_time_seconds ?? policy.response_time_seconds,
      }))
    } catch (error) {
      streamRef.current?.getTracks().forEach(track => track.stop())
      onUpdateRecording(prev => ({ ...prev, phase: 'idle' }))
      toast.error(
        isVietnamese
          ? (error instanceof Error ? error.message : 'Không thể truy cập microphone hoặc đã hết lượt thu âm.')
          : 'Cannot access microphone. Please check permissions.',
        isVietnamese ? 'Microphone' : 'Microphone error'
      )
    } finally { startingRef.current = false }
  }, [onUpdateRecording, isVietnamese, session, getPolicy, policy.response_time_seconds])

  const stopRecording = useCallback(() => {
    if (speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.stop?.()
      } catch {}
      speechRecognitionRef.current = null
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        if (mediaRecorderRef.current.state === 'recording') {
          mediaRecorderRef.current.requestData()
        }
      } catch {}
      mediaRecorderRef.current.stop()
    }
  }, [])

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null

    if (phase === 'preparing') {
      interval = setInterval(() => {
        onUpdateRecording((prev: RecordingState) => {
          if (prev.preparationTimeLeft <= 1) {
            return { ...prev, preparationTimeLeft: 0 }
          }
          return { ...prev, preparationTimeLeft: prev.preparationTimeLeft - 1 }
        })
      }, 1000)
    } else if (phase === 'recording') {
      interval = setInterval(() => {
        onUpdateRecording((prev: RecordingState) => ({
          ...prev,
          speakingTimeLeft: Math.max(0, prev.speakingTimeLeft - 1),
          duration: prev.duration + 1,
        }))
      }, 1000)
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [phase, onUpdateRecording])

  useEffect(() => {
    if (phase === 'preparing' && preparationTimeLeft === 0) {
      startRecording()
    }
  }, [phase, preparationTimeLeft, startRecording])

  useEffect(() => {
    if (phase === 'recording' && speakingTimeLeft === 0) {
      stopRecording()
    }
  }, [speakingTimeLeft, phase, stopRecording])

  const getTierTimes = (tier: 'EASY' | 'MEDIUM' | 'HARD') => {
    const config = resolveSpeakingPolicy(exercise, tier)
    return { prep: config.preparation_time_seconds, speak: config.response_time_seconds }
  }

  const handleSelectTier = (tier: 'EASY' | 'MEDIUM' | 'HARD') => {
    if ((session.counts.turn_0 || 0) > 0) return
    setSelectedTier(tier)
    saveSpeakingTimeModePreference(tier)
    const { prep, speak } = getTierTimes(tier)
    onUpdateRecording((prev: RecordingState) => ({
      ...prev,
      preparationTimeLeft: prep,
      speakingTimeLeft: speak,
    }))
  }

  const handleStartPractice = () => {
    if ((session.counts.turn_0 || 0) >= policy.max_record_attempts) {
      toast.warning(
        isVietnamese
          ? 'Bạn đã dùng hết số lượt thu âm cho phiên này.'
          : 'You have used all recording takes for this session.'
      )
      return
    }
    const prep = getPolicy()?.preparation_time_seconds ?? policy.preparation_time_seconds
    const speak = getPolicy()?.response_time_seconds ?? policy.response_time_seconds
    if (prep > 0) {
      onUpdateRecording((prev: RecordingState) => ({
        ...prev,
        phase: 'preparing',
        preparationTimeLeft: prep,
        speakingTimeLeft: speak,
      }))
      return
    }
    startRecording()
  }

  const handleSkipPreparation = () => {
    if (phase === 'preparing') {
      startRecording()
    }
  }

  const handlePlayPause = () => {
    if (!audioRef.current) {
      audioRef.current = new Audio(audioUrl!)
    }

    audioRef.current.onended = () => {
      onUpdateRecording((prev: RecordingState) => ({ ...prev, isPlaying: false }))
    }

    if (isPlaying) {
      audioRef.current.pause()
      onUpdateRecording((prev: RecordingState) => ({ ...prev, isPlaying: false }))
    } else {
      if (audioRef.current.ended) {
        audioRef.current.currentTime = 0
      }
      void audioRef.current.play()
      onUpdateRecording((prev: RecordingState) => ({ ...prev, isPlaying: true }))
    }
  }

  const handleSubmit = () => {
    const userTranscription = transcription.trim()
    onSubmit(userTranscription, duration, audioBlobRef.current || undefined, selectedTier, undefined, submissionRef.current)
  }

  const handleReset = () => {
    if (phase === 'reviewing' && (session.counts.turn_0 || 0) >= policy.max_record_attempts) {
      toast.warning(
        isVietnamese
          ? 'Bạn đã dùng hết lượt thu cho phiên này. Hãy nghe lại hoặc nộp bài hiện tại.'
          : 'No takes remaining in this session. Review or submit your current recording.'
      )
      return
    }
    cancelledRecordingRef.current = true
    if (speechRecognitionRef.current) {
      try { speechRecognitionRef.current.stop?.() } catch {}
      speechRecognitionRef.current = null
    }
    if (mediaRecorderRef.current) {
      if (mediaRecorderRef.current.state !== 'inactive') {
        try { mediaRecorderRef.current.stop() } catch {}
      }
      mediaRecorderRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    audioChunksRef.current = []
    audioBlobRef.current = null
    if (localUrlRef.current) { URL.revokeObjectURL(localUrlRef.current); localUrlRef.current = null }
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    const { prep, speak } = getTierTimes(selectedTier)
    onUpdateRecording({
      phase: 'idle',
      preparationTimeLeft: prep,
      speakingTimeLeft: speak,
      duration: 0,
      audioUrl: null,
      isPlaying: false,
      playbackPosition: 0,
    })
    setTranscription('')
  }

  const pendingNavigationRef = useRef<(() => void) | null>(null)
  const hasActiveSpeakingProgress =
    phase !== 'idle' || Boolean(transcription.trim()) || Boolean(audioUrl)

  useNavigationGuard({
    active: !isSubmitting && hasActiveSpeakingProgress,
    beforeUnload: true,
    onAttemptLeave: (proceed) => {
      pendingNavigationRef.current = proceed
      setShowExitConfirm(true)
    },
  })

  const handleBackClick = () => {
    pendingNavigationRef.current = null
    // Nếu người dùng đang thu âm, đang chuẩn bị, hoặc đã có ghi âm/văn bản
    if (hasActiveSpeakingProgress) {
      setShowExitConfirm(true)
    } else {
      runBypassingNavigationGuard(onBack)
    }
  }

  const handleConfirmExit = () => {
    if (phase === 'recording') {
      handleReset()
    }
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    setShowExitConfirm(false)
    const proceed = pendingNavigationRef.current
    pendingNavigationRef.current = null
    if (proceed) {
      proceed()
    } else {
      runBypassingNavigationGuard(onBack)
    }
  }

  const handleResume = () => {
    pendingNavigationRef.current = null
    setShowExitConfirm(false)
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const typeLabels: Record<SpeakingExerciseType, string> = {
    READ_ALOUD: isVietnamese ? 'Đọc to' : 'Read Aloud',
    DESCRIBE_PICTURE: isVietnamese ? 'Mô tả tranh' : 'Describe Picture',
    SHORT_DIALOGUE: isVietnamese ? 'Hội thoại ngắn' : 'Short Dialogue',
    ANSWER_QUESTION: isVietnamese ? 'Trả lời câu hỏi' : 'Answer Question',
    OPINION_RESPONSE: isVietnamese ? 'Trình bày quan điểm' : 'Express Opinion',
    TOPIC: isVietnamese ? 'Chủ đề' : 'Topic',
    RESPOND_SITUATION: isVietnamese ? 'Phản hồi' : 'Respond',
    PRONUNCIATION: isVietnamese ? 'Phát âm' : 'Pronunciation',
    SHADOWING: isVietnamese ? 'Bắt chước' : 'Shadowing',
  }

  return (
    <PracticeKeyboard as="main" features={['record','audio','submit']} data-speaking-workspace className="flex min-h-[calc(100dvh-4rem)] flex-col bg-surface-subtle/30">
      <header className="flex shrink-0 flex-wrap items-center gap-4 border-b border-border bg-surface px-4 py-3 sm:px-6">
        <button
          type="button"
          data-practice-action="exit" onClick={handleBackClick}
          className="flex items-center gap-2 text-[14px] text-text-secondary hover:text-primary cursor-pointer"
        >
          <ArrowLeft size={18} />
          {isVietnamese ? 'Quay lại' : 'Back'}
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="break-words text-base font-semibold text-text-primary">{isVietnamese ? exercise.title_vi || exercise.title : exercise.title}</h1>
          <p className="text-xs text-text-secondary">{typeLabels[exercise.exercise_type]} · {exercise.cefr_level}</p>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 pt-4 pb-6 sm:px-6">
        <SpeakingAudioTipsCard isVietnamese={isVietnamese} compact />
        <section aria-label={isVietnamese ? 'Đề bài và hướng dẫn' : 'Task and instructions'} className="min-w-0">
          <SpeakingPromptCard
            exercise={exercise}
            isVietnamese={isVietnamese}
            typeLabels={typeLabels}
            showHints={policy.show_hints}
          />
        </section>

        <section aria-label={isVietnamese ? 'Bài nói của bạn' : 'Your recording'} className="sticky bottom-3 z-20 min-w-0 rounded-2xl shadow-[0_-6px_24px_-8px_rgba(15,23,42,0.14)]">
          <SpeakingRecorderPanel
            phase={phase}
            exercise={exercise}
            preparationTimeLeft={preparationTimeLeft}
            speakingTimeLeft={speakingTimeLeft}
            duration={duration}
            audioUrl={audioUrl}
            isPlaying={isPlaying}
            isVietnamese={isVietnamese}
            needsPreparation={policy.preparation_time_seconds > 0}
            canRetake={(session.counts.turn_0 || 0) < policy.max_record_attempts}
            takesUsed={session.counts.turn_0 || 0}
            selectedTier={selectedTier}
            onSelectTier={handleSelectTier}
            onSkipPreparation={handleSkipPreparation}
            audioRef={audioRef}
            formatTime={formatTime}
            onStartPractice={handleStartPractice}
            onStopRecording={stopRecording}
            onPlayPause={handlePlayPause}
            onReset={handleReset}
            onSubmit={handleSubmit}
            onBackgroundExit={onBackgroundExit ?? onBack}
            isSubmitting={isSubmitting}
            gradingProgress={gradingProgress}
          />

        </section>
      </div>

      {/* Modal xác nhận thoát bài tập Speaking */}
      <PracticeExitConfirmModal
        isOpen={showExitConfirm}
        onClose={handleResume}
        onConfirmExit={handleConfirmExit}
        title={isVietnamese ? 'Dừng bài luyện nói?' : 'Exit Speaking Practice?'}
        description={
          isVietnamese
            ? 'Bạn đang trong quá trình thực hiện bài nói. Nếu thoát bây giờ, bản ghi âm và tiến trình của bài này sẽ không được lưu.'
            : 'You are currently practicing speaking. If you exit now, your recording and progress will not be saved.'
        }
        savedNotice={
          isVietnamese
            ? 'Hãy hoàn thành bài nói và nhấn Nộp bài để AI chấm điểm và cập nhật tiến trình của bạn.'
            : 'Complete your recording and submit to get AI feedback and update your profile.'
        }
        confirmText={isVietnamese ? 'Thoát bài tập' : 'Exit Practice'}
        cancelText={isVietnamese ? 'Tiếp tục luyện' : 'Resume Practice'}
      />
    </PracticeKeyboard>
  )
}
