// Bảng điều khiển ghi âm, đồng hồ đếm ngược hoạt họa VoicePill và nghe lại bài nói của học viên.
import { useEffect, useState } from 'react'
import { PracticeRecordKey } from '@/features/practice/components/practice.keyboard'
import { AiGradingModal } from '@/features/practice/components/ai.grading.modal'
import { resolveSpeakingPolicy } from '@/features/practice/lib/speaking-policy'
import { Loader2, Mic, Pause, Play, RotateCcw, Square } from 'lucide-react'
import { fixInfinityDuration, useSeekableAudioSrc } from '@/utils/seekable-audio'
import { Button } from '@/components/button'
import { Card, CardContent } from '@/components/card'
import type { SpeakingExercise, RecordingPhase } from '@/features/practice/types/speaking'

interface SpeakingRecorderPanelProps {
  phase: RecordingPhase
  exercise: SpeakingExercise
  preparationTimeLeft: number
  speakingTimeLeft: number
  duration: number
  audioUrl: string | null
  isPlaying: boolean
  isVietnamese: boolean
  needsPreparation: boolean
  selectedTier: 'EASY' | 'MEDIUM' | 'HARD'
  onSelectTier: (tier: 'EASY' | 'MEDIUM' | 'HARD') => void
  onSkipPreparation: () => void
  audioRef: React.RefObject<HTMLAudioElement | null>
  formatTime: (seconds: number) => string
  onStartPractice: () => void
  onStopRecording: () => void
  onPlayPause: () => void
  onReset: () => void
  onSubmit: () => void
  onBackgroundExit?: () => void
  canRetake: boolean
  takesUsed: number
  isSubmitting?: boolean
  gradingProgress?: { completed: number; pending: number }
}

export function SpeakingRecorderPanel({
  phase,
  exercise,
  preparationTimeLeft,
  speakingTimeLeft,
  duration,
  audioUrl,
  isPlaying,
  isVietnamese,
  needsPreparation,
  selectedTier,
  onSelectTier,
  onSkipPreparation,
  audioRef,
  formatTime,
  onStartPractice,
  onStopRecording,
  onPlayPause,
  onReset,
  onSubmit,
  onBackgroundExit,
  canRetake, takesUsed,
  isSubmitting = false,
  gradingProgress,
}: SpeakingRecorderPanelProps) {
  const easyPrep = resolveSpeakingPolicy(exercise, 'EASY').preparation_time_seconds
  const medPrep = resolveSpeakingPolicy(exercise, 'MEDIUM').preparation_time_seconds
  const hardPrep = resolveSpeakingPolicy(exercise, 'HARD').preparation_time_seconds

  const easySpeak = resolveSpeakingPolicy(exercise, 'EASY').response_time_seconds
  const medSpeak = resolveSpeakingPolicy(exercise, 'MEDIUM').response_time_seconds
  const hardSpeak = resolveSpeakingPolicy(exercise, 'HARD').response_time_seconds

  const seekableAudioUrl = useSeekableAudioSrc(audioUrl)
  const [currentTime, setCurrentTime] = useState(0)
  const [playbackDuration, setPlaybackDuration] = useState(duration)

  useEffect(() => {
    setCurrentTime(0)
    setPlaybackDuration(duration)
  }, [seekableAudioUrl, duration])

  const effectiveDuration =
    playbackDuration > 0 && Number.isFinite(playbackDuration)
      ? playbackDuration
      : Math.max(duration, 0)

  return (
    <Card className="dashboard-card py-0">
      <CardContent className="p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3 text-xs">
          <ol aria-label={isVietnamese ? 'Các bước làm bài nói' : 'Speaking steps'} className="flex flex-wrap items-center gap-4">
            {(isVietnamese ? ['Thu âm', 'Nghe lại & nộp'] : ['Record', 'Review & submit']).map((label, index) => {
              const step = phase === 'reviewing' ? 1 : 0
              return (
                <li key={label} aria-current={index === step ? 'step' : undefined} className={`flex items-center gap-1.5 ${index === step ? 'font-semibold text-primary' : 'text-text-secondary'}`}>
                  <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${index === step ? 'bg-primary text-white' : 'bg-surface-subtle text-text-secondary'}`}>{index + 1}</span>
                  {label}
                </li>
              )
            })}
          </ol>
          <p className="text-xs font-medium text-text-secondary">{isVietnamese ? 'Lượt thu âm' : 'Takes'}: {takesUsed}/{resolveSpeakingPolicy(exercise, selectedTier).max_record_attempts}</p>
        </div>
        {phase === 'idle' && (
          <div className="space-y-3">
            <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
              <div className="text-left">
                <h2 className="text-[15px] font-semibold text-text-primary">
                  {isVietnamese ? 'Sẵn sàng để luyện?' : 'Ready to practice?'}
                </h2>
                <p className="text-[12px] text-text-secondary">
                  {isVietnamese
                    ? (needsPreparation
                        ? 'Chọn nhịp độ bên dưới rồi nhấn bắt đầu; bạn sẽ có thời gian chuẩn bị trước khi ghi âm.'
                        : 'Đọc kỹ đề bài, chuẩn bị ý chính rồi nhấn bắt đầu ghi âm.')
                    : (needsPreparation
                        ? 'Choose a pace below and start; preparation countdown runs before recording.'
                        : 'Read the prompt, prepare your main points, and start recording.')}
                </p>
              </div>

              <Button
                size="lg"
                className="h-11 gap-2 bg-primary px-6 text-sm font-semibold hover:bg-primary-hover cursor-pointer shrink-0"
                data-practice-action="record" onClick={onStartPractice} disabled={isSubmitting || !canRetake}
              >
                <Mic size={18} />
                {isVietnamese ? 'Bắt đầu ghi âm' : 'Start recording'}
                <PracticeRecordKey/>
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-2.5 text-xs">
              <span className="font-medium text-text-secondary">
                {isVietnamese ? 'Nhịp độ:' : 'Pace:'}
              </span>
              {([
                { id: 'EASY' as const, label: isVietnamese ? 'Dễ' : 'Easy', prep: easyPrep, speak: easySpeak },
                { id: 'MEDIUM' as const, label: isVietnamese ? 'Chuẩn' : 'Standard', prep: medPrep, speak: medSpeak },
                { id: 'HARD' as const, label: isVietnamese ? 'Nhanh' : 'Fast', prep: hardPrep, speak: hardSpeak },
              ]).map((tier) => {
                const active = selectedTier === tier.id
                return (
                  <button
                    key={tier.id}
                    type="button"
                    disabled={takesUsed > 0 || isSubmitting}
                    onClick={() => onSelectTier(tier.id)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                      active
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-surface-subtle text-text-secondary hover:border-primary/40 hover:text-text-primary'
                    }`}
                  >
                    {tier.label} ({tier.prep}s / {tier.speak}s)
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {phase === 'preparing' && (
          <div className="text-center">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-[12px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
              <span>
                {selectedTier === 'EASY'
                  ? (isVietnamese ? '🟢 Chế độ Dễ (Thư thả)' : '🟢 Relaxed Pace')
                  : selectedTier === 'MEDIUM'
                    ? (isVietnamese ? '🟡 Chế độ Trung bình (Tiêu chuẩn)' : '🟡 Standard Pace')
                    : (isVietnamese ? '🔴 Chế độ Khó (Thử thách)' : '🔴 Fast Pace')}
              </span>
            </div>

            <div className="mx-auto mb-5 flex h-32 w-32 items-center justify-center rounded-full bg-gradient-to-br from-amber-100 to-amber-50 shadow-inner dark:from-amber-950/50 dark:to-amber-900/20">
              <span className="text-5xl font-extrabold text-amber-600 dark:text-amber-400 font-mono tracking-tight animate-pulse">
                {preparationTimeLeft}
              </span>
            </div>

            <h2 className="mb-1 text-[18px] font-bold text-text-primary">
              {isVietnamese ? 'Thời gian quan sát & chuẩn bị' : 'Preparation Time'}
            </h2>
            <p className="mb-4 text-[13px] text-text-secondary max-w-md mx-auto">
              {isVietnamese
                ? 'Đọc kỹ đề bài và chuẩn bị ý chính. Micro sẽ tự động bật khi hết giờ.'
                : 'Review the task and prepare your main ideas. Recording begins automatically.'}
            </p>

            <Button
              variant="outline"
              size="default"
              className="gap-2 border-primary/40 text-primary hover:bg-primary/10 cursor-pointer"
              data-practice-action="record" onClick={onSkipPreparation}
            >
              <Mic size={16} />
              <span>{isVietnamese ? 'Bắt đầu ghi âm ngay · bỏ qua chuẩn bị' : 'Record now · skip preparation'}</span>
              <PracticeRecordKey/>
            </Button>
          </div>
        )}

        {phase === 'recording' && (
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-3">
              <span className="h-3 w-3 shrink-0 rounded-full bg-red-500 animate-pulse" />
              <div>
                <div className="flex items-baseline gap-2.5">
                  <span className="text-[15px] font-semibold text-red-600">
                    {isVietnamese ? 'Đang ghi âm...' : 'Recording...'}
                  </span>
                  <span className="font-mono text-base font-bold text-red-600 tabular-nums">
                    {formatTime(duration)}
                  </span>
                  <span className="text-xs text-text-tertiary tabular-nums">
                    ({isVietnamese ? 'còn' : 'left'} {formatTime(speakingTimeLeft)})
                  </span>
                </div>
                <p className="text-[12px] text-text-secondary">
                  {isVietnamese
                    ? 'Nói câu trả lời của bạn vào micro rồi nhấn Dừng ghi âm khi xong.'
                    : 'Speak into your microphone and press Stop when finished.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Button
                variant="outline"
                size="default"
                onClick={onReset}
                className="gap-1.5 cursor-pointer"
              >
                <RotateCcw size={16} />
                {isVietnamese ? 'Hủy' : 'Cancel'}
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-11 gap-2 border-red-500 px-5 text-sm font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                data-practice-action="record" onClick={onStopRecording}
              >
                <Square size={16} />
                {isVietnamese ? 'Dừng ghi âm' : 'Stop Recording'}
                <PracticeRecordKey/>
              </Button>
            </div>
          </div>
        )}

        {phase === 'reviewing' && audioUrl && (
          <div
            data-practice-media
            tabIndex={0}
            aria-label={isVietnamese ? "Nghe lại bản ghi · Space để phát/tạm dừng" : "Recording player · Space to play/pause"}
            className="flex flex-col gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-primary"
          >
            <audio
              ref={audioRef}
              src={seekableAudioUrl}
              preload="metadata"
              onLoadedMetadata={(e) => {
                if (!Number.isFinite(e.currentTarget.duration)) {
                  fixInfinityDuration(e.currentTarget)
                } else if (e.currentTarget.duration > 0) {
                  setPlaybackDuration(e.currentTarget.duration)
                }
              }}
              onDurationChange={(e) => {
                if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
                  setPlaybackDuration(e.currentTarget.duration)
                }
              }}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onEnded={() => setCurrentTime(0)}
            />
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="text-left">
                <p className="text-[14px] font-semibold text-text-primary">
                  {isVietnamese ? 'Nghe lại bản ghi của bạn' : 'Review your recording'}
                </p>
                <p className="text-[12px] text-text-secondary tabular-nums">
                  {formatTime(currentTime)} / {formatTime(effectiveDuration)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  className="gap-1.5 cursor-pointer"
                  aria-label={isPlaying ? (isVietnamese ? 'Tạm dừng nghe lại' : 'Pause recording') : (isVietnamese ? 'Nghe lại bản ghi' : 'Play recording')}
                  data-practice-action="play"
                  onClick={onPlayPause}
                >
                  {isPlaying ? <Pause size={15} /> : <Play size={15} />}
                  {isPlaying ? (isVietnamese ? 'Tạm dừng' : 'Pause') : (isVietnamese ? 'Nghe lại' : 'Listen')}
                </Button>
                <Button variant="outline" className="gap-1.5 cursor-pointer" onClick={onReset} disabled={isSubmitting || !canRetake}>
                  <RotateCcw size={16} />
                  {isVietnamese ? (canRetake ? 'Làm lại' : 'Đã hết lượt') : (canRetake ? 'Try Again' : 'No takes left')}
                </Button>
                <Button
                  className="gap-2 bg-primary hover:bg-primary-hover min-w-[120px] cursor-pointer"
                  data-practice-action="submit" onClick={onSubmit}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      {isVietnamese ? 'Đang chấm…' : 'Grading…'}
                    </>
                  ) : (
                    isVietnamese ? 'Nộp bài' : 'Submit'
                  )}
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={Math.max(effectiveDuration, 0.1)}
                step={0.05}
                value={Math.min(currentTime, Math.max(effectiveDuration, 0.1))}
                onChange={(e) => {
                  const nextTime = Number(e.target.value)
                  if (audioRef.current) {
                    audioRef.current.currentTime = nextTime
                  }
                  setCurrentTime(nextTime)
                }}
                aria-label={isVietnamese ? 'Tua đoạn ghi âm' : 'Seek recording'}
                className="h-1.5 w-full cursor-pointer accent-primary"
              />
            </div>
          </div>
        )}
      </CardContent>
      <AiGradingModal
        isOpen={isSubmitting}
        isVietnamese={isVietnamese}
        skill="SPEAKING"
        progress={gradingProgress}
        onBackgroundExit={onBackgroundExit}
      />
    </Card>
  )
}
