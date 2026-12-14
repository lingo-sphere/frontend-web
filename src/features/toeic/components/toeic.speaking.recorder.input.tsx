// Giao diện ghi âm bài nói TOEIC Speaking chuẩn ETS với đếm ngược chuẩn bị, đếm ngược trả lời và sóng âm trực quan.

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Mic,
  Square,
  RotateCcw,
  CheckCircle2,
  Clock,
  Volume2,
  Loader2,
  AlertCircle,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/button'
import { CustomAudioPlayer } from '@/components/custom.audio.player'
import { useSpeakingRecorder } from '@/features/practice/hooks/use.speaking.recorder'

type SpeakingTimerPhase = 'PREP' | 'READY' | 'RECORDING' | 'RECORDED'
const isRecordedAnswer = (value?: string) => Boolean(value && (/^data:audio\//i.test(value) || value.startsWith('blob:') || /(?:^|\/)users\/[\w-]+\/speaking\/(?:recordings\/.+\/exam\/|exam\/)/.test(value)))

interface ToeicSpeakingRecorderInputProps {
  questionId?: string
  prepTimeSeconds?: number
  responseTimeSeconds?: number
  selectedOption?: string
  isSubmitted: boolean
  isVietnamese: boolean
  onSelectAnswer: (answer: string) => void
}

export function ToeicSpeakingRecorderInput({
  questionId,
  prepTimeSeconds,
  responseTimeSeconds,
  selectedOption,
  isSubmitted,
  isVietnamese,
  onSelectAnswer,
}: ToeicSpeakingRecorderInputProps) {
  const {
    isRecording,
    recordingSeconds,
    recordedBlob,
    recordedUrl,
    micVolume,
    startRecording,
    stopRecording,
    resetRecording,
  } = useSpeakingRecorder()

  const totalPrepSeconds = prepTimeSeconds && prepTimeSeconds > 0 ? prepTimeSeconds : 45
  const maxSpeakingTime = responseTimeSeconds && responseTimeSeconds > 0 ? responseTimeSeconds : 60
  const hasRecordedAudio = Boolean(recordedUrl || isRecordedAnswer(selectedOption))

  const [prepRemaining, setPrepRemaining] = useState<number>(() =>
    hasRecordedAudio || isSubmitted ? 0 : totalPrepSeconds
  )
  const [prepExpired, setPrepExpired] = useState(false)
  const [skipPrep, setSkipPrep] = useState(false)
  const [isRequestingMic, setIsRequestingMic] = useState(false)
  const [responseRemaining, setResponseRemaining] = useState<number>(maxSpeakingTime)

  const onSelectAnswerRef = useRef(onSelectAnswer)
  const startRecordingRef = useRef(startRecording)
  const stopRecordingRef = useRef(stopRecording)
  const resetRecordingRef = useRef(resetRecording)
  const handleStartRecordingRef = useRef<() => Promise<void>>(async () => {})
  const emittedBlobRef = useRef<Blob | null>(null)
  const prevQuestionIdRef = useRef(questionId)
  const mountedRef = useRef(true)
  const isRequestingMicRef = useRef(false)
  const prepDeadlineMsRef = useRef<number | null>(null)
  const responseDeadlineMsRef = useRef<number | null>(null)
  const autoStartedPrepRef = useRef(false)
  const autoStoppedRecordingRef = useRef(false)
  const isSubmittedRef = useRef(isSubmitted)

  useEffect(() => {
    isSubmittedRef.current = isSubmitted
  }, [isSubmitted])

  // Immediately stop active recording and cancel deadlines when submitted, submitting, or timed out
  useEffect(() => {
    if (!isSubmitted) return
    prepDeadlineMsRef.current = null
    responseDeadlineMsRef.current = null
    autoStartedPrepRef.current = true
    if (isRecording) {
      autoStoppedRecordingRef.current = true
      stopRecordingRef.current()
    }
  }, [isSubmitted, isRecording])

  useEffect(() => {
    onSelectAnswerRef.current = onSelectAnswer
  }, [onSelectAnswer])

  useEffect(() => {
    startRecordingRef.current = startRecording
  }, [startRecording])

  useEffect(() => {
    stopRecordingRef.current = stopRecording
  }, [stopRecording])

  useEffect(() => {
    resetRecordingRef.current = resetRecording
  }, [resetRecording])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      emittedBlobRef.current = null
      prepDeadlineMsRef.current = null
      responseDeadlineMsRef.current = null
      resetRecordingRef.current()
    }
  }, [])

  useEffect(() => {
    if (prevQuestionIdRef.current !== questionId) {
      prevQuestionIdRef.current = questionId
      emittedBlobRef.current = null
      autoStartedPrepRef.current = false
      autoStoppedRecordingRef.current = false
      prepDeadlineMsRef.current = null
      responseDeadlineMsRef.current = null
      resetRecordingRef.current()
      setPrepExpired(false)
      setSkipPrep(false)
      setIsRequestingMic(false)
      isRequestingMicRef.current = false
      const alreadyHasAudio = Boolean(isRecordedAnswer(selectedOption))
      setPrepRemaining(alreadyHasAudio || isSubmitted ? 0 : totalPrepSeconds)
      setResponseRemaining(maxSpeakingTime)
    }
  }, [questionId, selectedOption, isSubmitted, totalPrepSeconds, maxSpeakingTime])

  const handleStartRecording = useCallback(async () => {
    if (isSubmitted || isRecording || isRequestingMicRef.current) return
    prepDeadlineMsRef.current = null
    setSkipPrep(true)
    setPrepRemaining(0)
    isRequestingMicRef.current = true
    setIsRequestingMic(true)
    try {
      await startRecordingRef.current()
      if (isSubmittedRef.current) {
        stopRecordingRef.current()
      }
    } catch {
      // Fallback cleanly to READY state when microphone permission/autoplay fails.
    } finally {
      isRequestingMicRef.current = false
      if (mountedRef.current) {
        setIsRequestingMic(false)
      }
    }
  }, [isSubmitted, isRecording])

  useEffect(() => {
    handleStartRecordingRef.current = handleStartRecording
  }, [handleStartRecording])

  const phase: SpeakingTimerPhase = isSubmitted
    ? hasRecordedAudio
      ? 'RECORDED'
      : 'READY'
    : isRecording
      ? 'RECORDING'
      : hasRecordedAudio
        ? 'RECORDED'
        : !skipPrep && !prepExpired && prepRemaining > 0
          ? 'PREP'
          : 'READY'

  // Wall-clock anchored ETS preparation countdown (250ms tick + focus/visibility resync)
  useEffect(() => {
    if (phase !== 'PREP') {
      prepDeadlineMsRef.current = null
      return
    }

    prepDeadlineMsRef.current = Date.now() + totalPrepSeconds * 1000
    setPrepRemaining(totalPrepSeconds)

    const syncPrepCountdown = () => {
      const deadline = prepDeadlineMsRef.current
      if (!deadline) return
      const rem = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setPrepRemaining((prev) => (prev === rem ? prev : rem))

      if (rem === 0 && !autoStartedPrepRef.current) {
        autoStartedPrepRef.current = true
        prepDeadlineMsRef.current = null
        setPrepExpired(true)
        void handleStartRecordingRef.current()
      }
    }

    syncPrepCountdown()
    const intervalId = setInterval(syncPrepCountdown, 250)

    const handleVisibilityOrFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      syncPrepCountdown()
    }

    window.addEventListener('focus', handleVisibilityOrFocus)
    document.addEventListener('visibilitychange', handleVisibilityOrFocus)

    return () => {
      clearInterval(intervalId)
      window.removeEventListener('focus', handleVisibilityOrFocus)
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus)
    }
  }, [phase, totalPrepSeconds])

  // Wall-clock anchored ETS response countdown during live recording
  useEffect(() => {
    if (!isRecording || isSubmitted) {
      responseDeadlineMsRef.current = null
      autoStoppedRecordingRef.current = false
      setResponseRemaining(maxSpeakingTime)
      return
    }

    responseDeadlineMsRef.current = Date.now() + maxSpeakingTime * 1000
    autoStoppedRecordingRef.current = false
    setResponseRemaining(maxSpeakingTime)

    const syncResponseCountdown = () => {
      const deadline = responseDeadlineMsRef.current
      if (!deadline) return
      const rem = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setResponseRemaining((prev) => (prev === rem ? prev : rem))

      if (rem === 0 && !autoStoppedRecordingRef.current) {
        autoStoppedRecordingRef.current = true
        stopRecordingRef.current()
      }
    }

    syncResponseCountdown()
    const intervalId = setInterval(syncResponseCountdown, 250)

    const handleVisibilityOrFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      syncResponseCountdown()
    }

    window.addEventListener('focus', handleVisibilityOrFocus)
    document.addEventListener('visibilitychange', handleVisibilityOrFocus)

    return () => {
      clearInterval(intervalId)
      window.removeEventListener('focus', handleVisibilityOrFocus)
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus)
    }
  }, [isRecording, isSubmitted, maxSpeakingTime])

  // Secondary safeguard tied to recorder elapsed counter
  useEffect(() => {
    if (isRecording && recordingSeconds >= maxSpeakingTime && !autoStoppedRecordingRef.current) {
      autoStoppedRecordingRef.current = true
      stopRecording()
    }
  }, [isRecording, recordingSeconds, maxSpeakingTime, stopRecording])

  useEffect(() => {
    if (!recordedBlob) {
      emittedBlobRef.current = null
      return
    }
    if (emittedBlobRef.current === recordedBlob) return

    let cancelled = false
    const reader = new FileReader()
    reader.onloadend = () => {
      if (!cancelled && typeof reader.result === 'string') {
        emittedBlobRef.current = recordedBlob
        onSelectAnswerRef.current(reader.result)
      }
    }
    reader.readAsDataURL(recordedBlob)

    return () => {
      cancelled = true
      if (reader.readyState === FileReader.LOADING) {
        try {
          reader.abort()
        } catch {}
      }
    }
  }, [recordedBlob])

  const handleDiscard = useCallback(() => {
    if (isSubmitted) return
    emittedBlobRef.current = null
    prepDeadlineMsRef.current = null
    responseDeadlineMsRef.current = null
    autoStoppedRecordingRef.current = false
    resetRecording()
    onSelectAnswer('')
    setSkipPrep(true)
    setPrepExpired(false)
    setPrepRemaining(0)
    setResponseRemaining(maxSpeakingTime)
  }, [isSubmitted, resetRecording, onSelectAnswer, maxSpeakingTime])

  const handleReRecord = useCallback(async () => {
    if (isSubmitted || isRecording || isRequestingMicRef.current) return
    emittedBlobRef.current = null
    prepDeadlineMsRef.current = null
    responseDeadlineMsRef.current = null
    autoStoppedRecordingRef.current = false
    resetRecording()
    onSelectAnswer('')
    setSkipPrep(true)
    setPrepExpired(false)
    setPrepRemaining(0)
    setResponseRemaining(maxSpeakingTime)
    isRequestingMicRef.current = true
    setIsRequestingMic(true)
    try {
      await startRecordingRef.current()
      if (isSubmittedRef.current) {
        stopRecordingRef.current()
      }
    } catch {
      // Fallback cleanly to READY state when microphone permission fails.
    } finally {
      isRequestingMicRef.current = false
      if (mountedRef.current) {
        setIsRequestingMic(false)
      }
    }
  }, [isSubmitted, isRecording, resetRecording, onSelectAnswer, maxSpeakingTime])

  const formatTime = (secs: number) => {
    const safe = Math.max(0, Math.floor(secs))
    const mins = Math.floor(safe / 60)
    const rem = safe % 60
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`
  }

  const waveformHeights = [18, 32, 52, 74, 92, 64, 86, 100, 78, 96, 68, 48, 82, 58, 38, 22]
  const prepProgressPercent =
    totalPrepSeconds > 0 ? Math.min(100, Math.max(0, (prepRemaining / totalPrepSeconds) * 100)) : 0
  const responseProgressPercent =
    maxSpeakingTime > 0
      ? Math.min(100, Math.max(0, (responseRemaining / maxSpeakingTime) * 100))
      : 0
  const isResponseUrgent = responseRemaining <= 10
  const isResponseWarning = responseRemaining > 10 && responseRemaining <= 15

  return (
    <div className="mt-4 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div
          className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs transition-colors ${
            phase === 'PREP'
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-900 dark:text-amber-200 ring-1 ring-amber-500/20'
              : 'bg-amber-500/10 border-amber-500/20 text-amber-800 dark:text-amber-300'
          }`}
        >
          <div className="flex items-center gap-2">
            <Clock size={15} className="shrink-0 text-amber-600 dark:text-amber-400" />
            <span className="font-semibold">
              {isVietnamese ? 'Thời gian chuẩn bị:' : 'Preparation Time:'}{' '}
              <span className="font-bold tabular-nums">{totalPrepSeconds}s</span>
            </span>
          </div>
          {phase === 'PREP' && (
            <span className="font-mono font-extrabold tabular-nums text-amber-700 dark:text-amber-300">
              {formatTime(prepRemaining)}
            </span>
          )}
        </div>

        <div
          className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs transition-colors ${
            phase === 'RECORDING'
              ? isResponseUrgent
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-800 dark:text-rose-200 ring-1 ring-rose-500/25'
                : 'bg-indigo-500/15 border-indigo-500/40 text-indigo-900 dark:text-indigo-200 ring-1 ring-indigo-500/20'
              : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-800 dark:text-indigo-300'
          }`}
        >
          <div className="flex items-center gap-2">
            <Volume2 size={15} className="shrink-0 text-indigo-600 dark:text-indigo-400" />
            <span className="font-semibold">
              {isVietnamese ? 'Thời gian trả lời tối đa:' : 'Max Response Time:'}{' '}
              <span className="font-bold tabular-nums">{maxSpeakingTime}s</span>
            </span>
          </div>
          {phase === 'RECORDING' && (
            <span
              className={`font-mono font-extrabold tabular-nums ${
                isResponseUrgent
                  ? 'text-rose-600 dark:text-rose-400 animate-pulse'
                  : isResponseWarning
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-indigo-700 dark:text-indigo-300'
              }`}
            >
              {formatTime(responseRemaining)}
            </span>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface shadow-xs overflow-hidden">
        {phase === 'RECORDING' ? (
          <div className="relative p-6 sm:p-7 bg-gradient-to-br from-neutral-900 via-neutral-950 to-neutral-900 text-white overflow-hidden">
            <div
              className={`absolute -top-16 left-1/2 -translate-x-1/2 w-80 h-32 rounded-full blur-3xl pointer-events-none ${
                isResponseUrgent ? 'bg-red-500/35' : isResponseWarning ? 'bg-amber-500/25' : 'bg-red-500/20'
              }`}
            />

            <div className="relative z-10 flex flex-col items-center gap-5">
              <div className="w-full flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-bold tracking-wider">
                  <span className="h-2 w-2 rounded-full bg-red-500 animate-ping inline-block" />
                  <span>{isVietnamese ? 'REC • ĐANG THU ÂM' : 'REC • RECORDING'}</span>
                </div>

                <div
                  className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-bold tabular-nums ${
                    isResponseUrgent
                      ? 'border-red-500/50 bg-red-500/20 text-red-300 animate-pulse'
                      : isResponseWarning
                        ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                        : 'border-neutral-700 bg-neutral-900/80 text-white'
                  }`}
                >
                  <Clock size={14} />
                  <span>
                    {isVietnamese ? 'Thời gian trả lời còn lại:' : 'Response time remaining:'}{' '}
                    <span className="font-mono text-sm sm:text-base font-extrabold tabular-nums">
                      {formatTime(responseRemaining)}
                    </span>
                  </span>
                </div>
              </div>

              <div className="w-full flex items-center justify-center gap-1.5 sm:gap-2 h-16 my-1 px-2">
                {waveformHeights.map((base, idx) => {
                  const dynamicHeight = Math.max(
                    15,
                    Math.min(100, Math.round(base * 0.35 + (micVolume / 100) * base * 0.8))
                  )
                  return (
                    <span
                      key={idx}
                      style={{ height: `${dynamicHeight}%` }}
                      className="w-1.5 sm:w-2 rounded-full bg-gradient-to-t from-red-500 via-amber-400 to-amber-200 transition-all duration-75 ease-out shadow-[0_0_8px_rgba(239,68,68,0.4)]"
                    />
                  )
                })}
              </div>

              <div className="w-full space-y-1.5">
                <div className="w-full h-2 bg-neutral-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      isResponseUrgent
                        ? 'bg-red-500'
                        : isResponseWarning
                          ? 'bg-amber-400'
                          : 'bg-gradient-to-r from-indigo-400 to-emerald-400'
                    }`}
                    style={{ width: `${responseProgressPercent}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-neutral-400 font-mono tabular-nums">
                  <span>
                    {isVietnamese ? 'Đã ghi:' : 'Elapsed:'} {formatTime(Math.max(0, maxSpeakingTime - responseRemaining))}
                  </span>
                  <span>
                    {isVietnamese ? 'Tự động lưu tại 00:00' : 'Auto-saves at 00:00'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 w-full pt-1">
                <Button
                  type="button"
                  onClick={stopRecording}
                  className="h-11 px-6 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold gap-2 text-xs shadow-lg shadow-red-600/30 transition-all hover:scale-105 active:scale-95 cursor-pointer border-0"
                >
                  <Square size={14} className="fill-white" />
                  {isVietnamese ? 'Dừng & Lưu bản thu âm' : 'Stop & Save Recording'}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleDiscard}
                  className="h-11 px-4 rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800/80 font-medium text-xs gap-1.5 cursor-pointer transition-colors"
                >
                  <RotateCcw size={13} />
                  {isVietnamese ? 'Hủy bản ghi' : 'Discard'}
                </Button>
              </div>
            </div>
          </div>
        ) : phase === 'RECORDED' ? (
          <div className="p-5 sm:p-6 space-y-4 bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-700 dark:text-indigo-400 text-xs font-bold">
                <CheckCircle2 size={14} />
                {isVietnamese ? 'Bản thu âm đã sẵn sàng' : 'Audio recording ready'}
              </span>

              {!isSubmitted && (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isRequestingMic}
                    onClick={() => void handleReRecord()}
                    className="gap-1.5 text-xs text-text-secondary hover:text-primary hover:border-primary/40 cursor-pointer rounded-lg"
                  >
                    {isRequestingMic ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <RotateCcw size={13} />
                    )}
                    {isVietnamese ? 'Thu âm lại' : 'Re-record'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isRequestingMic}
                    onClick={handleDiscard}
                    title={isVietnamese ? 'Xóa bản thu âm' : 'Delete recording'}
                    aria-label={isVietnamese ? 'Xóa bản thu âm' : 'Delete recording'}
                    className="gap-1 text-xs text-text-tertiary hover:text-destructive hover:bg-destructive/10 cursor-pointer rounded-lg px-2.5"
                  >
                    <Trash2 size={13} />
                    <span>{isVietnamese ? 'Xóa' : 'Delete'}</span>
                  </Button>
                </div>
              )}
            </div>

            <CustomAudioPlayer
              src={recordedUrl || selectedOption}
              title={isVietnamese ? 'Nghe lại bản thu âm của bạn' : 'Review your recording'}
            />
          </div>
        ) : phase === 'PREP' ? (
          <div className="p-6 sm:p-7 space-y-5 bg-amber-500/[0.04] dark:bg-amber-500/[0.06]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-300">
                <Clock size={14} className="animate-pulse" />
                <span>
                  {isVietnamese ? 'GIAI ĐOẠN CHUẨN BỊ (ETS PREP)' : 'PREPARATION TIME (ETS)'}
                </span>
              </div>

              <div className="font-mono text-2xl sm:text-3xl font-black tabular-nums text-amber-700 dark:text-amber-300">
                {formatTime(prepRemaining)}
              </div>
            </div>

            <div className="w-full h-2 rounded-full bg-amber-500/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-amber-500 transition-all duration-200"
                style={{ width: `${prepProgressPercent}%` }}
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1 max-w-md">
                <h4 className="text-sm font-bold text-text-primary">
                  {isVietnamese
                    ? 'Đọc kỹ đề bài và sắp xếp ý trả lời'
                    : 'Read the prompt and plan your response'}
                </h4>
                <p className="text-xs text-text-secondary leading-relaxed">
                  {isVietnamese
                    ? `Hệ thống sẽ tự động mở micro thu âm khi hết ${totalPrepSeconds} giây chuẩn bị, hoặc bạn có thể bắt đầu nói ngay bây giờ.`
                    : `Recording will start automatically when the ${totalPrepSeconds}s prep ends, or you can begin speaking immediately.`}
                </p>
              </div>

              <Button
                type="button"
                disabled={isSubmitted || isRequestingMic}
                onClick={() => void handleStartRecording()}
                className="h-11 px-6 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold gap-2 text-xs shadow-md shadow-amber-600/20 transition-all hover:scale-[1.02] active:scale-95 cursor-pointer shrink-0"
              >
                <Mic size={15} />
                {isVietnamese ? 'Bắt đầu nói ngay' : 'Start Speaking Now'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="p-7 sm:p-8 flex flex-col items-center justify-center text-center gap-4 bg-surface">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-2xl border shadow-xs ${
                prepExpired && !isSubmitted
                  ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 animate-pulse'
                  : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
              }`}
            >
              {isRequestingMic ? (
                <Loader2 size={26} className="animate-spin" />
              ) : prepExpired && !isSubmitted ? (
                <AlertCircle size={28} />
              ) : (
                <Mic size={28} />
              )}
            </div>

            <div className="space-y-1 max-w-md">
              <h4 className="text-sm font-bold text-text-primary">
                {isRequestingMic
                  ? isVietnamese
                    ? 'Đang kết nối micro...'
                    : 'Connecting microphone...'
                  : prepExpired && !isSubmitted
                    ? isVietnamese
                      ? 'Đã hết thời gian chuẩn bị'
                      : 'Preparation time has ended'
                    : isVietnamese
                      ? 'Sẵn sàng ghi âm câu trả lời'
                      : 'Ready to record your answer'}
              </h4>
              <p className="text-xs text-text-tertiary">
                {isRequestingMic
                  ? isVietnamese
                    ? 'Vui lòng cho phép trình duyệt sử dụng micro để bắt đầu ghi âm.'
                    : 'Please allow microphone access in your browser to begin recording.'
                  : prepExpired && !isSubmitted
                    ? isVietnamese
                      ? `Trình duyệt yêu cầu thao tác trực tiếp để mở micro. Nhấn nút bên dưới để ghi âm ngay (tối đa ${maxSpeakingTime} giây).`
                      : `Browser requires direct interaction to activate the mic. Tap below to start recording (max ${maxSpeakingTime}s).`
                    : isVietnamese
                      ? `Nhấn nút bên dưới để bắt đầu nói. Thời gian trả lời tối đa ${maxSpeakingTime} giây.`
                      : `Tap the button below to start speaking. Max response time is ${maxSpeakingTime} seconds.`}
              </p>
            </div>

            <Button
              type="button"
              disabled={isSubmitted || isRequestingMic}
              onClick={() => void handleStartRecording()}
              className={`h-11 px-6 rounded-xl text-white font-bold gap-2 text-xs shadow-md transition-all hover:scale-105 active:scale-95 cursor-pointer ${
                prepExpired && !isSubmitted
                  ? 'bg-rose-600 hover:bg-rose-700 animate-pulse shadow-rose-600/25'
                  : 'bg-amber-600 hover:bg-amber-700'
              }`}
            >
              {isRequestingMic ? <Loader2 size={15} className="animate-spin" /> : <Mic size={15} />}
              {isRequestingMic
                ? isVietnamese
                  ? 'Đang mở micro...'
                  : 'Starting mic...'
                : prepExpired && !isSubmitted
                  ? isVietnamese
                    ? 'Hết giờ chuẩn bị — Bấm để ghi âm ngay'
                    : 'Prep time up — Tap to record now'
                  : isVietnamese
                    ? 'Bắt đầu thu âm bài nói'
                    : 'Start Voice Recording'}
            </Button>
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-bold text-text-secondary">
          {isVietnamese ? 'Dàn ý hoặc ghi chú bài nói (tùy chọn):' : 'Speaking outline or notes (optional):'}
        </label>
        <textarea
          value={isRecordedAnswer(selectedOption) ? '' : selectedOption || ''}
          onChange={(e) => onSelectAnswer(e.target.value)}
          disabled={isSubmitted || hasRecordedAudio}
          rows={3}
          placeholder={
            hasRecordedAudio
              ? (isVietnamese ? 'Đã lưu tệp ghi âm giọng nói thành công.' : 'Voice recording saved.')
              : (isVietnamese
                  ? 'Ghi chú dàn ý hoặc các ý tưởng câu trả lời của bạn tại đây...'
                  : 'Enter your speaking outline or response notes here...')
          }
          className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-text-primary placeholder:text-text-tertiary focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/40 transition-colors resize-y leading-relaxed disabled:opacity-80 disabled:bg-surface-subtle"
        />
      </div>
    </div>
  )
}
