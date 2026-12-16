// Không gian làm bài luyện nghe thực hành với điều khiển tốc độ và lưu tiến độ.
'use client'

import { PracticeKeyboard, PracticeOptionKey } from '@/features/practice/components/practice.keyboard'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import Image from 'next/image'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, ArrowLeft, ChevronLeft, ChevronRight, RotateCcw, Play, Pause, Clock, Loader2, CheckCircle2, Send, Lightbulb } from 'lucide-react'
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
import { playLearningSoundEffect } from '@/lib/learning.sound.effects'
import { runBypassingNavigationGuard, useNavigationGuard } from '@/lib/navigation.guard'
import type {
  ListeningGroup,
  ListeningKind,
} from '@/features/practice/types/listening-lifecycle'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

function LiveDictationInput({
  sessionId,
  blankKey,
  label,
  value,
  limit,
  shownLength,
  placeholder,
  disabled,
  inputRef,
  onFocus,
  onPrev,
  onNext,
  onChange,
}: {
  sessionId: string
  blankKey: string
  label: string
  value: string
  limit?: number
  shownLength?: number
  placeholder?: string
  disabled: boolean
  inputRef?: (node: HTMLInputElement | null) => void
  onFocus?: () => void
  onPrev?: () => void
  onNext?: () => void
  onChange: (value: string) => void
}) {
  useUiLanguage()
  const [feedback, setFeedback] = useState<{ answer: string; correct: boolean } | null>(null)
  const [unavailable, setUnavailable] = useState(false)
  const composing = useRef(false)
  const normalized = value.normalize('NFC')

  useEffect(() => {
    if (!limit || normalized.length !== limit || disabled) return
    let active = true
    const timer = window.setTimeout(() => {
      void listeningLifecycleService
        .checkBlank(sessionId, blankKey, normalized)
        .then((result) => {
          if (active) {
            setFeedback({ answer: normalized, correct: result.is_correct })
            setUnavailable(false)
            playLearningSoundEffect(result.is_correct ? 'correct' : 'incorrect')
          }
        })
        .catch(() => {
          if (active) setUnavailable(true)
        })
    }, 350)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [sessionId, blankKey, normalized, limit, disabled])

  const current =
    feedback?.answer === normalized && limit === normalized.length ? feedback : null

  const update = (text: string) => {
    const trimmed = limit ? text.normalize('NFC').slice(0, limit) : text
    onChange(trimmed)
    if (limit && trimmed.length === limit && normalized.length < limit) {
      onNext?.()
    }
  }

  const isLongSentenceBlank = Boolean(limit && limit > 35)
  const widthCh = Math.min(
    Math.max(
      shownLength ? shownLength + 2 : 7,
      placeholder ? placeholder.length + 2 : 0,
      value.length + 2,
      6,
    ),
    28,
  )

  const stateClass = current
    ? current.correct
      ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-500/[0.08]'
      : 'border-rose-500 text-rose-600 dark:text-rose-400 bg-rose-500/[0.08]'
    : 'border-indigo-300/90 dark:border-indigo-500/60 text-primary hover:border-indigo-500 focus:border-primary focus:bg-primary/[0.06]'

  return (
    <span className={isLongSentenceBlank ? 'block w-full my-2' : 'inline-block align-baseline mx-1.5 my-1'}>
      <input
        ref={inputRef}
        type="text"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-label={label}
        aria-invalid={current ? !current.correct : undefined}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        maxLength={3000}
        style={isLongSentenceBlank ? undefined : { width: `${widthCh}ch` }}
        title={unavailable && !current ? tUi('Chưa kiểm tra được, hãy thử sửa lại.') : undefined}
        onFocus={onFocus}
        onCompositionStart={() => {
          composing.current = true
        }}
        onCompositionEnd={(event) => {
          composing.current = false
          update(event.currentTarget.value)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && onNext) {
            event.preventDefault()
            onNext()
          } else if (event.key === 'Backspace' && value.length === 0 && onPrev) {
            event.preventDefault()
            onPrev()
          }
        }}
        onChange={(event) => {
          setUnavailable(false)
          if (composing.current) onChange(event.target.value)
          else update(event.target.value)
        }}
        className={`${
          isLongSentenceBlank ? 'w-full text-left px-2.5' : 'text-center px-2'
        } inline-block border-0 border-b-2 bg-transparent rounded-t-md py-1 text-xl sm:text-[22px] font-semibold leading-snug outline-none transition-colors placeholder:text-text-tertiary/55 placeholder:font-normal disabled:cursor-not-allowed disabled:opacity-75 ${stateClass}`}
      />
    </span>
  )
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
    grammar_knowledge_id?: string
    cefr_level?: string
    difficulty?: string
    subtype?: string
  }
  onStarted: (id: string) => void
  onBack: () => void
}) {
  useUiLanguage()
  const { i18n } = useTranslation(),
    vi = i18n.language === 'vi'
  const [preset, setPreset] = useState('standard')
  const [difficulty, setDifficulty] = useState('MEDIUM')
  const practice = useListeningLifecycle(kind, resumeId, onStarted)
  const { session, draft, result, busy, error, saveStatus, elapsedSeconds } =
    practice
  const [showExit,setShowExit]=useState(false)
  const pendingNavigationRef = useRef<(() => void) | null>(null)
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)
  const continueSubmitRef = useRef<HTMLButtonElement>(null)
  const [focusedBlankKey, setFocusedBlankKey] = useState<string | null>(null)
  const blankInputs = useRef<Record<string, HTMLInputElement | null>>({})
  const multiQuestionGroup = kind === 'part3' || kind === 'part4'
  const group = session?.groups[draft.current_index]
  const expired = false

  const isGroupFinished = (target: ListeningGroup) => {
    if (target.completed) return true
    if (target.blanks.length > 0) {
      return target.blanks.every((b) => Boolean((draft.answers[b.key] || '').trim()))
    }
    if (target.questions.length > 0) {
      return target.questions.every((q) => Boolean((draft.answers[q.key] || '').trim()))
    }
    return false
  }

  const maxUnlockedIndex = (() => {
    if (!session) return 0
    if (kind !== 'dictation') return session.groups.length - 1
    let highest = 0
    for (let i = 0; i < session.groups.length; i++) {
      highest = i
      if (!isGroupFinished(session.groups[i])) break
    }
    return Math.max(highest, draft.current_index)
  })()

  const finishedGroupsCount = session
    ? session.groups.filter((g) => isGroupFinished(g)).length
    : 0
  const unfinishedGroupsCount = session
    ? session.groups.length - finishedGroupsCount
    : 0
  const remainingUnfilledCount = session
    ? session.groups.reduce((sum, g) => {
        if (g.completed) return sum
        const keys =
          g.blanks.length > 0
            ? g.blanks.map((b) => b.key)
            : g.questions.map((q) => q.key)
        return sum + keys.filter((k) => !(draft.answers[k] || '').trim()).length
      }, 0)
    : 0

  const handleSubmitClick = () => {
    if (!session || busy) return
    if (unfinishedGroupsCount > 0 || remainingUnfilledCount > 0) {
      setShowSubmitConfirm(true)
      return
    }
    void practice.submit()
  }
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
      blankInputs.current[key]?.focus({ preventScroll: true })
    } catch (failure) {
      setHintError(
        failure instanceof Error ? failure.message : tUi('Không lấy được gợi ý'),
      )
    } finally {
      setHintBusy('')
    }
  }

  useNavigationGuard({
    active: Boolean(session && !result),
    beforeUnload: false,
    onAttemptLeave: (proceed) => {
      pendingNavigationRef.current = proceed
      setShowExit(true)
    },
  })

  const leave = async () => {
    if (session && !result) {
      try {
        await practice.save()
      } catch {
        pendingNavigationRef.current = null
        return
      }
    }
    const proceed = pendingNavigationRef.current
    pendingNavigationRef.current = null
    if (proceed) {
      proceed()
    } else {
      runBypassingNavigationGuard(onBack)
    }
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
          onClick={() => {
            pendingNavigationRef.current = null
            if (session) setShowExit(true)
            else void leave()
          }}
          className="h-9 shrink-0 gap-1.5 rounded-xl border-border/90 bg-card px-3.5 text-xs font-semibold text-text-secondary shadow-2xs transition-all hover:border-primary/40 hover:text-text-primary cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {session
            ? vi
              ? 'Thoát bài nghe'
              : 'Exit listening'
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

  const nextSegmentLocked =
    Boolean(session) &&
    kind === 'dictation' &&
    draft.current_index < (session?.groups.length || 0) - 1 &&
    draft.current_index >= maxUnlockedIndex

  const speedControl = session ? (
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
  ) : null

  const audioDeck = group && session ? (
    <div className="shrink-0 rounded-2xl border border-indigo-200/75 bg-gradient-to-br from-indigo-50/55 via-white to-sky-50/45 dark:border-indigo-500/20 dark:from-indigo-950/30 dark:via-slate-900 dark:to-slate-900 p-3.5 shadow-2xs">
      <ListeningSegmentAudio
        key={group.id}
        group={group}
        position={draft.audio_position}
        speed={draft.playback_speed}
        speedControl={speedControl}
        onPosition={practice.position}
        kind={kind}
        sessionId={session.id}
        onRefresh={practice.refreshSession}
        disabled={busy || expired}
        nextLocked={nextSegmentLocked}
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
          draft.current_index < session.groups.length - 1 &&
          draft.current_index < maxUnlockedIndex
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
      {kind === 'dictation' && (() => {
        const activeBlankIdx = (() => {
          const byFocus = group.blanks.findIndex((b) => b.key === focusedBlankKey)
          if (byFocus >= 0) return byFocus
          const firstEmpty = group.blanks.findIndex((b) => !(draft.answers[b.key] || '').trim())
          return firstEmpty >= 0 ? firstEmpty : 0
        })()
        const activeBlank = group.blanks[activeBlankIdx]
        const filledBlanksCount = group.blanks.filter((b) => Boolean((draft.answers[b.key] || '').trim())).length
        const activeRevealedHint = activeBlank
          ? hints[activeBlank.key]?.hint || activeBlank.hint
          : undefined

        const renderInlineBlank = (blank: ListeningGroup['blanks'][number], blankIdx: number) => {
          const checked = group.checkedResult?.answers?.find(
            (answer) => answer.blank_index === Number(blank.key.split('_')[1]),
          )
          const revealedHint = hints[blank.key]?.hint || blank.hint
          const blankPlaceholder =
            revealedHint || (blank.firstLetter ? `${blank.firstLetter}…` : undefined)

          if (checked) {
            return (
              <span
                key={blank.key}
                role="group"
                aria-label={`${vi ? 'Kết quả ô' : 'Result for blank'} ${blank.label}`}
                className={`inline-flex align-baseline items-baseline gap-2 mx-1.5 my-1 rounded-t-md border-b-2 px-2.5 py-1 leading-snug ${
                  checked.is_correct
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-rose-400 bg-rose-500/[0.08]'
                }`}
              >
                {checked.is_correct ? (
                  <span className="font-bold text-emerald-700 dark:text-emerald-300">
                    {checked.user_answer}
                  </span>
                ) : (
                  <>
                    <span className="font-medium text-rose-500 line-through decoration-2">
                      {checked.user_answer || (vi ? 'trống' : 'empty')}
                    </span>
                    <span
                      aria-label={vi ? 'Đáp án đúng' : 'Correct answer'}
                      className="font-bold text-emerald-600 dark:text-emerald-400"
                    >
                      {checked.correct_answer}
                    </span>
                  </>
                )}
              </span>
            )
          }

          return (
            <LiveDictationInput
              key={blank.key}
              sessionId={session.id}
              blankKey={blank.key}
              label={`${vi ? 'Ô' : 'Blank'} ${blank.label}`}
              limit={blank.inputLength}
              shownLength={blank.length}
              placeholder={blankPlaceholder}
              value={draft.answers[blank.key] || ''}
              disabled={busy || expired || Boolean(group.completed)}
              inputRef={(node) => {
                blankInputs.current[blank.key] = node
              }}
              onFocus={() => setFocusedBlankKey(blank.key)}
              onPrev={
                blankIdx > 0
                  ? () => {
                      const prevBlank = group.blanks[blankIdx - 1]
                      if (prevBlank) blankInputs.current[prevBlank.key]?.focus()
                    }
                  : undefined
              }
              onNext={
                blankIdx < group.blanks.length - 1
                  ? () => {
                      const nextBlank = group.blanks[blankIdx + 1]
                      if (nextBlank) blankInputs.current[nextBlank.key]?.focus()
                    }
                  : undefined
              }
              onChange={(value) =>
                practice.update({
                  answers: {
                    ...draft.answers,
                    [blank.key]: value,
                  },
                })
              }
            />
          )
        }

        const previewParts = group.preview ? group.preview.split(/(\[_{2,}\])/g) : []
        const placeholderCount = previewParts.filter((part) => /^\[_{2,}\]$/.test(part)).length
        const canRenderInlineInPassage =
          Boolean(group.preview) &&
          placeholderCount > 0 &&
          placeholderCount === group.blanks.length

        let inlineBlankCursor = 0

        return (
          <div className="space-y-3">
            {/* Thanh tiêu đề + tiến độ + gợi ý cho ô đang nhập */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-text-secondary">
                  {vi ? 'Điền những gì bạn nghe được' : 'Fill in what you hear'}
                </p>
                {group.blanks.length > 0 && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                      filledBlanksCount === group.blanks.length
                        ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                        : 'bg-surface-subtle text-text-secondary'
                    }`}
                  >
                    {filledBlanksCount}/{group.blanks.length} {vi ? 'chỗ trống' : 'blanks'}
                  </span>
                )}
              </div>

              {!group.completed && activeBlank && (
                <div className="flex flex-wrap items-center gap-2">
                  {(activeBlank.firstLetter || activeBlank.length !== undefined) && (
                    <span className="text-[11px] font-medium text-text-tertiary">
                      {vi ? `Vị trí #${activeBlankIdx + 1}` : `Blank #${activeBlankIdx + 1}`}
                      {activeBlank.firstLetter
                        ? ` · ${vi ? 'bắt đầu' : 'starts'} "${activeBlank.firstLetter}"`
                        : ''}
                      {activeBlank.length !== undefined
                        ? ` · ${activeBlank.length} ${vi ? 'ký tự' : 'chars'}`
                        : ''}
                    </span>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={
                      busy ||
                      expired ||
                      session.settings?.enable_hints === false ||
                      Boolean(hintBusy) ||
                      Boolean(group.completed) ||
                      activeBlank.hintsAvailable <= 0
                    }
                    aria-label={`${vi ? 'Gợi ý ô' : 'Hint for blank'} ${activeBlank.label}`}
                    onClick={() => void requestHint(activeBlank.key)}
                    className="h-8 gap-1.5 rounded-xl px-3 text-xs font-semibold cursor-pointer"
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                    <span>
                      {vi ? 'Gợi ý' : 'Hint'} · {activeBlank.hintsAvailable}
                    </span>
                  </Button>
                </div>
              )}
            </div>

            {/* Hiển thị gợi ý của ô đang chọn ngay phía trên đoạn văn */}
            {activeRevealedHint && !group.completed && (
              <div
                role="status"
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/70 dark:border-indigo-500/30 dark:bg-indigo-950/35 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300"
              >
                <Lightbulb className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {vi ? `Gợi ý chỗ trống #${activeBlankIdx + 1}:` : `Hint for blank #${activeBlankIdx + 1}:`}{' '}
                  <strong className="font-mono tracking-wider">{activeRevealedHint}</strong>
                </span>
              </div>
            )}

            {/* Khung đoạn văn lớn — nhập trực tiếp ngay trên gạch chân ngang */}
            <div className="rounded-2xl border border-border/80 bg-surface-subtle/25 dark:bg-surface-subtle/15 p-6 sm:p-8 shadow-2xs">
              {canRenderInlineInPassage ? (
                <div className="text-xl sm:text-[22px] font-medium leading-[2.9] sm:leading-[3.1] tracking-[-0.01em] text-text-primary whitespace-pre-wrap">
                  {previewParts.map((part, partIdx) => {
                    if (/^\[_{2,}\]$/.test(part)) {
                      const blankIdx = inlineBlankCursor
                      inlineBlankCursor += 1
                      const blank = group.blanks[blankIdx]
                      if (!blank) return null
                      return renderInlineBlank(blank, blankIdx)
                    }
                    return <span key={`text-${partIdx}`}>{part}</span>
                  })}
                </div>
              ) : (
                <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-5 text-xl sm:text-[22px] font-medium leading-[2.8] text-text-primary">
                  {group.blanks.map((blank, blankIdx) => renderInlineBlank(blank, blankIdx))}
                </div>
              )}

              {!group.completed && group.blanks.length > 1 && (
                <p className="mt-5 pt-3 border-t border-border/60 text-[11px] text-text-tertiary">
                  {vi
                    ? 'Mẹo: Nhập trực tiếp vào gạch chân · Nhấn Tab hoặc Enter để sang chỗ trống tiếp theo · Backspace khi ô trống để lùi lại.'
                    : 'Tip: Type directly on the underlines · Press Tab or Enter for the next blank · Backspace on an empty blank to go back.'}
                </p>
              )}
            </div>
          </div>
        )
      })()}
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
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  {kind === 'dictation' &&
                    session.settings?.show_answers_immediately &&
                    !group.completed && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy || expired}
                        className="h-9 px-4 rounded-xl cursor-pointer"
                        data-practice-action="check"
                        onClick={() => void practice.check()}
                      >
                        {vi ? 'Kiểm tra đoạn' : 'Check segment'}
                      </Button>
                    )}
                  {kind === 'dictation' &&
                    draft.current_index < session.groups.length - 1 &&
                    draft.current_index < maxUnlockedIndex && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        className="h-9 gap-1 px-4 rounded-xl cursor-pointer"
                        onClick={() =>
                          practice.update({
                            current_index: draft.current_index + 1,
                            audio_position:
                              session.groups[draft.current_index + 1].start,
                          })
                        }
                      >
                        <span>{vi ? 'Đoạn tiếp theo' : 'Next segment'}</span>
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    )}
                  <Button
                    className="h-9 gap-1.5 rounded-xl bg-gradient-to-r from-[#232DC4] via-indigo-600 to-blue-600 px-5 text-xs sm:text-sm font-bold text-white shadow-sm shadow-indigo-600/25 hover:from-indigo-600 hover:to-blue-500 cursor-pointer"
                    data-practice-action="submit"
                    disabled={busy}
                    onClick={handleSubmitClick}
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
                maxUnlockedIndex={kind === 'dictation' ? maxUnlockedIndex : undefined}
                answers={draft.answers}
                busy={busy}
                saveStatus={saveStatus}
                onSelectGroup={(idx) => {
                  if (kind === 'dictation' && idx > maxUnlockedIndex) return
                  practice.update({
                    current_index: idx,
                    audio_position: session.groups[idx].start,
                  })
                }}
                onRetrySave={() => void practice.save().catch(() => undefined)}
                onReloadSaved={() => void practice.reload()}
              />
            </div>
          </div>
        )
      )}
      <PracticeExitConfirmModal isOpen={showExit} onClose={()=>{pendingNavigationRef.current=null;setShowExit(false)}} onConfirmExit={()=>{setShowExit(false);void leave()}} title={vi?'Rời khỏi bài luyện nghe?':'Leave listening practice?'} description={vi?'Bài nghe này chưa được nộp. Nếu thoát hoặc chuyển tab ngay bây giờ, bạn sẽ cần bắt đầu lượt mới khi quay lại.':'This listening exercise has not been submitted yet. If you leave now, you will need to start a new attempt when you return.'} savedNotice={vi?'Hãy nhấn Nộp bài trước khi rời đi để hệ thống chấm điểm và lưu vào Lịch sử làm bài.':'Submit your answers before leaving so your score is saved to History.'} confirmText={vi?'Thoát bài nghe':'Exit listening'}/>

      {showSubmitConfirm && session && (
        <Dialog.Root
          open={showSubmitConfirm}
          onOpenChange={(open) => {
            if (!open) setShowSubmitConfirm(false)
          }}
        >
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs" />
            <Dialog.Content
              onOpenAutoFocus={(event) => {
                event.preventDefault()
                continueSubmitRef.current?.focus()
              }}
              className="fixed left-1/2 top-1/2 z-[101] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl border border-border bg-surface p-6 shadow-2xl animate-in zoom-in-95 duration-150"
            >
              <div className="flex flex-col items-center text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/12 text-amber-600 dark:text-amber-400">
                  <AlertTriangle size={28} />
                </div>

                <Dialog.Title className="text-lg font-bold text-text-primary">
                  {vi ? 'Bạn chưa hoàn thành hết bài!' : 'You have not finished yet!'}
                </Dialog.Title>

                <Dialog.Description className="mt-2 text-xs text-text-secondary leading-relaxed">
                  {kind === 'dictation'
                    ? vi
                      ? `Bạn mới hoàn thành ${finishedGroupsCount}/${session.groups.length} đoạn${
                          remainingUnfilledCount > 0
                            ? ` (còn ${remainingUnfilledCount} chỗ trống chưa điền)`
                            : ''
                        }. Bạn có chắc chắn muốn nộp bài ngay bây giờ không?`
                      : `You have completed ${finishedGroupsCount}/${session.groups.length} segments${
                          remainingUnfilledCount > 0
                            ? ` (${remainingUnfilledCount} blanks left unfilled)`
                            : ''
                        }. Are you sure you want to submit now?`
                    : vi
                      ? `Bạn mới hoàn thành ${finishedGroupsCount}/${session.groups.length} phần${
                          remainingUnfilledCount > 0
                            ? ` (còn ${remainingUnfilledCount} câu chưa trả lời)`
                            : ''
                        }. Bạn có chắc chắn muốn nộp bài ngay bây giờ không?`
                      : `You have completed ${finishedGroupsCount}/${session.groups.length} sections${
                          remainingUnfilledCount > 0
                            ? ` (${remainingUnfilledCount} questions unanswered)`
                            : ''
                        }. Are you sure you want to submit now?`}
                </Dialog.Description>

                <div className="mt-4 flex w-full items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 px-3.5 py-2.5 text-left text-[11px] text-amber-700 dark:text-amber-400">
                  <AlertTriangle size={15} className="shrink-0" />
                  <span>
                    {vi
                      ? 'Các đoạn và chỗ trống chưa hoàn thành sẽ được tính là bỏ trống khi chấm điểm.'
                      : 'Unfinished segments and empty answers will be scored as unanswered.'}
                  </span>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3 w-full">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => {
                      setShowSubmitConfirm(false)
                      void practice.submit()
                    }}
                    className="w-full gap-2 border-border text-rose-600 hover:bg-rose-500/10 hover:border-rose-500/30 hover:text-rose-700 cursor-pointer text-xs font-semibold py-2.5"
                  >
                    <Send size={14} />
                    <span>{vi ? 'Vẫn nộp bài' : 'Submit anyway'}</span>
                  </Button>
                  <Button
                    type="button"
                    ref={continueSubmitRef}
                    onClick={() => setShowSubmitConfirm(false)}
                    className="w-full gap-2 bg-primary text-white hover:bg-primary-hover shadow-xs cursor-pointer text-xs font-semibold py-2.5"
                  >
                    <span>{vi ? 'Tiếp tục làm bài' : 'Keep practicing'}</span>
                  </Button>
                </div>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
    </PracticeKeyboard>
  )
}

function ListeningSegmentAudio({
  group,
  position,
  speed,
  speedControl,
  onPosition,
  kind,
  sessionId,
  onRefresh,
  disabled,
  nextLocked = false,
  onPrevious,
  onNext,
}: {
  group: ListeningGroup
  position: number
  speed: number
  speedControl?: ReactNode
  onPosition: (position: number) => void
  kind: ListeningKind
  sessionId: string
  onRefresh: () => Promise<void>
  disabled: boolean
  nextLocked?: boolean
  onPrevious?: () => void
  onNext?: () => void
}) {
  useUiLanguage()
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
  const exhausted = false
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
        failure instanceof Error ? failure.message : tUi('Không lưu được lượt nghe'),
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
        failure instanceof Error ? failure.message : tUi('Không phát được audio'),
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
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl cursor-pointer" data-practice-action={kind === 'part3' || kind === 'part4' ? undefined : 'previous'} aria-label={kind === 'dictation' ? (vi ? 'Đoạn trước' : 'Previous segment') : kind === 'part3' || kind === 'part4' ? (vi ? 'Audio: nhóm trước' : 'Audio: previous group') : (vi ? 'Câu trước' : 'Previous question')} title={vi ? 'Trước' : 'Previous'} disabled={disabled || pending || !onPrevious} onClick={onPrevious}><ChevronLeft className="h-4 w-4" aria-hidden="true" /></Button>
          <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl cursor-pointer" aria-label={vi ? 'Nghe lại từ đầu' : 'Replay from beginning'} title={vi ? 'Nghe lại từ đầu' : 'Replay from beginning'} disabled={disabled || pending || completionFailed} onClick={() => void play({ start_time: group.start, end_time: group.end ?? duration })}><RotateCcw className="h-4 w-4" aria-hidden="true" /></Button>
          <Button size="icon" className="h-10 w-10 rounded-full bg-indigo-600 text-white shadow-md shadow-indigo-600/25 hover:bg-indigo-500 cursor-pointer" aria-label={playing ? (vi ? 'Tạm dừng' : 'Pause') : kind !== 'dictation' && state.completed ? (vi ? 'Nghe lại' : 'Replay') : (vi ? 'Phát audio' : 'Play audio')} title={playing ? (vi ? 'Tạm dừng' : 'Pause') : kind !== 'dictation' && state.completed ? (vi ? 'Nghe lại' : 'Replay') : (vi ? 'Phát audio' : 'Play audio')} disabled={pending || disabled || completionFailed} data-practice-action="play" onClick={() => void play()}>{playing ? <Pause className="h-4 w-4 fill-current" aria-hidden="true" /> : <Play className="h-4 w-4 fill-current ml-0.5" aria-hidden="true" />}</Button>
          <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl cursor-pointer" data-practice-action={kind === 'part3' || kind === 'part4' ? undefined : 'next'} aria-label={kind === 'dictation' ? (vi ? 'Đoạn tiếp' : 'Next segment') : kind === 'part3' || kind === 'part4' ? (vi ? 'Audio: nhóm tiếp theo' : 'Audio: next group') : (vi ? 'Câu tiếp' : 'Next question')} title={nextLocked ? (vi ? 'Hoàn thành đoạn hiện tại để mở khóa đoạn tiếp theo' : 'Complete the current segment to unlock the next one') : (vi ? 'Tiếp theo' : 'Next')} disabled={disabled || pending || !onNext} onClick={onNext}><ChevronRight className="h-4 w-4" aria-hidden="true" /></Button>
        </div>
        {speedControl && <div className="ml-auto">{speedControl}</div>}
      </div>
      {group.dialogue && group.dialogue.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {group.dialogue.map((line, index) => (
            <Button
              key={index}
              size="sm"
              variant="outline"
              disabled={disabled || pending || completionFailed}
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
