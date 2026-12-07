// Giao diện xem kết quả bài luyện nghe toàn màn hình dạng studio 2 cột vừa khít viewport không thanh cuộn.
'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  ArrowLeft,
  Volume2,
  AlertTriangle,
  Award,
  Clock,
  Check,
  X,
  Sparkles,
  Headphones,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { Button } from '@/components/button'
import { resolveImageUrl } from '@/utils/media.utils'
import { DictationWordDiff } from '@/features/practice/components/dictation.word.diff'
import type { ListeningResult } from '@/features/practice/types/listening-lifecycle'

export interface ListeningSavedResultProps {
  result: ListeningResult
  vi: boolean
  onBack: () => void
  onRetry?: () => void
  backLabel?: string
  kind?: string
  title?: string
}

export function ListeningSavedResult({
  result,
  vi,
  onBack,
  onRetry,
  backLabel,
  kind,
  title,
}: ListeningSavedResultProps) {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [playingKey, setPlayingKey] = useState<string | null>(null)

  const score = result.score_percent ?? 0
  const total = result.total_questions ?? result.total_blanks ?? (result.details?.length || 0)
  const correctCount = result.correct_count ?? 0
  const wrongCount = Math.max(0, total - correctCount)

  const isExcellent = score >= 80
  const isGood = score >= 50 && score < 80

  const scorePalette = isExcellent
    ? {
        stroke: '#4f46e5',
        text: 'text-indigo-600 dark:text-indigo-400',
        pill: 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/50 dark:text-indigo-300',
      }
    : isGood
    ? {
        stroke: '#f59e0b',
        text: 'text-amber-600 dark:text-amber-400',
        pill: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300',
      }
    : {
        stroke: '#f43f5e',
        text: 'text-rose-600 dark:text-rose-400',
        pill: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300',
      }

  const statusLabel = isExcellent
    ? vi
      ? 'Đạt chuẩn'
      : 'Proficient'
    : isGood
    ? vi
      ? 'Khá tốt'
      : 'Intermediate'
    : vi
    ? 'Cần cải thiện'
    : 'Needs Practice'

  const kindLabel = kind
    ? kind === 'dictation'
      ? vi
        ? 'Chép chính tả'
        : 'Dictation'
      : kind.replace('part', 'TOEIC Part ').toUpperCase()
    : null

  const motivationMessage = isExcellent
    ? vi
      ? 'Xuất sắc! Bạn đã làm chủ bài nghe rất tốt.'
      : 'Outstanding! Excellent listening mastery.'
    : isGood
    ? vi
      ? 'Khá tốt! Xem lại một số bẫy câu hỏi để đạt điểm tối đa.'
      : 'Good job! Review the distractors to maximize your score.'
    : vi
    ? 'Cần luyện thêm! Nghe lại và đối chiếu lời thoại chi tiết bên dưới.'
    : 'Keep practicing! Replay and review the transcript below.'

  const timeSeconds = result.total_time_seconds ?? 0
  const formattedTime = `${Math.floor(timeSeconds / 60)}:${String(
    Math.floor(timeSeconds % 60),
  ).padStart(2, '0')}`

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setPlayingKey(null)
  }

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  const speakText = (text?: string, key?: string) => {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'en-US'
    utterance.rate = 0.95
    if (key) setPlayingKey(key)
    utterance.onend = () => setPlayingKey(null)
    utterance.onerror = () => setPlayingKey(null)
    window.speechSynthesis.speak(utterance)
  }

  const details = result.details || []
  const segments = result.segment_results || []

  const activeItemsLength = details.length > 0 ? details.length : segments.length
  const safeIndex = activeItemsLength > 0 ? Math.min(selectedIndex, activeItemsLength - 1) : 0
  const currentDetail = details.length > 0 ? details[safeIndex] : undefined
  const currentSegment = details.length === 0 && segments.length > 0 ? segments[safeIndex] : undefined

  const radius = 23
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (score / 100) * circumference

  const renderDetailCard = () => {
    if (!currentDetail) {
      return (
        <div className="flex flex-1 min-h-0 flex-col items-center justify-center rounded-[22px] border border-dashed border-border bg-card px-6 py-10 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <CheckCircle2 size={28} />
          </div>
          <p className="text-base font-bold text-text-primary">
            {vi ? 'Tuyệt vời! Bạn không làm sai câu nào.' : 'Great job! You made zero mistakes.'}
          </p>
          <p className="mt-1 text-xs text-text-secondary">
            {vi
              ? 'Chuyển sang bộ lọc "Tất cả" để xem lại toàn bộ bài làm.'
              : 'Switch to "All" filter to review every item.'}
          </p>
        </div>
      )
    }

    const qNum =
      currentDetail.question_index != null ? currentDetail.question_index + 1 : safeIndex + 1
    const isCorrect = currentDetail.is_correct
    const imageUrl = currentDetail.image_url ? resolveImageUrl(currentDetail.image_url) : ''
    const transcript = currentDetail.transcript || ''
    const questionType = currentDetail.question_type || ''

    const answerComparisonBlock = (
      <div className="shrink-0 rounded-2xl border border-border/80 bg-surface-subtle/45 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-text-secondary">
              {vi ? 'Đáp án của bạn:' : 'Your answer:'}
            </span>
            <span
              className={`rounded-lg px-2.5 py-0.5 font-extrabold ${
                isCorrect
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'bg-rose-100 text-rose-700 line-through decoration-rose-400 dark:bg-rose-500/20 dark:text-rose-300'
              }`}
            >
              {currentDetail.user_answer || (vi ? '(Chưa chọn)' : '(No answer)')}
            </span>
            {!isCorrect && (
              <>
                <span className="text-text-tertiary">→</span>
                <span className="font-semibold text-text-secondary">
                  {vi ? 'Đáp án đúng:' : 'Correct:'}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-100 px-2.5 py-0.5 font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  <span>{currentDetail.correct_answer}</span>
                  <button
                    type="button"
                    onClick={() => speakText(currentDetail.correct_answer, `ans_${qNum}`)}
                    className="rounded p-0.5 text-emerald-700 hover:bg-emerald-200/60 dark:text-emerald-300 cursor-pointer"
                    title={vi ? 'Nghe phát âm đáp án' : 'Listen to answer'}
                  >
                    <Volume2
                      size={13}
                      className={playingKey === `ans_${qNum}` ? 'animate-pulse' : ''}
                    />
                  </button>
                </span>
              </>
            )}
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
              isCorrect
                ? 'bg-emerald-600 text-white'
                : 'bg-rose-600 text-white'
            }`}
          >
            {isCorrect ? <Check size={12} strokeWidth={3} /> : <X size={12} strokeWidth={3} />}
            <span>{isCorrect ? (vi ? 'Chính xác' : 'Correct') : vi ? 'Chưa đúng' : 'Incorrect'}</span>
          </span>
        </div>
      </div>
    )

    const transcriptBlock = transcript ? (
      <div className="rounded-2xl border border-border/80 bg-surface-subtle/55 p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-text-secondary">
            <Headphones size={14} className="text-indigo-600 dark:text-indigo-400" />
            <span>{vi ? 'Lời thoại (Transcript)' : 'Transcript'}</span>
          </span>
          <button
            type="button"
            onClick={() => speakText(transcript, `tr_${qNum}`)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-bold text-text-secondary transition-colors hover:border-primary/40 hover:text-primary cursor-pointer"
          >
            <Volume2
              size={13}
              className={playingKey === `tr_${qNum}` ? 'text-primary animate-pulse' : ''}
            />
            <span>{vi ? 'Nghe đọc' : 'Read aloud'}</span>
          </button>
        </div>
        <p className="text-xs sm:text-[13px] leading-relaxed whitespace-pre-line text-text-primary">
          {transcript}
        </p>
      </div>
    ) : null

    const hasExplanation = Boolean(currentDetail.explanation_vi || currentDetail.explanation)
    const hasDistractor = Boolean(currentDetail.distractor_reason || currentDetail.distractor_reason_vi)

    const insightsBlock =
      hasExplanation || hasDistractor ? (
        <div className="overflow-hidden rounded-2xl border border-border/80 bg-surface-subtle/45 divide-y divide-border/70">
          {hasExplanation && (
            <div className="space-y-1.5 p-3.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-primary">
                <Sparkles size={13} />
                <span>{vi ? 'Giải thích đáp án' : 'Explanation'}</span>
              </span>
              <p className="text-xs sm:text-[13px] leading-relaxed text-text-secondary">
                {vi
                  ? currentDetail.explanation_vi || currentDetail.explanation
                  : currentDetail.explanation}
              </p>
            </div>
          )}
          {hasDistractor && (
            <div className="space-y-1.5 p-3.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-text-primary">
                <AlertTriangle size={13} className="text-amber-600 dark:text-amber-400" />
                <span>{vi ? 'Bẫy đề thi cần lưu ý' : 'Common Trap / Distractor'}</span>
              </span>
              <p className="text-xs sm:text-[13px] leading-relaxed text-text-secondary">
                {vi
                  ? currentDetail.distractor_reason_vi || currentDetail.distractor_reason
                  : currentDetail.distractor_reason}
              </p>
            </div>
          )}
        </div>
      ) : null

    return (
      <article className="flex flex-1 min-h-0 flex-col overflow-hidden rounded-[22px] border border-border/80 bg-card shadow-sm">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border/70 bg-surface-subtle/45 px-5 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-6 items-center rounded-lg border border-border/80 bg-card px-2.5 text-xs font-black text-text-primary">
              {vi ? 'Câu' : 'Question'} {qNum}
            </span>
            {questionType && (
              <span className="rounded-md border border-border bg-card px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                {questionType}
              </span>
            )}
            {currentDetail.question_text && (
              <p className="hidden md:block truncate text-xs font-bold text-text-primary">
                {currentDetail.question_text}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {currentDetail.question_text && (
              <button
                type="button"
                onClick={() => speakText(currentDetail.question_text, `q_${qNum}`)}
                className="rounded-lg border border-border bg-card p-1 text-text-secondary hover:text-primary transition-colors cursor-pointer"
                title={vi ? 'Nghe phát âm câu hỏi' : 'Listen to question'}
              >
                <Volume2
                  size={14}
                  className={playingKey === `q_${qNum}` ? 'text-primary animate-pulse' : ''}
                />
              </button>
            )}
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                isCorrect
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200'
              }`}
            >
              {isCorrect ? <Check size={12} strokeWidth={3} /> : <X size={12} strokeWidth={3} />}
              <span>{isCorrect ? (vi ? 'Đúng' : 'Correct') : vi ? 'Chưa đúng' : 'Incorrect'}</span>
            </span>
          </div>
        </div>

        <div className="flex-1 min-h-0 p-4">
          {imageUrl ? (
            <div className="grid h-full min-h-0 grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-5 flex min-h-0 flex-col gap-3">
                <div className="relative min-h-[210px] flex-1 overflow-hidden rounded-2xl border border-border/80 bg-slate-950/[0.03] dark:bg-slate-950/60">
                  <Image
                    src={imageUrl}
                    alt={`TOEIC Part 1 Photograph Question ${qNum}`}
                    fill
                    unoptimized
                    sizes="(min-width: 1024px) 42vw, 100vw"
                    className="object-contain p-2.5"
                  />
                </div>
                {answerComparisonBlock}
              </div>

              <div className="lg:col-span-7 flex min-h-0 flex-col gap-3 lg:overflow-y-auto pr-0.5">
                {currentDetail.question_text && (
                  <h4 className="text-sm font-bold text-text-primary leading-snug md:hidden">
                    {currentDetail.question_text}
                  </h4>
                )}
                {transcriptBlock}
                {insightsBlock}
              </div>
            </div>
          ) : (
            <div className="grid h-full min-h-0 grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-6 flex min-h-0 flex-col gap-3 lg:overflow-y-auto pr-0.5">
                {currentDetail.question_text && (
                  <div className="rounded-2xl border border-border/80 bg-surface-subtle/40 p-3.5">
                    <p className="text-sm font-bold text-text-primary leading-relaxed">
                      {currentDetail.question_text}
                    </p>
                  </div>
                )}
                {transcriptBlock || answerComparisonBlock}
              </div>

              <div className="lg:col-span-6 flex min-h-0 flex-col gap-3 lg:overflow-y-auto pr-0.5">
                {transcriptBlock && answerComparisonBlock}
                {insightsBlock}
              </div>
            </div>
          )}
        </div>
      </article>
    )
  }

  const renderSegmentCard = () => {
    if (!currentSegment) {
      return (
        <div className="flex flex-1 min-h-0 flex-col items-center justify-center rounded-[22px] border border-dashed border-border bg-card px-6 py-10 text-center">
          <CheckCircle2 size={34} className="mb-2 text-emerald-500" />
          <p className="font-bold text-text-primary">
            {vi
              ? 'Tuyệt vời! Bạn không chép sai ô trống nào.'
              : 'Great! All blanks filled accurately.'}
          </p>
        </div>
      )
    }

    const segNum = currentSegment.segment_index + 1
    const segCorrect = currentSegment.answers.filter((a) => a.is_correct).length
    const segTotal = currentSegment.answers.length
    const visibleAnswers = currentSegment.answers

    return (
      <article className="flex flex-1 min-h-0 flex-col overflow-hidden rounded-[22px] border border-border/90 bg-card shadow-sm">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border/80 bg-surface-subtle/50 px-5 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-6 items-center rounded-lg border border-border bg-card px-2.5 text-xs font-black text-text-primary">
              {vi ? 'Đoạn' : 'Segment'} {segNum}
            </span>
            <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-bold text-text-secondary">
              {segCorrect} / {segTotal} {vi ? 'từ đúng' : 'correct'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => speakText(currentSegment.text, `seg_${segNum}`)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1 text-xs font-bold text-text-secondary hover:border-primary/40 hover:text-primary transition-colors cursor-pointer"
          >
            <Volume2
              size={14}
              className={playingKey === `seg_${segNum}` ? 'text-primary animate-pulse' : ''}
            />
            <span>{vi ? 'Nghe toàn đoạn' : 'Listen to segment'}</span>
          </button>
        </div>

        <div className="grid flex-1 min-h-0 grid-cols-1 gap-4 p-4 lg:grid-cols-12">
          <div className="lg:col-span-5 flex min-h-0 flex-col rounded-2xl border border-border/80 bg-surface-subtle/60 p-4 space-y-2 lg:overflow-y-auto">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-text-secondary">
              {vi ? 'Nội dung chuẩn của đoạn' : 'Original segment text'}
            </p>
            <p className="text-sm leading-relaxed text-text-primary">
              &ldquo;{currentSegment.text}&rdquo;
            </p>
          </div>

          <div className="lg:col-span-7 min-h-0 lg:overflow-y-auto pr-0.5">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {visibleAnswers.map((blank) => {
                const isCorrect = blank.is_correct
                const bNum = blank.blank_index + 1
                const isMultiWordBlank =
                  /\s/.test((blank.correct_answer || '').trim()) ||
                  /\s/.test((blank.user_answer || '').trim())

                return (
                  <div
                    key={`b-${blank.blank_index}`}
                    className={`rounded-2xl border p-3 text-xs space-y-2 ${
                      isCorrect
                        ? 'border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-500/25 dark:bg-emerald-950/15'
                        : 'border-rose-200/80 bg-rose-50/40 dark:border-rose-500/25 dark:bg-rose-950/15'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <span className="font-black text-text-secondary">#{bNum}</span>
                        <span
                          className={`font-bold ${
                            isCorrect
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-rose-600 line-through dark:text-rose-400'
                          }`}
                        >
                          {blank.user_answer || (vi ? '(Trống)' : '(Blank)')}
                        </span>
                        {!isCorrect && (
                          <>
                            <span className="text-text-tertiary">→</span>
                            <span className="font-extrabold text-emerald-700 dark:text-emerald-300">
                              {blank.correct_answer}
                            </span>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => speakText(blank.correct_answer, `b_${segNum}_${bNum}`)}
                        className="shrink-0 rounded p-1 text-text-tertiary hover:text-primary transition-colors cursor-pointer"
                      >
                        <Volume2
                          size={13}
                          className={playingKey === `b_${segNum}_${bNum}` ? 'text-primary animate-pulse' : ''}
                        />
                      </button>
                    </div>

                    {!isCorrect && isMultiWordBlank && (
                      <DictationWordDiff
                        answer={blank.user_answer || ''}
                        expected={blank.correct_answer}
                        vi={vi}
                      />
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </article>
    )
  }

  return (
    <div className="flex h-full w-full min-h-0 flex-col gap-3 animate-in fade-in duration-300">
      <section
        className="relative shrink-0 overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-sm"
        aria-label={vi ? 'Tổng kết kết quả luyện nghe' : 'Listening Result Summary'}
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-[#232DC4] via-[#4f46e5] to-[#7c3aed]" />

        <div className="flex flex-col gap-3 px-5 py-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-border/80 bg-gradient-to-br from-surface-subtle/85 to-surface shadow-2xs">
              <svg className="h-13 w-13 -rotate-90" viewBox="0 0 56 56">
                <circle
                  cx="28"
                  cy="28"
                  r={radius}
                  stroke="currentColor"
                  className="text-border/70"
                  strokeWidth="5"
                  fill="transparent"
                />
                <circle
                  cx="28"
                  cy="28"
                  r={radius}
                  stroke={scorePalette.stroke}
                  strokeWidth="5"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <span className={`absolute text-xs font-black tracking-tight tabular-nums ${scorePalette.text}`}>
                {score}%
              </span>
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${scorePalette.pill}`}>
                  <CheckCircle2 size={11} />
                  <span>{statusLabel}</span>
                </span>
                {kindLabel && (
                  <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-primary">
                    {kindLabel}
                  </span>
                )}
              </div>
              <h2 className="truncate text-base sm:text-lg font-black tracking-tight text-text-primary">
                {title || (vi ? 'Kết Quả Bài Luyện Nghe' : 'Listening Practice Result')}
              </h2>
              <p className="truncate text-xs font-medium text-text-secondary">
                {motivationMessage}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:flex xl:items-center">
            <div className="flex items-center gap-2 rounded-xl border border-border/75 bg-surface-subtle/55 px-3 py-1.5 shadow-2xs">
              <CheckCircle2 size={14} className="shrink-0 text-indigo-600 dark:text-indigo-400" />
              <div>
                <p className="text-[10px] font-semibold text-text-secondary">{vi ? 'Câu đúng' : 'Correct'}</p>
                <p className="text-xs font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {correctCount}/{total}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-border/75 bg-surface-subtle/55 px-3 py-1.5 shadow-2xs">
              <XCircle size={14} className="shrink-0 text-rose-500" />
              <div>
                <p className="text-[10px] font-semibold text-text-secondary">{vi ? 'Chưa đúng' : 'Wrong'}</p>
                <p className="text-xs font-black text-rose-600 dark:text-rose-400 tabular-nums">
                  {wrongCount} {vi ? 'câu' : 'items'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-border/75 bg-surface-subtle/55 px-3 py-1.5 shadow-2xs">
              <Clock size={14} className="shrink-0 text-primary" />
              <div>
                <p className="text-[10px] font-semibold text-text-secondary">{vi ? 'Thời gian' : 'Time'}</p>
                <p className="text-xs font-black text-text-primary tabular-nums">{formattedTime}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-border/75 bg-surface-subtle/55 px-3 py-1.5 shadow-2xs">
              <Award size={14} className="shrink-0 text-amber-500" />
              <div>
                <p className="text-[10px] font-semibold text-text-secondary">{vi ? 'Chính xác' : 'Accuracy'}</p>
                <p className={`text-xs font-black tabular-nums ${scorePalette.text}`}>{score}%</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onRetry && (
              <Button
                onClick={() => {
                  stopSpeech()
                  onRetry()
                }}
                variant="default"
                className="h-9 gap-1.5 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4f46e5] px-4 text-xs font-bold text-white shadow-xs hover:brightness-105 cursor-pointer"
              >
                <RotateCcw size={14} />
                <span>{vi ? 'Luyện lại' : 'Retry'}</span>
              </Button>
            )}
            <Button
              onClick={() => {
                stopSpeech()
                onBack()
              }}
              variant="outline"
              className="h-9 gap-1.5 rounded-xl border-border/80 bg-surface px-3.5 text-xs font-semibold text-text-secondary shadow-2xs hover:border-primary/40 hover:text-primary cursor-pointer"
            >
              <ArrowLeft size={14} />
              <span>{backLabel || (vi ? 'Về danh sách' : 'Back to exercises')}</span>
            </Button>
          </div>
        </div>
      </section>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-border/80 bg-surface px-4 py-2.5 shadow-2xs">
        <span className="inline-flex items-center gap-2 text-xs font-bold text-text-secondary">
          <Headphones size={14} className="text-primary" />
          <span>
            {details.length > 0
              ? (vi ? `Chi tiết câu hỏi (${details.length} câu)` : `Question breakdown (${details.length})`)
              : (vi ? `Chi tiết chép chính tả (${segments.length} đoạn)` : `Dictation segments (${segments.length})`)}
          </span>
        </span>

        {activeItemsLength > 1 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => setSelectedIndex((prev) => Math.max(0, prev - 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card text-text-secondary hover:border-primary/40 hover:text-text-primary disabled:opacity-40 cursor-pointer"
              aria-label={vi ? 'Câu trước' : 'Previous item'}
            >
              <ChevronLeft size={14} />
            </button>

            <div className="flex flex-wrap items-center gap-1">
              {details.length > 0
                ? details.map((d, idx) => {
                    const num = d.question_index != null ? d.question_index + 1 : idx + 1
                    const isSelected = idx === safeIndex
                    return (
                      <button
                        key={`nav-q-${d.question_id || idx}-${num}`}
                        type="button"
                        onClick={() => setSelectedIndex(idx)}
                        className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-xs font-bold transition-all cursor-pointer ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                            : d.is_correct
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                        }`}
                      >
                        <span>
                          {vi ? 'Câu' : 'Q'} {num}
                        </span>
                        {d.is_correct ? <Check size={11} /> : <X size={11} />}
                      </button>
                    )
                  })
                : segments.map((s, idx) => {
                    const segAllCorrect = s.answers.every((a) => a.is_correct)
                    const isSelected = idx === safeIndex
                    return (
                      <button
                        key={`nav-s-${s.segment_index}`}
                        type="button"
                        onClick={() => setSelectedIndex(idx)}
                        className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-xs font-bold transition-all cursor-pointer ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                            : segAllCorrect
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                        }`}
                      >
                        <span>
                          {vi ? 'Đoạn' : 'Seg'} {s.segment_index + 1}
                        </span>
                        {segAllCorrect ? <Check size={11} /> : <X size={11} />}
                      </button>
                    )
                  })}
            </div>

            <button
              type="button"
              disabled={safeIndex >= activeItemsLength - 1}
              onClick={() => setSelectedIndex((prev) => Math.min(activeItemsLength - 1, prev + 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card text-text-secondary hover:border-primary/40 hover:text-text-primary disabled:opacity-40 cursor-pointer"
              aria-label={vi ? 'Câu tiếp' : 'Next item'}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-card px-3 py-1 text-xs font-semibold text-text-secondary">
            <Headphones size={13} className="text-indigo-500" />
            <span>
              {activeItemsLength > 0
                ? vi
                  ? `Đang xem 1 / ${activeItemsLength} mục chi tiết`
                  : `Viewing 1 / ${activeItemsLength} item`
                : vi
                ? 'Không có mục lỗi nào'
                : 'No mistakes to display'}
            </span>
          </div>
        )}
      </div>

      {details.length > 0 && renderDetailCard()}
      {details.length === 0 && segments.length > 0 && renderSegmentCard()}
    </div>
  )
}
