// Danh sách đánh giá từng lượt đối thoại kèm phát lại bản ghi âm người học và giọng đọc mẫu chuẩn.
'use client'

import {
  Users,
  Play,
  Pause,
  Volume2,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Target,
} from 'lucide-react'
import { Badge } from '@/components/badge'
import type { SpeakingAttempt, SpeakingExercise } from '@/features/practice/types/speaking'

interface SpeakingResultDialogueTurnsProps {
  submission: SpeakingAttempt
  exercise: SpeakingExercise
  vi: boolean
  playingTurnKey: string | null
  onPlayTurnAudio: (
    turnKey: string,
    audioUrl?: string,
    mediaId?: string,
    offset?: number,
    duration?: number
  ) => void
  onPlayTurnBotModel: (
    turnKey: string,
    textEn: string,
    promptAudioId?: string
  ) => void
}

export function SpeakingResultDialogueTurns({
  submission,
  exercise,
  vi,
  playingTurnKey,
  onPlayTurnAudio,
  onPlayTurnBotModel,
}: SpeakingResultDialogueTurnsProps) {
  const turns = submission.dialogue_turns_results
  const evaluation = submission.ai_evaluation

  if (!turns || turns.length === 0) return null

  return (
    <section className="rounded-3xl border border-border/80 bg-surface p-5 shadow-xs sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Users size={16} />
          </div>
          <div>
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-text-primary">
              {vi ? 'Chi tiết từng lượt đối thoại' : 'Turn-by-turn Dialogue'}
            </h2>
            <p className="text-xs text-text-tertiary">
              {vi
                ? `${turns.length} lượt phản hồi đã được ghi âm và đối chiếu mục tiêu`
                : `${turns.length} recorded turns evaluated against dialogue goals`}
            </p>
          </div>
        </div>
        <Badge variant="outline" className="rounded-full px-3 py-1 text-xs font-bold">
          {submission.difficulty_chosen || 'MEDIUM'}
        </Badge>
      </div>

      <div className="space-y-4">
        {turns.map((storedTurn) => {
          const aiTurn = evaluation?.turn_evaluations?.find(
            (row) => row.turn_number === storedTurn.turn_number
          )
          const savedAudio = storedTurn.audio_data?.startsWith('data:audio/')
            ? storedTurn.audio_data
            : undefined
          const audioUrl = storedTurn.audio_url?.startsWith('blob:')
            ? savedAudio
            : storedTurn.audio_url || savedAudio
          const goalAccomplished = aiTurn?.goal_accomplished ?? storedTurn.goal_accomplished
          const userTranscription = aiTurn?.user_transcript ?? storedTurn.user_transcription
          const betterAlternative = aiTurn?.better_alternative ?? storedTurn.better_alternative
          const feedback = aiTurn?.feedback ?? storedTurn.feedback
          const turnScenario = exercise.dialogue_scenario?.turns.find(
            (t) => t.turn_number === storedTurn.turn_number
          )
          const isGoalMet = goalAccomplished === 'YES'

          return (
            <article
              key={storedTurn.turn_number}
              className="rounded-2xl border border-border/80 bg-surface-subtle/35 p-4 sm:p-5 space-y-3 transition-colors hover:border-primary/30"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-7 items-center rounded-lg bg-primary/10 px-2.5 text-xs font-extrabold text-primary">
                    {vi ? 'Lượt' : 'Turn'} {storedTurn.turn_number}
                  </span>
                  <span className="text-sm font-bold text-text-primary">
                    {turnScenario?.speaker_name || (vi ? 'Bạn nói' : 'Your turn')}
                  </span>
                </div>

                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                    isGoalMet
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300'
                  }`}
                >
                  {isGoalMet ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                  <span>
                    {isGoalMet
                      ? vi
                        ? 'Đạt mục tiêu'
                        : 'Goal met'
                      : vi
                        ? 'Cần cải thiện'
                        : 'Needs work'}
                  </span>
                </span>
              </div>

              {turnScenario?.user_guidance && (
                <div className="flex items-start gap-2 rounded-xl bg-surface/80 px-3.5 py-2.5 text-xs text-text-secondary border border-border/60">
                  <Target size={14} className="mt-0.5 shrink-0 text-primary" />
                  <p className="leading-relaxed">
                    <strong className="font-bold text-text-primary">
                      {vi ? 'Mục tiêu: ' : 'Goal: '}
                    </strong>
                    {turnScenario.user_guidance.turn_goal_vi || turnScenario.user_guidance.goal_vi}
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-border/70 bg-surface px-4 py-3 text-sm leading-relaxed text-text-primary shadow-2xs">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-text-tertiary">
                  {vi ? 'Câu trả lời của bạn' : 'Your response'}
                </span>
                <p className="font-medium">
                  &ldquo;{userTranscription || (vi ? '[Không ghi nhận câu thoại]' : '[No speech detected]')}&rdquo;
                </p>
              </div>

              {betterAlternative && (
                <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-3 text-xs sm:text-sm text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/35 dark:text-indigo-200">
                  <Sparkles size={15} className="mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                  <div className="space-y-0.5 leading-relaxed">
                    <span className="block text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                      {vi ? 'Diễn đạt tự nhiên hơn' : 'Better phrasing'}
                    </span>
                    <p className="font-medium">{betterAlternative}</p>
                  </div>
                </div>
              )}

              {feedback && (
                <p className="text-xs sm:text-sm leading-relaxed text-text-secondary">
                  {feedback}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60">
                {(audioUrl || storedTurn.recording_media_id) && (
                  <button
                    type="button"
                    onClick={() =>
                      onPlayTurnAudio(
                        `user-${storedTurn.turn_number}`,
                        audioUrl,
                        storedTurn.recording_media_id
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary/10 px-3.5 py-2 text-xs font-bold text-primary transition hover:bg-primary hover:text-white cursor-pointer"
                  >
                    {playingTurnKey === `user-${storedTurn.turn_number}` ? (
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
                      onPlayTurnBotModel(
                        `bot-${storedTurn.turn_number}`,
                        turnScenario.text_en,
                        turnScenario.prompt_audio_id
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border/80 bg-surface px-3.5 py-2 text-xs font-semibold text-text-secondary transition hover:border-primary/40 hover:text-primary cursor-pointer"
                  >
                    {playingTurnKey === `bot-${storedTurn.turn_number}` ? (
                      <>
                        <Pause size={13} className="text-primary animate-pulse" />
                        <span className="font-bold text-primary">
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
            </article>
          )
        })}
      </div>
    </section>
  )
}
