// Cột thông tin tình huống, vai diễn, mục tiêu và tiến trình từng lượt hội thoại Speaking.
'use client'

import {
  Bot,
  Check,
  MessageSquareText,
  MessagesSquare,
  Mic,
  Target,
  UserRound,
  Volume2,
} from 'lucide-react'
import type {
  DialogueScenario,
  DialogueTurn,
} from '@/features/practice/types/speaking'

export type DialogueVadState =
  | 'WAITING_FOR_SPEECH'
  | 'SPEAKING'
  | 'GRACE_PERIOD'
  | 'IDLE'

export type DialogueStopReason = 'manual' | 'silence' | 'timeout'

export interface SpeakingDialogueBriefSidebarProps {
  scenario: DialogueScenario | null | undefined
  turns: DialogueTurn[]
  currentTurnIndex: number
  isFinished: boolean
  isBotSpeaking: boolean
  isTurnReview: boolean
  vadState: DialogueVadState
  turnAudioUrls: Record<number, string>
  turnAudioBlobs: Record<number, Blob>
  isVietnamese: boolean
}

export function SpeakingDialogueBriefSidebar({
  scenario,
  turns,
  currentTurnIndex,
  isFinished,
  isBotSpeaking,
  isTurnReview,
  vadState,
  turnAudioUrls,
  turnAudioBlobs,
  isVietnamese,
}: SpeakingDialogueBriefSidebarProps) {
  const activeTurn = turns[currentTurnIndex]
  const goals = scenario?.overall_goals_vi || []
  const completedCount = isFinished ? turns.length : currentTurnIndex
  const completionPercent =
    turns.length > 0 ? Math.round((completedCount / turns.length) * 100) : 0
  const isUserActive = !isFinished && activeTurn?.speaker === 'USER'
  const isAiActive = !isFinished && activeTurn?.speaker === 'AI'

  return (
    <section
      aria-label={isVietnamese ? 'Đề bài và hướng dẫn' : 'Task and instructions'}
      className="flex min-w-0 shrink-0 flex-col gap-4 bg-surface/65 p-4 sm:p-5 lg:w-[40%] lg:overflow-y-auto lg:border-r lg:border-border/80 xl:w-[37%]"
    >
      <div className="relative overflow-hidden rounded-2xl border border-border/90 bg-card p-4 pl-5 shadow-2xs sm:p-5 sm:pl-5">
        <div className="absolute bottom-0 left-0 top-0 w-1 rounded-l-2xl bg-gradient-to-b from-[#232DC4] to-[#4F46E5]" />

        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-200/70 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400">
              <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
              {isVietnamese ? 'Tình huống giao tiếp' : 'Conversation scenario'}
            </h2>
          </div>

          <p className="text-[13.5px] font-medium leading-relaxed text-text-primary">
            {isVietnamese
              ? scenario?.setting_vi || scenario?.setting
              : scenario?.setting || scenario?.setting_vi}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div
            className={`flex items-center gap-2.5 rounded-xl border p-3 transition-all ${
              isUserActive
                ? 'border-sky-400 bg-sky-50/90 ring-2 ring-sky-500/15 dark:border-sky-500/60 dark:bg-sky-950/40'
                : 'border-sky-200/80 bg-sky-50/60 dark:border-sky-500/25 dark:bg-sky-950/20'
            }`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white shadow-xs">
              <UserRound className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                <span>{isVietnamese ? 'Vai của bạn' : 'Your role'}</span>
                {isUserActive && (
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-500 animate-pulse" />
                )}
              </p>
              <p className="truncate text-xs font-extrabold text-text-primary">
                {scenario?.user_role}
              </p>
            </div>
          </div>

          <div
            className={`flex items-center gap-2.5 rounded-xl border p-3 transition-all ${
              isAiActive
                ? 'border-indigo-400 bg-indigo-50/90 ring-2 ring-indigo-500/15 dark:border-indigo-500/60 dark:bg-indigo-950/40'
                : 'border-indigo-200/80 bg-indigo-50/60 dark:border-indigo-500/25 dark:bg-indigo-950/20'
            }`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Bot className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                <span>{isVietnamese ? 'Vai AI' : 'AI role'}</span>
                {isAiActive && (
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
                )}
              </p>
              <p className="truncate text-xs font-extrabold text-text-primary">
                {scenario?.ai_role}
              </p>
            </div>
          </div>
        </div>
      </div>

      {isVietnamese && goals.length > 0 && (
        <div className="rounded-2xl border border-border/90 bg-card p-4 shadow-2xs sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-200/70 bg-emerald-50 text-emerald-600 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-400">
                <Target className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
                Mục tiêu giao tiếp
              </h3>
            </div>
            <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-bold text-text-secondary">
              {goals.length} mục tiêu
            </span>
          </div>

          <ol className="space-y-2">
            {goals.map((goal, index) => (
              <li
                key={index}
                className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-surface-subtle/40 px-3 py-2.5 text-[13px] font-medium text-text-primary"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-500/12 text-[10.5px] font-black text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 tabular-nums">
                  {index + 1}
                </span>
                <span className="leading-snug">{goal}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {turns.length > 0 && (
        <div className="rounded-2xl border border-border/90 bg-card p-4 shadow-2xs sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-200/70 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400">
                <MessagesSquare className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
                {isVietnamese ? 'Tiến trình hội thoại' : 'Dialogue roadmap'}
              </h3>
            </div>
            <span className="text-[11.5px] font-bold text-primary tabular-nums">
              {completedCount}/{turns.length}
            </span>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#232DC4] via-[#3441DC] to-[#4F46E5] transition-all duration-300"
              style={{ width: `${completionPercent}%` }}
            />
          </div>

          <ol className="space-y-1.5">
            {turns.map((turn, index) => {
              const isDone = isFinished || index < currentTurnIndex
              const isCurrent = !isFinished && index === currentTurnIndex
              const isUser = turn.speaker === 'USER'
              const hasAudio = Boolean(
                turnAudioUrls[index] || turnAudioBlobs[index],
              )

              let statusText = isVietnamese ? 'Chờ lượt' : 'Upcoming'
              let statusClass = 'text-text-tertiary'
              if (isDone) {
                statusText = isUser
                  ? hasAudio
                    ? isVietnamese
                      ? 'Đã thu âm'
                      : 'Recorded'
                    : isVietnamese
                      ? 'Hoàn tất'
                      : 'Done'
                  : isVietnamese
                    ? 'Đã nghe'
                    : 'Listened'
                statusClass = 'text-emerald-600 dark:text-emerald-400'
              } else if (isCurrent) {
                if (!isUser && isBotSpeaking) {
                  statusText = isVietnamese ? 'Đang nói' : 'Speaking'
                  statusClass = 'text-indigo-600 dark:text-indigo-300'
                } else if (isUser && vadState !== 'IDLE') {
                  statusText = isVietnamese ? 'Đang thu âm' : 'Recording'
                  statusClass = 'text-rose-600 dark:text-rose-400'
                } else if (isUser && isTurnReview) {
                  statusText = isVietnamese ? 'Chờ xác nhận' : 'Reviewing'
                  statusClass = 'text-primary'
                } else {
                  statusText = isUser
                    ? isVietnamese
                      ? 'Lượt của bạn'
                      : 'Your turn'
                    : isVietnamese
                      ? 'Đang phát'
                      : 'Active'
                  statusClass = 'text-primary'
                }
              }

              return (
                <li
                  key={turn.turn_number}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-all ${
                    isCurrent
                      ? 'border-indigo-300/90 bg-indigo-50/70 shadow-2xs dark:border-indigo-500/50 dark:bg-indigo-950/35'
                      : isDone
                        ? 'border-emerald-200/70 bg-emerald-50/35 dark:border-emerald-800/40 dark:bg-emerald-950/20'
                        : 'border-border/60 bg-surface-subtle/30 opacity-75'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10.5px] font-extrabold tabular-nums ${
                        isDone
                          ? 'bg-emerald-500 text-white'
                          : isCurrent
                            ? 'bg-primary text-white ring-4 ring-primary/15'
                            : 'border border-border bg-surface text-text-tertiary'
                      }`}
                    >
                      {isDone ? <Check size={12} /> : turn.turn_number}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider ${
                            isUser
                              ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300'
                              : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300'
                          }`}
                        >
                          {isUser ? (isVietnamese ? 'Bạn' : 'You') : 'AI'}
                        </span>
                        <span className="truncate font-semibold text-text-primary">
                          {turn.speaker_name}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 text-[11px] font-bold ${statusClass}`}
                  >
                    {isCurrent && !isUser && isBotSpeaking && (
                      <Volume2 size={11} className="animate-pulse" />
                    )}
                    {isCurrent && isUser && vadState !== 'IDLE' && (
                      <Mic size={11} className="animate-pulse" />
                    )}
                    <span>{statusText}</span>
                  </span>
                </li>
              )
            })}
          </ol>
        </div>
      )}
    </section>
  )
}
