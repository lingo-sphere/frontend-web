// Modal xem lại, nghe lại từng lượt thoại và nộp bài cho AI chấm điểm sau khi hoàn tất hội thoại.
'use client'

import {
  Bot,
  CheckCircle2,
  Info,
  Pause,
  Play,
  RotateCcw,
  Send,
  UserRound,
  Volume2,
  X,
} from 'lucide-react'
import type { DialogueTurn } from '@/features/practice/types/speaking'
import { ViewportOverlay } from '@/components/viewport.overlay'

export interface SpeakingDialogueReviewModalProps {
  isOpen: boolean
  turns: DialogueTurn[]
  elapsedSeconds: number
  formatTimer: (seconds: number) => string
  turnTranscripts: Record<number, string>
  turnAudioUrls: Record<number, string>
  turnAudioBlobs: Record<number, Blob>
  playingAudioKey: string | null
  turnCounts: Record<string, number>
  maxRecordAttempts: number
  isFinished: boolean
  isStarting: boolean
  isSubmitting: boolean
  preparingSubmission: boolean
  isVietnamese: boolean
  onClose: () => void
  onReplayBotAudio: (turn: DialogueTurn, index: number) => void
  onReplayUserAudio: (index: number) => void
  onRequestRetake: (index: number) => void
  onRestartPractice: () => void
  onFinalSubmit: () => void
}

export function SpeakingDialogueReviewModal({
  isOpen,
  turns,
  elapsedSeconds,
  formatTimer,
  turnTranscripts,
  turnAudioUrls,
  turnAudioBlobs,
  playingAudioKey,
  turnCounts,
  maxRecordAttempts,
  isFinished,
  isStarting,
  isSubmitting,
  preparingSubmission,
  isVietnamese,
  onClose,
  onReplayBotAudio,
  onReplayUserAudio,
  onRequestRetake,
  onRestartPractice,
  onFinalSubmit,
}: SpeakingDialogueReviewModalProps) {
  if (!isOpen) return null

  const isBusy = isSubmitting || preparingSubmission

  return (
    <ViewportOverlay
      role="dialog"
      aria-modal="true"
      aria-label={isVietnamese ? 'Xem lại hội thoại' : 'Review dialogue'}
      className="fixed inset-0 z-[150] flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs animate-in fade-in duration-200 sm:p-5"
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[24px] border border-border bg-card shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border/80 bg-surface-subtle/60 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#232DC4] to-[#4F46E5] text-white shadow-sm">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <h3 className="text-[15.5px] font-extrabold text-text-primary">
                {isVietnamese
                  ? 'Nghe lại & Kiểm tra các lượt thoại'
                  : 'Review & Replay Audio Turns'}
              </h3>
              <p className="text-xs text-text-secondary tabular-nums">
                {isVietnamese
                  ? `Hoàn tất tất cả ${turns.length} lượt thoại • Thời gian: ${formatTimer(elapsedSeconds)}`
                  : `Completed all ${turns.length} turns • Time: ${formatTimer(elapsedSeconds)}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-practice-dismiss
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-text-tertiary transition hover:bg-border/60 hover:text-text-primary cursor-pointer"
            title={isVietnamese ? 'Đóng' : 'Close'}
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-3.5 overflow-y-auto p-5">
          <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200/80 bg-indigo-50/55 p-3 text-xs text-text-secondary dark:border-indigo-800/50 dark:bg-indigo-950/30">
            <Info size={15} className="mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <span>
              {isVietnamese
                ? 'Hãy nghe lại từng câu để kiểm tra chất lượng thu âm hoặc đối chiếu với câu thoại của Bot trước khi nộp bài cho AI.'
                : 'Listen to each turn to verify audio clarity or compare your voice with the bot before submitting.'}
            </span>
          </div>

          {turns.map((turn, index) => {
            const isUser = turn.speaker === 'USER'
            const userTranscript =
              turnTranscripts[index] ||
              (isUser
                ? isVietnamese
                  ? 'Chưa có bản chép lời; AI sẽ nghe bản thu.'
                  : 'No transcript yet; AI will assess the audio.'
                : turn.text_en)
            const hasUserAudio = Boolean(
              turnAudioUrls[index] || turnAudioBlobs[index],
            )
            const isThisPlaying = isUser
              ? playingAudioKey === `user-${index}`
              : playingAudioKey === `bot-${index}`
            const retakeDisabled =
              isBusy ||
              !isFinished ||
              isStarting ||
              (turnCounts['turn_' + turn.turn_number] || 0) >= maxRecordAttempts

            return (
              <div
                key={turn.turn_number}
                className={`flex flex-col items-start justify-between gap-3.5 rounded-2xl border p-4 transition sm:flex-row sm:items-center ${
                  isUser
                    ? 'border-indigo-200/80 bg-indigo-50/35 dark:border-indigo-500/25 dark:bg-indigo-950/20'
                    : 'border-border/80 bg-surface-subtle/40'
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-2xs ${
                      isUser ? 'bg-sky-600' : 'bg-indigo-600'
                    }`}
                  >
                    {isUser ? <UserRound size={15} /> : <Bot size={15} />}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-center gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                          isUser
                            ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300'
                            : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300'
                        }`}
                      >
                        {turn.speaker_name}
                      </span>
                      <span className="text-[11px] font-medium text-text-tertiary">
                        {isVietnamese
                          ? `Lượt ${turn.turn_number}`
                          : `Turn ${turn.turn_number}`}
                      </span>
                    </div>

                    <p className="text-[13px] font-semibold text-text-primary">
                      {isUser ? `"${userTranscript}"` : turn.text_en}
                    </p>
                    {turn.text_vi && (
                      <p className="mt-0.5 text-[11.5px] italic text-text-tertiary">
                        {turn.text_vi}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {!isUser ? (
                    <button
                      type="button"
                      onClick={() => onReplayBotAudio(turn, index)}
                      className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-secondary shadow-2xs transition hover:border-primary/40 hover:text-primary cursor-pointer"
                    >
                      {isThisPlaying ? (
                        <>
                          <Pause size={13} className="animate-pulse text-primary" />
                          <span className="text-primary">
                            {isVietnamese ? 'Tạm dừng' : 'Pause'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Volume2 size={13} />
                          <span>
                            {isVietnamese ? 'Nghe Bot' : 'Bot Voice'}
                          </span>
                        </>
                      )}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={!hasUserAudio}
                        onClick={() => onReplayUserAudio(index)}
                        className="flex items-center gap-1.5 rounded-xl bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary transition hover:bg-primary/20 disabled:opacity-40 cursor-pointer"
                      >
                        {isThisPlaying ? (
                          <>
                            <Pause size={13} className="animate-pulse" />
                            <span>{isVietnamese ? 'Tạm dừng' : 'Pause'}</span>
                          </>
                        ) : (
                          <>
                            <Play size={13} fill="currentColor" />
                            <span>
                              {isVietnamese ? 'Nghe lại' : 'Play My Voice'}
                            </span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onRequestRetake(index)}
                        disabled={retakeDisabled}
                        className="flex items-center gap-1 rounded-xl border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-text-secondary transition hover:border-rose-300 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                        title={
                          isVietnamese
                            ? 'Thu âm lại lượt này'
                            : 'Retake this turn'
                        }
                      >
                        <RotateCcw size={12} />
                        <span>{isVietnamese ? 'Thu lại' : 'Retake'}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 bg-surface-subtle/60 px-5 py-3.5">
          <button
            type="button"
            onClick={onRestartPractice}
            disabled={isBusy}
            className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2 text-[13px] font-semibold text-text-secondary transition hover:bg-surface-subtle hover:text-text-primary disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw size={14} />
            <span>
              {isVietnamese ? 'Luyện tập lại từ đầu' : 'Practice Again'}
            </span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-practice-dismiss
              onClick={onClose}
              className="rounded-xl border border-border bg-card px-4 py-2 text-[13px] font-semibold text-text-secondary transition hover:text-text-primary cursor-pointer"
            >
              {isVietnamese ? 'Đóng' : 'Close'}
            </button>

            <button
              type="button"
              onClick={onFinalSubmit}
              disabled={isBusy}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4F46E5] px-5 py-2 text-[13.5px] font-extrabold text-white shadow-md shadow-indigo-600/20 transition hover:brightness-105 disabled:opacity-50 cursor-pointer"
            >
              <Send size={15} />
              <span>
                {isSubmitting
                  ? isVietnamese
                    ? 'Đang chấm (tối đa 1 phút)…'
                    : 'Grading (up to 1 min)…'
                  : isVietnamese
                    ? 'Nộp bài & Nhận đánh giá AI'
                    : 'Submit & Get AI Feedback'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </ViewportOverlay>
  )
}
