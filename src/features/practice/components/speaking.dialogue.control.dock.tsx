// Thanh điều khiển thu âm, nghe lại lượt thoại và hoàn thành cuộc đối thoại neo đáy khung chat.
'use client'

import type { RefObject } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Timer,
  Volume2,
} from 'lucide-react'
import { PracticeRecordKey } from '@/features/practice/components/practice.keyboard'
import type { DialogueTurn } from '@/features/practice/types/speaking'
import type {
  DialogueStopReason,
  DialogueVadState,
} from '@/features/practice/components/speaking.dialogue.brief.sidebar'

export interface SpeakingDialogueControlDockProps {
  activeTurn: DialogueTurn | undefined
  turnsCount: number
  currentTurnIndex: number
  isFinished: boolean
  isTurnReview: boolean
  isRetaking: boolean
  returningToFinalReview: boolean
  vadState: DialogueVadState
  recordingStopReason: DialogueStopReason
  audioVolumeLevel: number
  prepLeft: number | null
  responseLeft: number | null
  turnError: string
  elapsedSeconds: number
  formatTimer: (seconds: number) => string
  maxRecordAttempts: number
  turnCounts: Record<string, number>
  hasCurrentTurnAudioBlob: boolean
  playingAudioKey: string | null
  isBusy: boolean
  isStarting: boolean
  isStopping: boolean
  isVietnamese: boolean
  reviewConfirmRef: RefObject<HTMLButtonElement | null>
  onBotFinished: () => void
  onReplayUserAudio: (index: number) => void
  onRequestRetake: (index: number) => void
  onConfirmUserTurn: () => void
  onStartUserTurnRecording: () => void
  onCompleteUserTurn: () => void
  onKeepPreviousTake: () => void
  onStartPractice: () => void
  onOpenReviewModal: () => void
}

const WAVEFORM_WEIGHTS = [0.25, 0.5, 0.85, 1.0, 0.75, 0.45, 0.3]

export function SpeakingDialogueControlDock({
  activeTurn,
  turnsCount,
  currentTurnIndex,
  isFinished,
  isTurnReview,
  isRetaking,
  returningToFinalReview,
  vadState,
  recordingStopReason,
  audioVolumeLevel,
  prepLeft,
  responseLeft,
  turnError,
  elapsedSeconds,
  formatTimer,
  maxRecordAttempts,
  turnCounts,
  hasCurrentTurnAudioBlob,
  playingAudioKey,
  isBusy,
  isStarting,
  isStopping,
  isVietnamese,
  reviewConfirmRef,
  onBotFinished,
  onReplayUserAudio,
  onRequestRetake,
  onConfirmUserTurn,
  onStartUserTurnRecording,
  onCompleteUserTurn,
  onKeepPreviousTake,
  onStartPractice,
  onOpenReviewModal,
}: SpeakingDialogueControlDockProps) {
  const currentTurnCount = activeTurn
    ? turnCounts['turn_' + activeTurn.turn_number] || 0
    : 0
  const remainingAttempts = Math.max(0, maxRecordAttempts - currentTurnCount)
  const isPlayingCurrentTurn = playingAudioKey === `user-${currentTurnIndex}`

  return (
    <div className="shrink-0 border-t border-border/80 bg-card/95 px-4 py-3.5 backdrop-blur-md shadow-[0_-6px_24px_-10px_rgba(15,23,42,0.08)] sm:px-6 sm:py-4 space-y-3">
      {activeTurn?.speaker === 'USER' && !isFinished && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex flex-wrap items-center gap-2">
            {prepLeft !== null && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200/80 bg-amber-50 px-2.5 py-1 font-bold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300 tabular-nums">
                <Timer size={13} />
                <span>
                  {(isVietnamese ? 'Chuẩn bị: ' : 'Preparation: ') +
                    prepLeft +
                    's'}
                </span>
              </span>
            )}
            {prepLeft === null && responseLeft !== null && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200/80 bg-rose-50 px-2.5 py-1 font-bold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300 tabular-nums">
                <Timer size={13} />
                <span>
                  {(isVietnamese ? 'Còn lại: ' : 'Remaining: ') +
                    responseLeft +
                    's'}
                </span>
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-lg border border-border/80 bg-surface-subtle/70 px-2.5 py-1 font-semibold text-text-secondary tabular-nums">
              <span>{isVietnamese ? 'Lượt thu:' : 'Takes:'}</span>
              <span className="font-extrabold text-text-primary">
                {currentTurnCount}/{maxRecordAttempts}
              </span>
            </span>
          </div>

          {isRetaking && !isTurnReview && hasCurrentTurnAudioBlob && (
            <button
              type="button"
              disabled={isStarting || isStopping || vadState !== 'IDLE'}
              onClick={onKeepPreviousTake}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1 text-xs font-semibold text-text-secondary transition hover:border-primary/40 hover:text-text-primary disabled:opacity-50 cursor-pointer"
            >
              {isVietnamese ? 'Giữ bản thu trước' : 'Keep previous recording'}
            </button>
          )}
        </div>
      )}

      {turnError && !isFinished && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2 text-xs font-medium text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300"
        >
          <AlertCircle size={15} className="shrink-0" />
          <span>{turnError}</span>
        </div>
      )}

      {!isFinished ? (
        activeTurn?.speaker === 'AI' ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/55 px-4 py-3 dark:border-indigo-800/50 dark:bg-indigo-950/35">
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#232DC4] to-[#4F46E5] text-white shadow-sm">
                <Volume2 size={20} className="animate-pulse" />
                <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75" />
                  <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-card bg-indigo-500" />
                </span>
              </div>
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-extrabold text-text-primary">
                  {activeTurn.speaker_name}{' '}
                  {isVietnamese ? 'đang nói...' : 'is speaking...'}
                </p>
                <p className="text-xs text-text-secondary">
                  {isVietnamese
                    ? 'Hãy lắng nghe kỹ ngữ điệu và nội dung để chuẩn bị phản hồi'
                    : 'Listen carefully to prepare your response'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onBotFinished}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-border/90 bg-card px-3.5 text-xs font-semibold text-text-secondary shadow-2xs transition hover:border-indigo-300 hover:text-indigo-700 cursor-pointer dark:hover:text-indigo-300"
            >
              <SkipForward size={14} />
              <span>
                {isVietnamese ? 'Bỏ qua audio bot' : 'Skip bot audio'}
              </span>
            </button>
          </div>
        ) : isTurnReview ? (
          <section
            aria-labelledby="dialogue-turn-review-title"
            data-practice-media
            className="space-y-3 rounded-2xl border border-primary/25 bg-primary/[0.04] p-4"
          >
            <div>
              <h3
                id="dialogue-turn-review-title"
                className="text-sm font-extrabold text-text-primary"
              >
                {isVietnamese
                  ? 'Kiểm tra bản thu của bạn'
                  : 'Review your recording'}
              </h3>
              <p className="mt-0.5 text-xs text-text-secondary">
                {recordingStopReason === 'timeout'
                  ? isVietnamese
                    ? 'Đã hết thời gian ghi âm. Bạn vẫn có thể nghe lại và thu lại nếu còn lượt.'
                    : 'Recording time is up. You can still listen and retake if you have attempts left.'
                  : recordingStopReason === 'silence'
                    ? isVietnamese
                      ? 'Đã dừng ghi âm sau khoảng lặng. Hãy kiểm tra xem bạn đã nói đủ ý chưa.'
                      : 'Recording stopped after a pause. Check that your response is complete.'
                    : isVietnamese
                      ? 'Nghe lại để kiểm tra phát âm và ý trả lời. Hội thoại sẽ chờ bạn xác nhận.'
                      : 'Listen to check your pronunciation and response. The conversation waits for your confirmation.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-practice-action="play"
                disabled={isBusy}
                onClick={() => onReplayUserAudio(currentTurnIndex)}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-text-primary shadow-2xs transition hover:border-primary/40 hover:text-primary disabled:opacity-50 cursor-pointer"
              >
                {isPlayingCurrentTurn ? <Pause size={15} /> : <Play size={15} />}
                <span>
                  {isPlayingCurrentTurn
                    ? isVietnamese
                      ? 'Tạm dừng nghe lại'
                      : 'Pause replay'
                    : isVietnamese
                      ? 'Nghe lại bản thu'
                      : 'Listen to recording'}
                </span>
              </button>

              <button
                type="button"
                data-practice-action="record"
                disabled={
                  isBusy ||
                  isStarting ||
                  isStopping ||
                  currentTurnCount >= maxRecordAttempts
                }
                onClick={() => onRequestRetake(currentTurnIndex)}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-text-primary shadow-2xs transition hover:border-rose-300 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw size={15} />
                <span>{isVietnamese ? 'Thu lại' : 'Retake'}</span>
                <span className="font-medium text-text-secondary">
                  · {isVietnamese ? 'còn' : 'left'} {remainingAttempts}
                </span>
                <PracticeRecordKey />
              </button>

              <button
                ref={reviewConfirmRef}
                type="button"
                disabled={isBusy || isStarting || isStopping}
                onClick={onConfirmUserTurn}
                className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4F46E5] px-4 py-2 text-xs font-extrabold text-white shadow-md shadow-indigo-600/20 transition hover:brightness-105 disabled:opacity-50 sm:ml-auto sm:w-auto cursor-pointer"
              >
                <CheckCircle2 size={16} />
                <span>
                  {returningToFinalReview ||
                  currentTurnIndex === turnsCount - 1
                    ? isVietnamese
                      ? 'Dùng bản thu này & Xem lại bài'
                      : 'Use recording & Review dialogue'
                    : isVietnamese
                      ? 'Dùng bản thu này & Tiếp tục'
                      : 'Use recording & Continue'}
                </span>
              </button>
            </div>

            {currentTurnCount >= maxRecordAttempts && (
              <p role="status" className="text-xs text-text-secondary">
                {isVietnamese
                  ? 'Đã hết lượt thu câu này. Bạn có thể nghe lại và dùng bản thu hiện tại để tiếp tục.'
                  : 'No retakes left for this turn. You can listen and continue with the current recording.'}
              </p>
            )}
          </section>
        ) : vadState === 'IDLE' ? (
          <div className="flex flex-col items-center justify-between gap-3.5 rounded-2xl border border-border/80 bg-surface-subtle/50 p-3.5 sm:flex-row sm:px-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400">
                <Mic size={20} />
              </div>
              <div>
                <p className="text-[13.5px] font-extrabold text-text-primary">
                  {isVietnamese
                    ? 'Đến lượt bạn phản hồi!'
                    : 'Your turn to speak!'}
                </p>
                <p className="text-xs text-text-secondary">
                  {isVietnamese
                    ? 'Xem gợi ý trong khung hội thoại, sau đó bấm nút bên phải để bắt đầu nói'
                    : 'Review the prompt above, then click the button when ready to speak'}
                </p>
              </div>
            </div>

            <button
              type="button"
              data-practice-action="record"
              onClick={onStartUserTurnRecording}
              disabled={
                isBusy ||
                isStopping ||
                isStarting ||
                currentTurnCount >= maxRecordAttempts
              }
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 px-5 py-3 text-[13.5px] font-extrabold text-white shadow-md shadow-rose-600/20 transition-all hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto cursor-pointer"
            >
              <Mic size={17} />
              <span>
                {isVietnamese
                  ? 'Bắt đầu ghi âm lượt trả lời'
                  : 'Record your response'}
              </span>
              <PracticeRecordKey />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-between gap-3.5 rounded-2xl border border-rose-300/80 bg-rose-50/55 p-3.5 dark:border-rose-800/60 dark:bg-rose-950/30 sm:flex-row sm:px-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-600 text-white ring-4 ring-rose-200 dark:ring-rose-900/60">
                <Mic size={20} />
                <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-rose-600" />
                </span>
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="flex items-center gap-1.5 text-[13.5px] font-extrabold text-rose-600 dark:text-rose-400">
                    <span className="inline-block h-2 w-2 rounded-full bg-rose-600 animate-ping" />
                    <span>
                      {vadState === 'SPEAKING'
                        ? isVietnamese
                          ? 'Đang ghi âm giọng nói...'
                          : 'Recording your voice...'
                        : vadState === 'WAITING_FOR_SPEECH'
                          ? isVietnamese
                            ? 'Micro đã sẵn sàng — Hãy bắt đầu nói'
                            : 'Microphone ready — Start speaking'
                          : isVietnamese
                            ? 'Khoảng lặng: sắp dừng để bạn nghe lại...'
                            : 'Pause detected: stopping soon for your review...'}
                    </span>
                  </p>

                  <div className="inline-flex h-5 items-end gap-0.5 rounded-md border border-rose-200 bg-card px-2 py-0.5 dark:border-rose-800/60">
                    {WAVEFORM_WEIGHTS.map((weight, idx) => (
                      <span
                        key={idx}
                        className="w-1 rounded-full bg-rose-500 transition-all duration-75"
                        style={{
                          height: `${Math.max(
                            4,
                            Math.min(14, audioVolumeLevel * weight),
                          )}px`,
                        }}
                      />
                    ))}
                    <span className="ml-1 text-[9px] font-black tracking-wider text-rose-600">
                      REC
                    </span>
                  </div>
                </div>

                <p className="mt-0.5 text-xs text-text-secondary">
                  {vadState === 'GRACE_PERIOD'
                    ? isVietnamese
                      ? 'Bạn có thể nói tiếp hoặc bấm dừng ghi âm để nghe lại'
                      : 'Keep speaking or stop recording to listen back'
                    : isVietnamese
                      ? 'Nói xong, bấm "Dừng ghi âm". Bạn sẽ được nghe lại trước khi tiếp tục.'
                      : 'Click "Stop recording" when finished. You can listen before continuing.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              data-practice-action="record"
              onClick={onCompleteUserTurn}
              disabled={isStopping}
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4F46E5] px-5 py-3 text-[13.5px] font-extrabold text-white shadow-md shadow-indigo-600/20 transition-all hover:brightness-105 active:scale-[0.98] disabled:opacity-50 sm:w-auto cursor-pointer"
            >
              <CheckCircle2 size={17} />
              <span>{isVietnamese ? 'Dừng ghi âm' : 'Stop recording'}</span>
              <PracticeRecordKey />
            </button>
          </div>
        )
      ) : (
        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-emerald-300/80 bg-emerald-50/60 p-4 dark:border-emerald-700/50 dark:bg-emerald-950/30 sm:flex-row">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
              <CheckCircle2 size={22} />
            </div>
            <div>
              <p className="text-sm font-extrabold text-text-primary">
                {isVietnamese
                  ? 'Cuộc hội thoại đã hoàn thành!'
                  : 'Conversation Completed!'}
              </p>
              <p className="text-xs text-text-secondary">
                {isVietnamese
                  ? `Đã hoàn tất tất cả ${turnsCount} lượt thoại (${formatTimer(elapsedSeconds)}).`
                  : `Completed all ${turnsCount} turns in ${formatTimer(elapsedSeconds)}.`}
              </p>
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
            <button
              type="button"
              onClick={onStartPractice}
              disabled={isBusy}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-bold text-text-secondary transition hover:border-primary/40 hover:text-text-primary disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw size={14} />
              <span>{isVietnamese ? 'Luyện lại' : 'Practice Again'}</span>
            </button>

            <button
              type="button"
              data-practice-action="submit-review"
              onClick={onOpenReviewModal}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4F46E5] px-4 text-xs font-extrabold text-white shadow-md shadow-indigo-600/20 transition hover:brightness-105 cursor-pointer"
            >
              <Volume2 size={15} />
              <span>
                {isVietnamese
                  ? 'Kiểm tra lượt thoại & Nộp bài'
                  : 'Review & Submit'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
