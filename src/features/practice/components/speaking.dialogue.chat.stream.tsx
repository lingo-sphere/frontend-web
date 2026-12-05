// Luồng hội thoại trực tiếp giữa AI Bot và người học theo từng lượt trong phòng luyện nói.
'use client'

import { useEffect, useRef } from 'react'
import {
  Bot,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  UserRound,
  Volume2,
} from 'lucide-react'
import type {
  DifficultyLevel,
  DialogueTurn,
} from '@/features/practice/types/speaking'
import type { DialogueVadState } from '@/features/practice/components/speaking.dialogue.brief.sidebar'

export interface SpeakingDialogueChatStreamProps {
  turns: DialogueTurn[]
  currentTurnIndex: number
  isFinished: boolean
  isBotSpeaking: boolean
  isTurnReview: boolean
  vadState: DialogueVadState
  selectedDifficulty: DifficultyLevel
  showHints: boolean
  maxRecordAttempts: number
  turnCounts: Record<string, number>
  turnTranscripts: Record<number, string>
  turnAudioUrls: Record<number, string>
  turnAudioBlobs: Record<number, Blob>
  playingAudioKey: string | null
  isBusy: boolean
  isStarting: boolean
  isStopping: boolean
  isVietnamese: boolean
  onReplayBotAudio: (turn: DialogueTurn, index: number) => void
  onReplayUserAudio: (index: number) => void
  onRequestRetake: (index: number) => void
}

export function SpeakingDialogueChatStream({
  turns,
  currentTurnIndex,
  isFinished,
  isBotSpeaking,
  isTurnReview,
  vadState,
  selectedDifficulty,
  showHints,
  maxRecordAttempts,
  turnCounts,
  turnTranscripts,
  turnAudioUrls,
  turnAudioBlobs,
  playingAudioKey,
  isBusy,
  isStarting,
  isStopping,
  isVietnamese,
  onReplayBotAudio,
  onReplayUserAudio,
  onRequestRetake,
}: SpeakingDialogueChatStreamProps) {
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    bottomAnchorRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'end',
    })
  }, [currentTurnIndex, isBotSpeaking, isTurnReview, vadState, isFinished])

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 py-5 sm:px-6 space-y-5 bg-gradient-to-b from-surface-subtle/55 via-background/35 to-surface-subtle/70">
      {turns.map((turn, index) => {
        if (index > currentTurnIndex) return null

        const isPassed = isFinished || index < currentTurnIndex
        const isCurrent = !isFinished && index === currentTurnIndex
        const isUserTurn = turn.speaker === 'USER'
        const isBotPlayingThis = playingAudioKey === `bot-${index}`
        const isUserPlayingThis = playingAudioKey === `user-${index}`
        const hasUserAudio = Boolean(
          turnAudioUrls[index] || turnAudioBlobs[index],
        )
        const retakeCount = turnCounts['turn_' + turn.turn_number] || 0
        const retakeDisabled =
          isBusy ||
          isStopping ||
          (!isFinished && !(isTurnReview && index === currentTurnIndex)) ||
          isStarting ||
          retakeCount >= maxRecordAttempts

        if (!isUserTurn) {
          return (
            <div key={turn.turn_number} className="flex items-start gap-3">
              <div
                className={`relative mt-5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#232DC4] to-[#4F46E5] text-white shadow-sm transition-all ${
                  isCurrent && isBotSpeaking
                    ? 'ring-4 ring-indigo-500/20'
                    : ''
                }`}
              >
                <Bot size={18} aria-hidden="true" />
                {isCurrent && isBotSpeaking && (
                  <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75" />
                    <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-card bg-indigo-500" />
                  </span>
                )}
              </div>

              <div className="min-w-0 max-w-[88%] sm:max-w-[80%]">
                <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11.5px] font-semibold text-text-tertiary">
                  <span className="font-bold text-text-secondary">
                    {turn.speaker_name}
                  </span>
                  <span className="rounded-md bg-surface-subtle px-1.5 py-0.5 text-[10px] font-bold text-text-tertiary">
                    {isVietnamese ? `Lượt ${turn.turn_number}` : `Turn ${turn.turn_number}`}
                  </span>
                  {isCurrent && isBotSpeaking && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-300">
                      <span className="inline-flex items-end gap-0.5 h-3">
                        <span className="w-0.5 h-2 rounded-full bg-indigo-500 animate-bounce" />
                        <span className="w-0.5 h-3 rounded-full bg-indigo-600 animate-bounce [animation-delay:120ms]" />
                        <span className="w-0.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:240ms]" />
                      </span>
                      <span>{isVietnamese ? 'Đang nói...' : 'Speaking...'}</span>
                    </span>
                  )}
                </div>

                <div
                  className={`rounded-2xl rounded-tl-md p-4 sm:p-5 transition-all ${
                    isCurrent && isBotSpeaking
                      ? 'border-2 border-indigo-500/80 bg-card ring-4 ring-indigo-500/10 shadow-md'
                      : 'border border-border/80 bg-card shadow-xs'
                  }`}
                >
                  <p className="text-[14.5px] font-semibold leading-relaxed text-text-primary">
                    {turn.text_en}
                  </p>
                  {turn.text_vi && (
                    <p
                      className={`mt-1.5 text-[12.5px] leading-relaxed ${
                        isCurrent && isBotSpeaking
                          ? 'text-indigo-700/90 dark:text-indigo-300'
                          : 'text-text-secondary'
                      }`}
                    >
                      {turn.text_vi}
                    </p>
                  )}

                  <div className="mt-3 flex items-center gap-2 border-t border-border/60 pt-2.5">
                    <button
                      type="button"
                      onClick={() => onReplayBotAudio(turn, index)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold transition cursor-pointer ${
                        isBotPlayingThis
                          ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                          : 'border-border/80 bg-surface-subtle/60 text-text-secondary hover:border-primary/40 hover:bg-surface hover:text-primary'
                      }`}
                      title={
                        isVietnamese
                          ? 'Nghe lại phát âm của Bot'
                          : 'Replay bot speech'
                      }
                    >
                      {isBotPlayingThis ? (
                        <>
                          <Pause size={12} className="animate-pulse" />
                          <span>
                            {isVietnamese ? 'Đang phát...' : 'Playing...'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Volume2 size={12} />
                          <span>
                            {isVietnamese ? 'Nghe Bot' : 'Play Audio'}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )
        }

        return (
          <div
            key={turn.turn_number}
            className="flex items-start justify-end gap-3"
          >
            <div className="flex min-w-0 max-w-[88%] flex-col items-end sm:max-w-[80%]">
              <div className="mb-1.5 flex flex-wrap items-center justify-end gap-2 text-[11.5px] font-semibold text-text-tertiary">
                {isCurrent && vadState !== 'IDLE' && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
                    <span className="h-2 w-2 rounded-full bg-rose-600 animate-ping" />
                    <span>
                      {isVietnamese ? 'Đang thu âm...' : 'Recording...'}
                    </span>
                  </span>
                )}
                {isCurrent && vadState === 'IDLE' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-primary dark:bg-indigo-950/60 dark:text-indigo-300">
                    <span>
                      {isTurnReview
                        ? isVietnamese
                          ? 'Bản thu sẵn sàng — Chờ xác nhận'
                          : 'Recording ready — Confirm below'
                        : isVietnamese
                          ? 'Lượt của bạn — Bấm micro bên dưới'
                          : 'Your turn — Click mic below'}
                    </span>
                  </span>
                )}
                <span className="rounded-md bg-surface-subtle px-1.5 py-0.5 text-[10px] font-bold text-text-tertiary">
                  {isVietnamese ? `Lượt ${turn.turn_number}` : `Turn ${turn.turn_number}`}
                </span>
                <span className="font-bold text-text-secondary">
                  {turn.speaker_name}
                </span>
              </div>

              <div
                className={`w-full rounded-2xl rounded-tr-md p-4 sm:p-5 transition-all ${
                  isCurrent
                    ? 'bg-gradient-to-br from-[#232DC4] via-[#3441DC] to-[#4F46E5] text-white shadow-lg shadow-indigo-600/15'
                    : 'border border-indigo-200/80 bg-indigo-50/55 text-text-primary shadow-2xs dark:border-indigo-500/30 dark:bg-indigo-950/30'
                }`}
              >
                {showHints && selectedDifficulty === 'EASY' ? (
                  <div>
                    <p
                      className={`text-[14.5px] font-semibold leading-relaxed ${
                        isCurrent ? 'text-white' : 'text-text-primary'
                      }`}
                    >
                      {turn.text_en}
                    </p>
                    {turn.text_vi && (
                      <p
                        className={`mt-1.5 text-[12.5px] leading-relaxed ${
                          isCurrent ? 'text-white/85' : 'text-text-secondary'
                        }`}
                      >
                        {turn.text_vi}
                      </p>
                    )}
                  </div>
                ) : showHints ? (
                  <div className="space-y-2.5">
                    <div
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${
                        isCurrent
                          ? 'bg-white/15 text-white'
                          : 'bg-indigo-100/80 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300'
                      }`}
                    >
                      <HelpCircle size={13} />
                      <span>
                        {isVietnamese ? 'Nhiệm vụ của bạn' : 'Your goal'}
                      </span>
                    </div>
                    <p
                      className={`text-[14px] font-semibold leading-relaxed ${
                        isCurrent ? 'text-white' : 'text-text-primary'
                      }`}
                    >
                      {turn.user_guidance?.turn_goal_vi ||
                        turn.user_guidance?.goal_vi ||
                        turn.text_vi}
                    </p>
                    {turn.user_guidance?.suggested_phrases &&
                      turn.user_guidance.suggested_phrases.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <span
                            className={`block text-[11px] font-bold uppercase tracking-wider ${
                              isCurrent ? 'text-white/75' : 'text-text-tertiary'
                            }`}
                          >
                            {isVietnamese ? 'Cụm từ gợi ý' : 'Suggested phrases'}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {turn.user_guidance.suggested_phrases.map(
                              (phrase, phraseIndex) => (
                                <span
                                  key={phraseIndex}
                                  className={`rounded-lg px-2.5 py-1 text-[12px] font-medium ${
                                    isCurrent
                                      ? 'border border-white/20 bg-white/12 text-white'
                                      : 'border border-border/80 bg-card text-text-secondary'
                                  }`}
                                >
                                  {phrase}
                                </span>
                              ),
                            )}
                          </div>
                        </div>
                      )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${
                        isCurrent
                          ? 'bg-white/15 text-white'
                          : 'bg-indigo-100/80 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300'
                      }`}
                    >
                      <Sparkles size={13} />
                      <span>
                        {isVietnamese
                          ? 'Lượt của bạn (Phản xạ tự do)'
                          : 'Your turn (Free response)'}
                      </span>
                    </div>
                    {(turn.user_guidance?.turn_goal_vi ||
                      turn.user_guidance?.goal_vi) && (
                      <p
                        className={`text-[13.5px] font-medium leading-relaxed ${
                          isCurrent ? 'text-white/95' : 'text-text-secondary'
                        }`}
                      >
                        {turn.user_guidance?.turn_goal_vi ||
                          turn.user_guidance?.goal_vi}
                      </p>
                    )}
                  </div>
                )}

                {isPassed && turnTranscripts[index] && (
                  <div className="mt-3 rounded-xl border border-indigo-200/70 bg-card/80 px-3 py-2 text-xs text-text-secondary dark:border-indigo-500/25 dark:bg-surface/70">
                    <span className="font-bold text-text-primary">
                      {isVietnamese ? 'Bạn đã nói: ' : 'You said: '}
                    </span>
                    <span>&ldquo;{turnTranscripts[index]}&rdquo;</span>
                  </div>
                )}

                {hasUserAudio && (
                  <div
                    className={`mt-3 flex flex-wrap items-center gap-2 border-t pt-2.5 ${
                      isCurrent ? 'border-white/20' : 'border-indigo-200/70 dark:border-indigo-500/25'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onReplayUserAudio(index)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11.5px] font-semibold shadow-2xs transition cursor-pointer ${
                        isCurrent
                          ? 'bg-white text-indigo-700 hover:bg-indigo-50'
                          : 'border border-indigo-200 bg-card text-primary hover:bg-indigo-50 dark:border-indigo-700 dark:hover:bg-indigo-950/60'
                      }`}
                    >
                      {isUserPlayingThis ? (
                        <>
                          <Pause size={12} className="animate-pulse" />
                          <span>{isVietnamese ? 'Tạm dừng' : 'Pause'}</span>
                        </>
                      ) : (
                        <>
                          <Play size={12} fill="currentColor" />
                          <span>
                            {isVietnamese
                              ? 'Nghe lại giọng bạn'
                              : 'Replay your voice'}
                          </span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onRequestRetake(index)}
                      disabled={retakeDisabled}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11.5px] font-semibold transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                        isCurrent
                          ? 'bg-white/15 text-white hover:bg-white/25'
                          : 'border border-border/80 bg-card text-text-secondary hover:border-rose-300 hover:text-rose-600'
                      }`}
                      title={
                        isVietnamese
                          ? 'Thu âm lại câu này'
                          : 'Retake this turn'
                      }
                    >
                      <RotateCcw size={11} />
                      <span>{isVietnamese ? 'Thu lại' : 'Retake'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div
              className={`mt-5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm transition-all ${
                isCurrent && vadState !== 'IDLE'
                  ? 'bg-rose-600 ring-4 ring-rose-500/25 animate-pulse'
                  : 'bg-sky-600'
              }`}
            >
              <UserRound size={18} aria-hidden="true" />
            </div>
          </div>
        )
      })}
      <div ref={bottomAnchorRef} />
    </div>
  )
}
