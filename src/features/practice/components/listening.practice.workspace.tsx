// Không gian làm bài luyện nghe thực hành với điều khiển tốc độ và lưu tiến độ.
'use client'

import { PracticeKeyboard, PracticeOptionKey } from '@/features/practice/components/practice.keyboard'
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ChevronLeft, ChevronRight, RotateCcw, Play, Pause, Clock, Loader2, Volume2, CheckCircle2, Send } from 'lucide-react'
import { Button } from '@/components/button'
import { AppSelect } from '@/components/select'
import { AnimatedTimer } from '@/components/animated.timer'
import { PracticeExitConfirmModal } from '@/features/practice/components/practice.exit-confirm.modal'
import { ListeningSavedResult } from '@/features/practice/components/listening.saved.result'
import { ListeningSetupCard, type ListeningSetupPreview } from '@/features/practice/components/listening.setup.card'
import { ListeningSessionSidebar } from '@/features/practice/components/listening.session.sidebar'
import { useListeningMedia } from '@/features/practice/hooks/use.listening.media'
import { fixInfinityDuration, useSeekableAudioSrc } from '@/utils/seekable-audio'
import { listeningLifecycleService } from '@/features/practice/services/listening-lifecycle.service'
import { useListeningLifecycle } from '@/features/practice/hooks/use.listening.lifecycle'
import type {
  ListeningGroup,
  ListeningKind,
} from '@/features/practice/types/listening-lifecycle'

function LiveDictationInput({ sessionId, blankKey, label, value, limit, disabled, inputRef, onNext, onChange }: {
  sessionId: string; blankKey: string; label: string; value: string; limit?: number; disabled: boolean; inputRef?: (node: HTMLInputElement | null) => void; onNext?: () => void; onChange: (value: string) => void
}) {
  const [feedback, setFeedback] = useState<{ answer: string; correct: boolean } | null>(null)
  const [unavailable, setUnavailable] = useState(false)
  const composing = useRef(false)
  const normalized = value.normalize('NFC')
  useEffect(() => {
    if (!limit || normalized.length !== limit || disabled) return
    let active = true
    const timer = window.setTimeout(() => {
      void listeningLifecycleService.checkBlank(sessionId, blankKey, normalized).then(result => {
        if (active) { setFeedback({ answer: normalized, correct: result.is_correct }); setUnavailable(false) }
      }).catch(() => { if (active) setUnavailable(true) })
    }, 350)
    return () => { active = false; clearTimeout(timer) }
  }, [sessionId, blankKey, normalized, limit, disabled])
  const current = feedback?.answer === normalized && limit === normalized.length ? feedback : null
  const update = (text: string) => {
    const trimmed = limit ? text.normalize('NFC').slice(0, limit) : text
    onChange(trimmed)
    if (limit && trimmed.length === limit && normalized.length < limit) {
      onNext?.()
    }
  }
  return <div className="min-w-0 w-full sm:w-72">
    <input ref={inputRef} aria-label={label} aria-invalid={current ? !current.correct : undefined} value={value} disabled={disabled} maxLength={3000}
      onCompositionStart={() => { composing.current = true }} onCompositionEnd={event => { composing.current = false; update(event.currentTarget.value) }}
      onChange={event => { setUnavailable(false); if (composing.current) onChange(event.target.value); else update(event.target.value) }}
      className={`w-full rounded-lg border bg-surface-subtle p-3 ${current ? current.correct ? 'border-success text-success' : 'border-red-500' : 'border-border'}`} />
    {unavailable && !current && <span className="text-xs text-text-secondary" role="status">Chưa kiểm tra được, hãy thử sửa lại.</span>}
  </div>
}

export function ListeningPracticeWorkspace({
  kind,
  exerciseId,
  resumeId,
  title,
  preview,
  filters,
  onStarted,
  onBack,
}: {
  kind: ListeningKind
  exerciseId?: string
  resumeId?: string
  title?: string
  preview?: ListeningSetupPreview
  filters: {
    context_id?: string
    cefr_level?: string
    difficulty?: string
    subtype?: string
  }
  onStarted: (id: string) => void
  onBack: () => void
}) {
  const { i18n } = useTranslation(),
    vi = i18n.language === 'vi'
  const [preset, setPreset] = useState('standard')
  const [difficulty, setDifficulty] = useState('MEDIUM')
  const practice = useListeningLifecycle(kind, resumeId, onStarted)
  const { session, draft, result, busy, error, saveStatus, elapsedSeconds } =
    practice
  const [showExit,setShowExit]=useState(false)
  const blankInputs = useRef<Record<string, HTMLInputElement | null>>({})
  const multiQuestionGroup = kind === 'part3' || kind === 'part4'
  const group = session?.groups[draft.current_index]
  const expired = false
  const [hints, setHints] = useState<
    Record<string, { hint: string; hints_remaining: number }>
  >({})
  const [hintBusy, setHintBusy] = useState(''),
    [hintError, setHintError] = useState('')
  const requestHint = async (key: string) => {
    if (!session || hintBusy || busy) return
    setHintBusy(key)
    setHintError('')
    try {
      const next = await listeningLifecycleService.hint(session.id, key)
      setHints((previous) => ({ ...previous, [key]: next }))
      await practice.refreshSession()
    } catch (failure) {
      setHintError(
        failure instanceof Error ? failure.message : 'Không lấy được gợi ý',
      )
    } finally {
      setHintBusy('')
    }
  }

  const leave = async () => {
    if (session && !result) {
      try {
        await practice.save()
      } catch {
        return
      }
    }
    onBack()
  }
  const resolvedTitle =
    title ||
    session?.title ||
    (kind === 'dictation'
      ? vi
        ? 'Nghe chép chính tả'
        : 'Dictation'
      : kind.replace('part', 'Part '))

  if (session && result) {
    const retryExerciseId = exerciseId || session.exerciseId
    const retryPreset = session.preset || preset
    const retryDifficulty = session.difficulty || difficulty
    const canRetry = kind !== 'dictation' || Boolean(retryExerciseId)
    return (
      <main className="w-full px-4 py-3 sm:px-6 lg:px-8 flex flex-col lg:h-[calc(100dvh-72px)] lg:overflow-hidden">
        <ListeningSavedResult
          result={result}
          vi={vi}
          onBack={onBack}
          onRetry={
            canRetry
              ? () => void practice.start(retryExerciseId, filters, retryPreset, retryDifficulty)
              : undefined
          }
          kind={kind}
          title={title}
        />
      </main>
    )
  }

  const hasPhoto = Boolean(
    session && group?.image && (group.showImageBefore || group.hasListened),
  )

  const groupIndexBadge = session
    ? `${
        kind === 'dictation'
          ? vi
            ? 'Đoạn'
            : 'Segment'
          : kind === 'part3' || kind === 'part4'
          ? vi
            ? 'Nhóm'
            : 'Group'
          : vi
          ? 'Câu'
          : 'Question'
      } ${draft.current_index + 1}/${session.groups.length}`
    : null

  const headerSlot = (
    <>
      <div className="flex min-w-0 items-center gap-2.5">
        <Button
          data-practice-action="exit"
          variant="outline"
          disabled={busy}
          onClick={() => (session ? setShowExit(true) : void leave())}
          className="h-9 shrink-0 gap-1.5 rounded-xl border-border/90 bg-card px-3.5 text-xs font-semibold text-text-secondary shadow-2xs transition-all hover:border-primary/40 hover:text-text-primary cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {session
            ? vi
              ? 'Lưu và quay lại'
              : 'Save and go back'
            : vi
            ? 'Quay lại'
            : 'Back'}
        </Button>

        {session && (
          <div className="hidden md:flex min-w-0 items-center gap-2 border-l border-border/80 pl-2.5">
            <h1 className="truncate text-sm font-extrabold tracking-tight text-text-primary">
              {resolvedTitle}
            </h1>
            {groupIndexBadge && (
              <span className="inline-flex shrink-0 items-center rounded-full border border-indigo-200/80 bg-indigo-50/80 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-950/40 dark:text-indigo-300">
                {groupIndexBadge}
              </span>
            )}
          </div>
        )}
      </div>

      {session && (
        <div className="flex flex-wrap items-center gap-2">
          <span
            role="status"
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
              saveStatus === 'error'
                ? 'border-red-200 bg-red-50 text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400'
                : saveStatus === 'saved'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-400'
                : 'border-border bg-card text-text-secondary'
            }`}
          >
            {saveStatus === 'saved' && (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            {saveStatus === 'saving'
              ? vi
                ? 'Đang lưu tiến độ…'
                : 'Saving progress…'
              : saveStatus === 'saved'
              ? vi
                ? 'Đã lưu tiến độ'
                : 'Progress saved'
              : saveStatus === 'error'
              ? vi
                ? 'Chưa đồng bộ được tiến độ'
                : 'Progress not synced'
              : vi
              ? 'Tự động lưu tiến độ'
              : 'Progress saves automatically'}
          </span>
          <div className="flex h-9 items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300">
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <AnimatedTimer
              seconds={elapsedSeconds}
              showIcon={false}
              size="sm"
              isWarningThreshold={0}
              className="border-0 bg-transparent p-0 font-mono text-xs font-bold text-inherit shadow-none"
            />
          </div>
        </div>
      )}
    </>
  )

  const audioDeck = group && session ? (
    <div className="shrink-0 rounded-2xl border border-indigo-200/75 bg-gradient-to-br from-indigo-50/55 via-white to-sky-50/45 dark:border-indigo-500/20 dark:from-indigo-950/30 dark:via-slate-900 dark:to-slate-900 p-3.5 space-y-2.5 shadow-2xs">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{vi ? 'Trình phát bài nghe' : 'Audio Player'}</span>
        </span>
        <div className="flex items-center gap-1.5 text-xs text-text-secondary">
          <span className="font-semibold text-[11px]">{vi ? 'Tốc độ:' : 'Speed:'}</span>
          <AppSelect
            ariaLabel={vi ? 'Tốc độ' : 'Speed'}
            value={String(draft.playback_speed)}
            disabled={busy || expired}
            onChange={(val) =>
              practice.update({
                playback_speed: Number(val),
              })
            }
            options={[0.5, 0.75, 1, 1.25, 1.5].map((speed) => ({
              value: String(speed),
              label: `${speed}×`,
            }))}
            size="sm"
          />
        </div>
      </div>
      <ListeningSegmentAudio
        key={group.id}
        group={group}
        position={draft.audio_position}
        speed={draft.playback_speed}
        onPosition={practice.position}
        kind={kind}
        sessionId={session.id}
        onRefresh={practice.refreshSession}
        disabled={busy || expired}
        onPrevious={
          draft.current_index > 0
            ? () =>
                practice.update({
                  current_index: draft.current_index - 1,
                  audio_position: session.groups[draft.current_index - 1].start,
                })
            : undefined
        }
        onNext={
          draft.current_index < session.groups.length - 1
            ? () =>
                practice.update({
                  current_index: draft.current_index + 1,
                  audio_position: session.groups[draft.current_index + 1].start,
                })
            : undefined
        }
      />
    </div>
  ) : null

  const questionsBlock = group && session ? (
    <>
      {(kind === 'part3' || kind === 'part4') && (
        <h2 className="text-sm font-bold text-text-primary">{group.title}</h2>
      )}
      {group.dialogue && group.dialogue.length > 0 && (
        <div className="rounded-xl border border-border/70 bg-surface-subtle/60 p-3.5 space-y-1.5 text-xs sm:text-sm">
          {group.dialogue.map((line, index) => (
            <p key={index}>
              <span className="text-text-tertiary">
                {line.start_time}–{line.end_time}s{' '}
              </span>
              {line.text}
              {vi && line.text_vi ? (
                <span className="block text-xs text-text-secondary">
                  {line.text_vi}
                </span>
              ) : null}
            </p>
          ))}
        </div>
      )}
      {group.completed && (
        <p role="status" className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {vi
            ? 'Đoạn đã kiểm tra; đáp án được khóa.'
            : 'Segment checked; answers are locked.'}
        </p>
      )}
      {kind === 'dictation' && (
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-text-secondary">
          {vi ? 'Điền những gì bạn nghe được' : 'Fill in what you hear'}
        </p>
      )}
      {group.preview && (
        <p className="rounded-xl border border-border bg-surface p-3.5 text-sm leading-7 text-text-primary whitespace-pre-wrap">
          {group.preview}
        </p>
      )}
      {group.blanks.map((blank, blankIdx) => {
        const checked = group.checkedResult?.answers?.find(
          (answer) => answer.blank_index === Number(blank.key.split('_')[1]),
        )
        return (
          <div
            key={blank.key}
            className="flex flex-wrap items-center gap-2.5 text-sm text-text-primary"
          >
            {vi ? 'Ô' : 'Blank'} {blank.label}
            {blank.firstLetter && (
              <span className="text-xs text-text-tertiary">
                {vi ? 'Bắt đầu bằng' : 'Starts with'} {blank.firstLetter}
              </span>
            )}
            {blank.length !== undefined && (
              <span className="text-xs text-text-tertiary">
                {blank.length} {vi ? 'ký tự' : 'characters'}
              </span>
            )}
            {checked ? (
              <div
                role="group"
                aria-label={`${vi ? 'Kết quả ô' : 'Result for blank'} ${blank.label}`}
                className={`flex min-h-11 min-w-0 w-full sm:w-72 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border bg-surface-subtle px-3 py-2 ${
                  checked.is_correct ? 'border-success' : 'border-red-500'
                }`}
              >
                {checked.is_correct ? (
                  <span className="font-medium text-success">
                    {checked.user_answer}
                  </span>
                ) : (
                  <>
                    <span className="text-red-600 line-through decoration-2">
                      {checked.user_answer || (vi ? 'Bỏ trống' : 'No answer')}
                    </span>
                    <span
                      aria-label={vi ? 'Đáp án đúng' : 'Correct answer'}
                      className="font-semibold text-success"
                    >
                      {checked.correct_answer}
                    </span>
                  </>
                )}
              </div>
            ) : (
              <LiveDictationInput
                sessionId={session.id}
                blankKey={blank.key}
                label={`${vi ? 'Ô' : 'Blank'} ${blank.label}`}
                limit={blank.inputLength}
                value={draft.answers[blank.key] || ''}
                disabled={busy || expired || Boolean(group.completed)}
                inputRef={(node) => {
                  blankInputs.current[blank.key] = node
                }}
                onNext={() => {
                  const nextBlank = group.blanks[blankIdx + 1]
                  if (nextBlank) blankInputs.current[nextBlank.key]?.focus()
                }}
                onChange={(value) =>
                  practice.update({
                    answers: {
                      ...draft.answers,
                      [blank.key]: value,
                    },
                  })
                }
              />
            )}
            {!group.completed && (
              <Button
                size="sm"
                variant="outline"
                disabled={
                  busy ||
                  expired ||
                  session.settings?.enable_hints === false ||
                  Boolean(hintBusy) ||
                  Boolean(group.completed) ||
                  blank.hintsAvailable <= 0
                }
                aria-label={`${vi ? 'Gợi ý ô' : 'Hint for blank'} ${blank.label}`}
                onClick={() => void requestHint(blank.key)}
              >
                {vi ? 'Gợi ý' : 'Hint'} · {blank.hintsAvailable}
              </Button>
            )}
            {(hints[blank.key]?.hint || blank.hint) && (
              <span role="status" className="text-xs font-semibold text-primary">
                {hints[blank.key]?.hint || blank.hint}
              </span>
            )}
          </div>
        )
      })}
      {(group.showQuestionsBefore || group.hasListened ? group.questions : []).map(
        (question, questionIndex) => (
          <fieldset
            data-practice-question
            tabIndex={-1}
            key={question.key}
            className="space-y-3 rounded-2xl border border-border/90 bg-surface p-3.5 sm:p-4 focus-visible:outline-2 focus-visible:outline-primary data-[keyboard-current]:border-primary/50"
          >
            <legend className="px-2 text-xs sm:text-sm font-extrabold text-text-primary">
              {vi ? 'Câu' : 'Question'} {questionIndex + 1}
              {question.text ? `: ${question.text}` : ''}
            </legend>
            {vi && question.textVi && (
              <p className="text-xs text-text-secondary">{question.textVi}</p>
            )}
            {kind === 'part1' && (
              <p className="text-xs text-text-secondary">
                {vi
                  ? 'Nghe và chọn mô tả phù hợp nhất với bức ảnh.'
                  : 'Listen and choose the description that best matches the photograph.'}
              </p>
            )}
            {kind === 'part2' && (
              <p className="text-xs text-text-secondary">
                {vi
                  ? 'Nghe và chọn câu trả lời phù hợp nhất.'
                  : 'Listen and choose the best response.'}
              </p>
            )}
            <div
              className={`grid gap-2.5 ${
                kind === 'part1'
                  ? hasPhoto
                    ? 'grid-cols-2'
                    : 'grid-cols-2 sm:grid-cols-4'
                  : kind === 'part2'
                  ? 'grid-cols-3'
                  : 'grid-cols-1 sm:grid-cols-2'
              }`}
            >
              {question.options.map((option, optionIndex) => {
                const isSelected = draft.answers[question.key] === option.key
                const isCompactOption = kind === 'part1' || kind === 'part2'
                return (
                  <button
                    data-practice-option={option.key}
                    key={option.key}
                    disabled={busy || expired || Boolean(group.completed)}
                    aria-pressed={isSelected}
                    aria-label={`${option.key}${
                      isCompactOption ? '' : `. ${option.text}`
                    }`}
                    onClick={() =>
                      practice.update({
                        answers: {
                          ...draft.answers,
                          [question.key]: option.key,
                        },
                      })
                    }
                    className={`group flex min-h-[52px] items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50/85 text-indigo-700 shadow-sm shadow-indigo-500/10 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-200'
                        : 'border-border bg-card text-text-primary hover:border-indigo-300 hover:bg-indigo-50/35 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-950/20'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black transition-colors ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-surface-subtle text-text-secondary group-hover:bg-indigo-100 group-hover:text-indigo-700 dark:group-hover:bg-indigo-500/20 dark:group-hover:text-indigo-300'
                      }`}
                    >
                      {option.key}
                    </span>
                    {!isCompactOption && (
                      <span className="flex-1 text-xs sm:text-sm font-medium leading-snug">
                        {option.text}
                      </span>
                    )}
                    <PracticeOptionKey index={optionIndex} />
                  </button>
                )
              })}
            </div>
          </fieldset>
        ),
      )}
    </>
  ) : null

  return (
    <PracticeKeyboard
      as="main"
      withinGroup={multiQuestionGroup}
      enterMode={kind === 'dictation'}
      headerSlot={headerSlot}
      features={[
        'answers',
        'navigate',
        'submit',
        'audio',
        ...(kind === 'dictation' ? ['check' as const] : []),
      ]}
      className={
        session && group
          ? 'w-full px-4 py-3 sm:px-6 lg:px-8 flex flex-col gap-3 lg:h-[calc(100dvh-72px)] lg:overflow-hidden'
          : 'w-full px-4 py-4 sm:px-6 sm:py-5 lg:px-8 space-y-4'
      }
    >
      {!session && !resumeId ? (
        <ListeningSetupCard
          kind={kind}
          preset={preset}
          onPresetChange={setPreset}
          title={resolvedTitle}
          vi={vi}
          busy={busy}
          error={error || undefined}
          isRandomMode={!exerciseId}
          difficulty={difficulty}
          preview={preview}
          onDifficultyChange={setDifficulty}
          onStart={() => void practice.start(exerciseId, filters, preset, difficulty)}
        />
      ) : !session ? (
        <section className="rounded-[24px] border border-border/90 bg-card p-8 shadow-sm">
          <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            {busy && <Loader2 className="h-7 w-7 animate-spin text-primary" aria-hidden="true" />}
            <p className="text-sm font-medium text-text-secondary">
              {busy
                ? vi
                  ? 'Đang phục hồi phiên…'
                  : 'Restoring session…'
                : vi
                ? 'Không tải được phiên. Hãy kiểm tra kết nối và thử lại.'
                : 'Could not restore session. Check your connection and retry.'}
            </p>
            {!busy && (
              <Button onClick={() => window.location.reload()}>
                {vi ? 'Thử lại' : 'Retry'}
              </Button>
            )}
          </div>
        </section>
      ) : (
        group && (
          <div className="grid flex-1 min-h-0 grid-cols-1 gap-3.5 lg:grid-cols-12">
            <section className="lg:col-span-9 flex min-h-0 flex-col overflow-hidden rounded-[22px] border border-border/90 bg-card shadow-sm">
              <div className="h-1 shrink-0 w-full bg-gradient-to-r from-[#232DC4] via-indigo-500 to-sky-500" />

              <div className="flex flex-1 min-h-0 flex-col gap-3 p-4">
                <div className="flex items-center justify-between gap-2 md:hidden shrink-0">
                  <h1 className="truncate text-base font-extrabold text-text-primary">
                    {resolvedTitle}
                  </h1>
                  {groupIndexBadge && (
                    <span className="shrink-0 rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-xs font-extrabold text-indigo-700">
                      {groupIndexBadge}
                    </span>
                  )}
                </div>

                {hintError && (
                  <p role="alert" className="shrink-0 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
                    {hintError}
                  </p>
                )}
                {error && (
                  <div role="alert" className="shrink-0 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400 space-y-1">
                    <p className="font-semibold">{error}</p>
                    <p className="opacity-90">
                      {vi
                        ? 'Đáp án trên màn hình vẫn được giữ. Có thể thử lưu lại hoặc tải bản đã lưu.'
                        : 'Your answers are kept. Retry saving or load the saved version.'}
                    </p>
                  </div>
                )}
                {multiQuestionGroup && (
                  <p className="shrink-0 text-[11px] text-text-secondary">
                    {vi
                      ? '← / →: đổi câu trong nhóm · Shift + ← / →: đổi nhóm. Phím mũi tên đơn không tự chuyển nhóm.'
                      : '← / →: questions in this group · Shift + ← / →: change groups. Plain arrows never change groups.'}
                  </p>
                )}
                {expired && (
                  <p role="status" className="shrink-0 text-xs font-semibold text-amber-600">
                    {vi
                      ? 'Đoạn/câu đã hết thời gian. Chuyển tiếp hoặc nộp bài.'
                      : 'Time is up. Submit to save your results.'}
                  </p>
                )}

                {hasPhoto && group.image ? (
                  <div className="grid flex-1 min-h-0 grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="lg:col-span-6 flex min-h-0 flex-col">
                      <ListeningPracticeImage
                        value={group.image}
                        vi={vi}
                        badge={groupIndexBadge || undefined}
                      />
                    </div>
                    <div className="lg:col-span-6 flex min-h-0 flex-col justify-between gap-3">
                      {audioDeck}
                      <div className="flex flex-1 min-h-0 flex-col justify-center overflow-y-auto pr-0.5 space-y-3">
                        {questionsBlock}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-1 min-h-0 flex-col gap-3">
                    {audioDeck}
                    <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-3">
                      {questionsBlock}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-border/80 bg-surface-subtle/40 px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {multiQuestionGroup && (
                    <Button
                      size="sm"
                      variant="outline"
                      data-practice-action="previous-group"
                      disabled={draft.current_index === 0 || busy}
                      onClick={() =>
                        practice.update({
                          current_index: draft.current_index - 1,
                          audio_position:
                            session.groups[draft.current_index - 1].start,
                        })
                      }
                    >
                      {vi ? 'Nhóm trước' : 'Previous group'}
                      <kbd aria-hidden="true" className="ml-1.5 rounded border border-current/25 px-1 font-mono text-[10px]">
                        Shift + ←
                      </kbd>
                    </Button>
                  )}
                  {multiQuestionGroup &&
                    draft.current_index < session.groups.length - 1 && (
                      <Button
                        size="sm"
                        variant="outline"
                        data-practice-action="next-group"
                        disabled={busy}
                        onClick={() =>
                          practice.update({
                            current_index: draft.current_index + 1,
                            audio_position:
                              session.groups[draft.current_index + 1].start,
                          })
                        }
                      >
                        {vi ? 'Nhóm tiếp theo' : 'Next group'}
                        <kbd aria-hidden="true" className="ml-1.5 rounded border border-current/25 px-1 font-mono text-[10px]">
                          Shift + →
                        </kbd>
                      </Button>
                    )}
                  {!multiQuestionGroup && (
                    <span className="hidden sm:inline text-xs text-text-tertiary">
                      {vi
                        ? 'Luyện theo nhịp của bạn, nghe lại tùy nhu cầu.'
                        : 'Practice at your own pace and replay as needed.'}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  {kind === 'dictation' &&
                    session.settings?.show_answers_immediately &&
                    !group.completed && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy || expired}
                        className="h-9 px-4 rounded-xl"
                        data-practice-action="check"
                        onClick={() => void practice.check()}
                      >
                        {vi ? 'Kiểm tra đoạn' : 'Check segment'}
                      </Button>
                    )}
                  <Button
                    className="h-9 gap-1.5 rounded-xl bg-gradient-to-r from-[#232DC4] via-indigo-600 to-blue-600 px-5 text-xs sm:text-sm font-bold text-white shadow-sm shadow-indigo-600/25 hover:from-indigo-600 hover:to-blue-500 cursor-pointer"
                    data-practice-action="submit"
                    disabled={busy}
                    onClick={() => void practice.submit()}
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    {busy
                      ? vi
                        ? 'Đang lưu…'
                        : 'Saving…'
                      : vi
                      ? 'Nộp bài'
                      : 'Submit'}
                  </Button>
                </div>
              </div>
            </section>

            <div className="lg:col-span-3 flex min-h-0 flex-col">
              <ListeningSessionSidebar
                kind={kind}
                vi={vi}
                groups={session.groups}
                currentIndex={draft.current_index}
                answers={draft.answers}
                busy={busy}
                saveStatus={saveStatus}
                onSelectGroup={(idx) =>
                  practice.update({
                    current_index: idx,
                    audio_position: session.groups[idx].start,
                  })
                }
                onRetrySave={() => void practice.save().catch(() => undefined)}
                onReloadSaved={() => void practice.reload()}
              />
            </div>
          </div>
        )
      )}
      <PracticeExitConfirmModal isOpen={showExit} onClose={()=>setShowExit(false)} onConfirmExit={()=>{setShowExit(false);void leave()}} title={vi?'Lưu và rời bài nghe?':'Save and leave listening?'} description={vi?'Tiến độ sẽ được đồng bộ trước khi quay về danh sách.':'Your progress will be synced before returning to the list.'} savedNotice={vi?'Bạn có thể tiếp tục phiên sau khi lưu thành công.':'Resume this session after saving successfully.'}/>
    </PracticeKeyboard>
  )
}

function ListeningSegmentAudio({
  group,
  position,
  speed,
  onPosition,
  kind,
  sessionId,
  onRefresh,
  disabled,
  onPrevious,
  onNext,
}: {
  group: ListeningGroup
  position: number
  speed: number
  onPosition: (position: number) => void
  kind: ListeningKind
  sessionId: string
  onRefresh: () => Promise<void>
  disabled: boolean
  onPrevious?: () => void
  onNext?: () => void
}) {
  const audio = useRef<HTMLAudioElement>(null)
  const media = useListeningMedia(group.audio)
  const seekableMediaUrl = useSeekableAudioSrc(media.url)
  const { i18n } = useTranslation(),
    vi = i18n.language === 'vi'
  const [playing, setPlaying] = useState(false),
    [pending, setPending] = useState(false),
    [error, setError] = useState('')
  const [state, setState] = useState<{ starts: number; completed: boolean; remaining?: number | null }>({
    starts: group.playCount || 0,
    completed: group.playbackCompleted ?? Boolean(group.hasListened),
    remaining: group.replaysRemaining,
  })
  const completing = useRef(false)
  const requestLock = useRef(false)
  const mounted = useRef(true)
  const authorized = useRef(false)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [completionFailed, setCompletionFailed] = useState(false)
  const clip = useRef({ start: group.start, end: group.end })
  const [mediaTime, setMediaTime] = useState(group.start)
  const [duration, setDuration] = useState(group.end || 0)
  const remaining =
    group.allowReplay === false
      ? 0
      : state.remaining ?? Math.max(0, (group.replayLimit ?? 1) - Math.max(0, state.starts - 1))
  const exhausted = !group.unlimitedReplay && state.completed && remaining <= 0
  useEffect(() => {
    mounted.current = true
    const element = audio.current
    return () => { mounted.current = false; element?.pause() }
  }, [media.url])
  useEffect(() => {
    if (authorized.current || requestLock.current) return
    setState(previous => {
      const next = { starts: group.playCount || 0, completed: group.playbackCompleted ?? Boolean(group.hasListened), remaining: group.replaysRemaining }
      if (next.starts < previous.starts || (next.starts === previous.starts && previous.completed && !next.completed)) return previous
      return { ...next, remaining: next.remaining ?? (next.starts === previous.starts ? previous.remaining : undefined) }
    })
  }, [group.playCount, group.playbackCompleted, group.hasListened, group.replaysRemaining, pending])
  useEffect(() => {
    if (audio.current) audio.current.playbackRate = speed
  }, [speed])
  useEffect(() => {
    if (disabled) {
      audio.current?.pause()
    }
  }, [disabled])
  const complete = async () => {
    if (!authorized.current || completing.current || requestLock.current) return
    completing.current = true
    requestLock.current = true
    setCompletionFailed(false)
    setError('')
    setPending(true)
    audio.current?.pause()
    setPlaying(false)
    try {
      const next = await listeningLifecycleService.playback(
        kind,
        sessionId,
        group.index,
        'complete',
      )
      setState(next)
      authorized.current = false
      setIsAuthorized(false)
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : 'Không lưu được lượt nghe',
      )
      completing.current = false
      setCompletionFailed(true)
    } finally {
      try { await onRefresh() } catch { setPending(false) }
      requestLock.current = false
      setPending(false)
    }
  }
  const play = async (selected?: { start_time: number; end_time: number }) => {
    const element = audio.current
    if (!element || requestLock.current || pending || disabled || completionFailed) return
    if (playing && !selected) {
      element.pause()
      return
    }
    if (exhausted) return
    if (selected && !group.unlimitedReplay && state.starts > 0 && remaining <= 0) return
    requestLock.current = true
    setPending(true)
    setError('')
    try {
      if (selected && authorized.current) {
        element.pause()
        const completed = await listeningLifecycleService.playback(
          kind,
          sessionId,
          group.index,
          'complete',
        )
        setState(completed)
        authorized.current = false
        setIsAuthorized(false)
      }
      if (selected)
        clip.current = { start: selected.start_time, end: selected.end_time }
      else if (!authorized.current)
        clip.current = { start: group.start, end: group.end }
      if (!authorized.current) {
        const next = await listeningLifecycleService.playback(
          kind,
          sessionId,
          group.index,
          'start',
        )
        setState(next)
        authorized.current = true
        setIsAuthorized(true)
        completing.current = false
        if (
          selected ||
          state.completed ||
          next.starts > state.starts ||
          element.ended ||
          (clip.current.end !== undefined &&
            element.currentTime >= clip.current.end)
        )
          element.currentTime = clip.current.start
      }
      if (!mounted.current) return
      element.playbackRate = speed
      await element.play()
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : 'Không phát được audio',
      )
      try { await onRefresh() } catch { setPending(false) }
    } finally {
      requestLock.current = false
      setPending(false)
    }
  }
  if (!group.audio)
    return (
      <p role="alert">{vi ? 'Audio chưa khả dụng' : 'Audio unavailable'}</p>
    )
  if (!media.url)
    return (
      <Button disabled={!media.ready} onClick={media.retry}>
        {vi ? 'Tải lại audio' : 'Retry audio'}
      </Button>
    )
  return (
    <div data-practice-media tabIndex={0} aria-label={vi ? "Trình phát audio · Space để phát/tạm dừng" : "Audio player · Space to play/pause"} className="space-y-2 rounded-lg focus-visible:outline-2 focus-visible:outline-primary">
      <audio
        ref={audio}
        src={seekableMediaUrl}
        preload="metadata"
        onLoadedMetadata={(event) => {
          if (!Number.isFinite(event.currentTarget.duration)) {
            fixInfinityDuration(event.currentTarget)
          }
          const resolvedDuration = Number.isFinite(event.currentTarget.duration)
            ? event.currentTarget.duration
            : 0
          setDuration(group.end ?? resolvedDuration)
          event.currentTarget.currentTime = Math.max(
            group.start,
            Math.min(
              position || group.start,
              group.end ?? resolvedDuration,
            ),
          )
          event.currentTarget.playbackRate = speed
        }}
        onDurationChange={(event) => {
          if (Number.isFinite(event.currentTarget.duration)) {
            setDuration(group.end ?? event.currentTarget.duration)
          }
        }}
        onPlay={(event) => {
          if (!authorized.current || disabled) event.currentTarget.pause()
          else setPlaying(true)
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => void complete()}
        onTimeUpdate={(event) => {
          const element = event.currentTarget
          const end = clip.current.end
          if (end !== undefined && element.currentTime >= end) {
            element.pause()
            if (element.currentTime > end) element.currentTime = end
            if (authorized.current) void complete()
          }
          setMediaTime(element.currentTime)
          onPosition(element.currentTime)
        }}
        onSeeking={(event) => {
          const element = event.currentTarget
          if (element.currentTime < clip.current.start)
            element.currentTime = clip.current.start
          if (
            clip.current.end !== undefined &&
            element.currentTime > clip.current.end
          )
            element.currentTime = clip.current.end
        }}
        onError={() => {
          setError(
            vi
              ? 'Không tải được audio. Thử phát lại.'
              : 'Could not load audio. Try again.',
          )
        }}
      />
      <div className="flex items-center gap-2.5">
        <input
          type="range"
          min={group.start}
          max={Math.max(group.start + 0.1, group.end ?? duration)}
          step={0.1}
          value={Math.min(
            Math.max(mediaTime, group.start),
            Math.max(group.start + 0.1, group.end ?? duration),
          )}
          disabled={disabled || pending || completionFailed || (!isAuthorized && exhausted)}
          onChange={(event) => {
            const targetTime = Number(event.target.value)
            if (audio.current) {
              audio.current.currentTime = targetTime
            }
            setMediaTime(targetTime)
            onPosition(targetTime)
          }}
          aria-label={vi ? 'Tua tiến độ audio' : 'Seek audio progress'}
          className="h-1.5 w-full cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-60"
        />
        <span className="shrink-0 text-[11px] font-mono text-text-secondary tabular-nums">
          {Math.floor(Math.max(0, mediaTime - group.start) / 60)}:
          {String(Math.floor(Math.max(0, mediaTime - group.start) % 60)).padStart(2, '0')}
          {' / '}
          {Math.floor(Math.max(0, (group.end ?? duration) - group.start) / 60)}:
          {String(Math.floor(Math.max(0, (group.end ?? duration) - group.start) % 60)).padStart(2, '0')}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl" data-practice-action={kind === 'part3' || kind === 'part4' ? undefined : 'previous'} aria-label={kind === 'dictation' ? (vi ? 'Đoạn trước' : 'Previous segment') : kind === 'part3' || kind === 'part4' ? (vi ? 'Audio: nhóm trước' : 'Audio: previous group') : (vi ? 'Câu trước' : 'Previous question')} title={vi ? 'Trước' : 'Previous'} disabled={disabled || pending || !onPrevious} onClick={onPrevious}><ChevronLeft className="h-4 w-4" aria-hidden="true" /></Button>
        <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl" aria-label={vi ? 'Nghe lại từ đầu' : 'Replay from beginning'} title={vi ? 'Nghe lại từ đầu' : 'Replay from beginning'} disabled={disabled || pending || completionFailed || (!group.unlimitedReplay && state.starts > 0 && remaining <= 0)} onClick={() => void play({ start_time: group.start, end_time: group.end ?? duration })}><RotateCcw className="h-4 w-4" aria-hidden="true" /></Button>
        <Button size="icon" className="h-10 w-10 rounded-full bg-indigo-600 text-white shadow-md shadow-indigo-600/25 hover:bg-indigo-500" aria-label={playing ? (vi ? 'Tạm dừng' : 'Pause') : kind !== 'dictation' && state.completed ? (vi ? 'Nghe lại' : 'Replay') : (vi ? 'Phát audio' : 'Play audio')} title={playing ? (vi ? 'Tạm dừng' : 'Pause') : kind !== 'dictation' && state.completed ? (vi ? 'Nghe lại' : 'Replay') : (vi ? 'Phát audio' : 'Play audio')} disabled={pending || disabled || completionFailed || (!playing && exhausted)} data-practice-action="play" onClick={() => void play()}>{playing ? <Pause className="h-4 w-4 fill-current" aria-hidden="true" /> : <Play className="h-4 w-4 fill-current ml-0.5" aria-hidden="true" />}</Button>
        <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl" data-practice-action={kind === 'part3' || kind === 'part4' ? undefined : 'next'} aria-label={kind === 'dictation' ? (vi ? 'Đoạn tiếp' : 'Next segment') : kind === 'part3' || kind === 'part4' ? (vi ? 'Audio: nhóm tiếp theo' : 'Audio: next group') : (vi ? 'Câu tiếp' : 'Next question')} title={vi ? 'Tiếp theo' : 'Next'} disabled={disabled || pending || !onNext} onClick={onNext}><ChevronRight className="h-4 w-4" aria-hidden="true" /></Button>
        {!group.unlimitedReplay && <span className="ml-2 rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-text-secondary border border-border">{vi ? 'Lượt nghe lại còn:' : 'Replays remaining:'} {remaining}</span>}
      </div>
      {group.dialogue && group.dialogue.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {group.dialogue.map((line, index) => (
            <Button
              key={index}
              size="sm"
              variant="outline"
              disabled={disabled || pending || completionFailed || (!group.unlimitedReplay && state.starts > 0 && remaining <= 0)}
              onClick={() => void play(line)}
            >
              {vi ? 'Nghe đoạn' : 'Play segment'} {index + 1} ·{' '}
              {line.start_time}–{line.end_time}s
            </Button>
          ))}
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-500">
          {error}{' '}
          {((!exhausted && !disabled) || completionFailed) && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              if (completionFailed) { void complete(); return }
              audio.current?.load()
              media.retry()
              setError('')
            }}
          >
            {vi ? 'Thử lại audio' : 'Retry audio'}
          </Button>
          )}
        </p>
      )}
    </div>
  )
}

function ListeningPracticeImage({
  value,
  vi,
  badge,
}: {
  value: string
  vi: boolean
  badge?: string
}) {
  const media = useListeningMedia(value)
  if (!media.url)
    return (
      <div className="flex flex-1 min-h-[220px] items-center justify-center rounded-2xl border border-dashed border-border bg-surface-subtle/50 p-4">
        <p className="text-xs font-medium text-text-secondary">
          {vi
            ? 'Ảnh đang tải hoặc chưa khả dụng.'
            : 'Image is loading or unavailable.'}
        </p>
      </div>
    )
  return (
    <div className="relative flex-1 min-h-[220px] overflow-hidden rounded-2xl border border-border/90 bg-slate-950/[0.035] dark:bg-slate-950/70">
      {badge && (
        <span className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center rounded-full bg-slate-900/75 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white backdrop-blur-xs shadow-xs">
          TOEIC PART 1 · {badge}
        </span>
      )}
      <Image
        fill
        unoptimized
        sizes="(min-width: 1024px) 38vw, 100vw"
        src={media.url}
        alt={vi ? 'Ảnh câu hỏi Listening' : 'Listening photograph'}
        className="object-contain p-2.5"
      />
    </div>
  )
}
