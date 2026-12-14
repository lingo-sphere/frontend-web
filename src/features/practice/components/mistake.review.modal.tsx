// Modal thực hiện ôn tập lặp lại ngắt quãng (SRS SM-2) cho câu hỏi trong Sổ tay lỗi sai.

'use client'

import { useState, useEffect, useMemo } from 'react'
import { CustomAudioPlayer } from '@/components/custom.audio.player'
import { resolveMediaUrl } from '@/utils/media.utils'
import { toast } from '@/store/toast.store'
import {
  X,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Sparkles,
  Calendar,
  Flame,
  Award,
} from 'lucide-react'
import { Button } from '@/components/button'
import { useReviewMistakeMutation } from '@/features/practice/hooks/use.mistake.query'
import type { UserMistakeItem } from '@/features/practice/types/mistake'
import { MistakeStatus } from '@/features/practice/types/mistake'
import { playLearningSoundEffect } from '@/lib/learning.sound.effects'
import { tUi, useUiLanguage } from '@/i18n/ui.text'
import { ViewportOverlay } from '@/components/viewport.overlay'

interface MistakeReviewModalProps {
  open: boolean
  onClose: () => void
  mistake: UserMistakeItem | null
  onSuccess?: () => void
}

function normalizeString(val: string): string {
  return (val || '').trim().toLowerCase()
}

function normalizePunctuation(val: string): string {
  return normalizeString(val)
    .replace(/[.,!?;:'"()]/g, '')
    .replace(/\s+/g, ' ')
}

function isMatchingAnswer(opt: string, optIndex: number, targetAnswer: string): boolean {
  if (!targetAnswer) return false
  const trimmedTarget = targetAnswer.trim()
  const upperTarget = trimmedTarget.toUpperCase()
  const letter = String.fromCharCode(65 + optIndex)

  if (upperTarget === letter) return true
  return opt.trim().toLowerCase() === trimmedTarget.toLowerCase()
}

export function MistakeReviewModal(props: MistakeReviewModalProps) {
  if (props.mistake?.question_data?.listening_review) return <ListeningMistakeReview {...props} />
  return <StandardMistakeReviewModal {...props} />
}

function ListeningMistakeReview({ open, onClose, mistake, onSuccess }: MistakeReviewModalProps) {
  useUiLanguage()
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [revealed, setRevealed] = useState(false)
  const [error, setError] = useState('')
  const mutation = useReviewMistakeMutation()
  useEffect(() => { setAnswers({}); setRevealed(false); setError('') }, [mistake?._id, open])
  if (!open || !mistake) return null
  const review = mistake.question_data?.listening_review
  if (!review) return null
  const questions = review.questions || []
  const submit = async () => {
    const correct = questions.every((q, i) => normalizePunctuation(answers[i] || '') === normalizePunctuation(q.correct_answer))
    try {
      await mutation.mutateAsync({ mistakeId: mistake._id, payload: { is_correct: correct, user_answer: JSON.stringify(answers) } })
      setRevealed(true); onSuccess?.()
    } catch { setError(tUi('Không thể lưu kết quả ôn tập. Vui lòng thử lại.')) }
  }
  return <ViewportOverlay role="dialog" aria-modal="true" aria-label={tUi('Ôn tập nghe')} className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-900/60 p-4">
    <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-surface p-6 space-y-5">
      <div className="flex justify-between gap-3"><h3 className="font-bold">{tUi('Ôn tập nghe ·')} {mistake.question_text}</h3><button type="button" aria-label={tUi('Đóng')} onClick={onClose}><X size={20} /></button></div>
      {review.image_url && <img src={review.image_url} alt={tUi('Hình minh họa bài nghe')} className="max-h-64 mx-auto rounded-xl" />}
      {review.audio_url ? (
        <CustomAudioPlayer
          src={review.audio_url}
          startTime={review.start_time}
          endTime={review.end_time}
          title={tUi('Audio bài nghe ôn tập')}
        />
      ) : (
        <p>{tUi('Audio của bài nghe hiện không khả dụng.')}</p>
      )}
      {questions.map((q, i) => <fieldset key={i} className="rounded-xl border border-border p-4 space-y-2"><legend className="px-1 font-semibold">{tUi('Câu')} {i + 1}{q.was_incorrect ? tUi(' · Đã sai lần trước') : ''}</legend><p>{q.question_text}</p>
        {q.options?.length ? q.options.map(o => <label key={o.key} className="flex gap-2 p-2"><input type="radio" name={`review-${i}`} value={o.key} checked={answers[i] === o.key} disabled={revealed} onChange={() => setAnswers(v => ({ ...v, [i]: o.key }))} />{o.key}. {o.text}</label>) : <input className="w-full rounded-xl border border-border p-2" value={answers[i] || ''} disabled={revealed} onChange={e => setAnswers(v => ({ ...v, [i]: e.target.value }))} placeholder={tUi('Nhập từ nghe được')} />}
        {revealed && <p className="text-sm text-indigo-600">{tUi('Đáp án:')} {q.correct_answer}</p>}
      </fieldset>)}
      {error && <p role="alert" className="text-red-600">{error}</p>}
      {!revealed && <Button onClick={submit} disabled={mutation.isPending || questions.length === 0 || questions.some((_, i) => !answers[i]?.trim())}>{tUi('Kiểm tra và lưu kết quả')}</Button>}
      {revealed && <Button onClick={onClose}>{tUi('Hoàn tất')}</Button>}
    </div>
  </ViewportOverlay>
}

function StandardMistakeReviewModal({ open, onClose, mistake, onSuccess }: MistakeReviewModalProps) {
  useUiLanguage()
  const [selectedOption, setSelectedOption] = useState<string | null>(null)
  const [fillBlankInput, setFillBlankInput] = useState<string>('')
  const [reorderSelectedWords, setReorderSelectedWords] = useState<string[]>([])
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false)
  const [reviewResult, setReviewResult] = useState<{
    is_correct: boolean
    message: string
    consecutive_correct: number
    status: MistakeStatus
  } | null>(null)

  const reviewMutation = useReviewMistakeMutation()

  useEffect(() => {
    setSelectedOption(null)
    setFillBlankInput('')
    setReorderSelectedWords([])
    setIsAnswerRevealed(false)
    setReviewResult(null)
  }, [mistake?._id, open])

  const questionType: 'MULTIPLE_CHOICE' | 'FILL_BLANK' | 'ORDERING' = useMemo(() => {
    if (!mistake) return 'MULTIPLE_CHOICE'

    const explicitType =
      mistake.question_type ||
      mistake.classification_snapshot?.question_type

    if (explicitType === 'ORDERING') return 'ORDERING'
    if (explicitType === 'FILL_BLANK' || explicitType === 'SHORT_ANSWER') return 'FILL_BLANK'
    if (explicitType === 'MULTIPLE_CHOICE') return 'MULTIPLE_CHOICE'

    if (mistake.ordering_items && mistake.ordering_items.length > 0) return 'ORDERING'
    if (mistake.options && mistake.options.length > 0) return 'MULTIPLE_CHOICE'

    if (mistake.question_text?.includes('/') && !mistake.question_text.includes('(')) {
      return 'ORDERING'
    }

    return 'FILL_BLANK'
  }, [mistake])

  const orderingItems: string[] = useMemo(() => {
    if (!mistake) return []
    if (mistake.ordering_items && mistake.ordering_items.length > 0) {
      return mistake.ordering_items
    }
    if (questionType === 'ORDERING' && mistake.question_text?.includes('/')) {
      return mistake.question_text
        .split('/')
        .map((w) => w.trim())
        .filter(Boolean)
    }
    return []
  }, [mistake, questionType])

  if (!open || !mistake) return null

  const handleSelectWord = (word: string) => {
    if (isAnswerRevealed) return
    setReorderSelectedWords((prev) => [...prev, word])
  }

  const handleRemoveWord = (wordIndex: number) => {
    if (isAnswerRevealed) return
    setReorderSelectedWords((prev) => prev.filter((_, idx) => idx !== wordIndex))
  }

  const handleResetReorder = () => {
    if (isAnswerRevealed) return
    setReorderSelectedWords([])
  }

  const handleSelectOption = (opt: string) => {
    if (isAnswerRevealed) return
    setSelectedOption(opt)
  }

  const canSubmit = useMemo(() => {
    if (reviewMutation.isPending) return false
    if (questionType === 'MULTIPLE_CHOICE') return selectedOption !== null
    if (questionType === 'FILL_BLANK') return fillBlankInput.trim().length > 0
    if (questionType === 'ORDERING') return reorderSelectedWords.length > 0
    return false
  }, [questionType, selectedOption, fillBlankInput, reorderSelectedWords, reviewMutation.isPending])

  const handleSubmitReview = async () => {
    if (!canSubmit || !mistake) return

    let isCorrect = false
    let submittedAnswer = ''

    if (questionType === 'MULTIPLE_CHOICE') {
      if (!selectedOption) return
      submittedAnswer = selectedOption
      const selectedIdx = mistake.options.findIndex((o) => o === selectedOption)
      isCorrect = isMatchingAnswer(selectedOption, selectedIdx, mistake.correct_answer)
    } else if (questionType === 'FILL_BLANK') {
      submittedAnswer = fillBlankInput.trim()
      const normInput = normalizeString(submittedAnswer)
      const normCorrect = normalizeString(mistake.correct_answer)
      const normPunctInput = normalizePunctuation(submittedAnswer)
      const normPunctCorrect = normalizePunctuation(mistake.correct_answer)

      const alts: string[] = Array.isArray(mistake.question_data?.alternative_answers)
        ? mistake.question_data.alternative_answers
        : []

      isCorrect =
        normInput === normCorrect ||
        normPunctInput === normPunctCorrect ||
        alts.some((a) => normalizeString(a) === normInput || normalizePunctuation(a) === normPunctInput)
    } else if (questionType === 'ORDERING') {
      submittedAnswer = reorderSelectedWords.join(' ')
      const normConstructed = normalizePunctuation(submittedAnswer)
      const normExpected = normalizePunctuation(mistake.correct_answer)
      isCorrect = normConstructed === normExpected
    }

    try {
      const res = await reviewMutation.mutateAsync({
        mistakeId: mistake._id,
        payload: {
          is_correct: isCorrect,
          user_answer: submittedAnswer,
        },
      })
      setReviewResult({
        is_correct: res.is_correct,
        message: res.message,
        consecutive_correct: res.consecutive_correct,
        status: res.status,
      })
      setIsAnswerRevealed(true)
      playLearningSoundEffect(res.is_correct ? 'correct' : 'incorrect')
      onSuccess?.()
    } catch {
      toast.error(tUi('Chưa lưu được kết quả ôn tập. Vui lòng thử lại.'))
    }
  }

  const handleResetAndClose = () => {
    setSelectedOption(null)
    setFillBlankInput('')
    setReorderSelectedWords([])
    setIsAnswerRevealed(false)
    setReviewResult(null)
    onClose()
  }

  return (
    <ViewportOverlay
      aria-modal="true"
      className="fixed inset-0 z-[150] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
    >
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-xl overflow-hidden rounded-3xl bg-surface border border-border shadow-2xl transition-all flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-gradient-to-r from-rose-500/10 via-amber-500/5 to-transparent">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-600 text-white shadow-xs">
              <RotateCcw size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
                <span>{tUi('Ôn tập ngắt quãng (SRS)')}</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                  {tUi('Chuỗi đúng:')} {mistake.consecutive_correct}/3
                </span>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-surface-hover text-text-secondary border border-border">
                  {questionType === 'MULTIPLE_CHOICE' && tUi('Trắc nghiệm')}
                  {questionType === 'FILL_BLANK' && tUi('Điền từ')}
                  {questionType === 'ORDERING' && tUi('Ghép câu')}
                </span>
              </h3>
              <p className="text-[11px] text-text-secondary">
                {mistake.topic_name_vi || mistake.topic_tags[0] || tUi('Câu hỏi cần ôn tập')}
              </p>
            </div>
          </div>
          <button
            onClick={handleResetAndClose}
            className="rounded-xl p-1.5 text-text-tertiary hover:bg-surface-hover hover:text-text-primary transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {/* Previous Attempt Summary & Question */}
          <div className="p-4 rounded-2xl bg-surface-secondary border border-border space-y-2">
            <div className="flex items-center justify-between text-[11px] text-text-secondary">
              <span className="font-semibold text-rose-600 dark:text-rose-400 line-clamp-1">
                Lần làm trước: Bạn đã chọn &ldquo;{mistake.user_answer || tUi('Chưa có')}&rdquo; (Chưa đúng)
              </span>
              <span className="flex items-center gap-1 shrink-0">
                <Calendar size={12} />
                <span>{tUi('Cần ôn')}</span>
              </span>
            </div>
            <p className="text-sm font-bold text-text-primary leading-relaxed">
              {mistake.question_text}
            </p>
          </div>

          {mistake.question_data?.course_review?.image_url && (
            <img src={resolveMediaUrl(mistake.question_data.course_review.image_url)} alt={tUi('Hình minh họa câu hỏi')} className="max-h-64 mx-auto rounded-xl" />
          )}
          {mistake.question_data?.course_review?.audio_url && (
            <CustomAudioPlayer src={resolveMediaUrl(mistake.question_data.course_review.audio_url)} />
          )}

          {/* 1. MULTIPLE CHOICE */}
          {questionType === 'MULTIPLE_CHOICE' && (
            <div className="space-y-2.5">
              {mistake.options.map((opt, idx) => {
                const letter = String.fromCharCode(65 + idx)
                const isSelected = selectedOption === opt
                const isCorrectAnswer = isMatchingAnswer(opt, idx, mistake.correct_answer)

                let optionStyle = 'bg-surface border-border hover:border-rose-300 dark:hover:border-rose-700'
                if (isSelected && !isAnswerRevealed) {
                  optionStyle = 'bg-rose-500/10 border-rose-600 text-rose-700 dark:text-rose-300 font-semibold'
                } else if (isAnswerRevealed) {
                  if (isCorrectAnswer) {
                    optionStyle = 'bg-indigo-500/15 border-indigo-600 text-indigo-700 dark:text-indigo-300 font-semibold'
                  } else if (isSelected && !isCorrectAnswer) {
                    optionStyle = 'bg-rose-500/15 border-rose-600 text-rose-700 dark:text-rose-300 line-through'
                  } else {
                    optionStyle = 'opacity-60 bg-surface border-border'
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isAnswerRevealed || reviewMutation.isPending}
                    onClick={() => handleSelectOption(opt)}
                    className={`w-full flex items-center justify-between p-3.5 rounded-2xl border text-xs text-left transition-all cursor-pointer ${optionStyle}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-surface-hover text-[11px] font-bold text-text-secondary">
                        {letter}
                      </span>
                      <span className="text-text-primary">{opt}</span>
                    </div>
                    {isAnswerRevealed && isCorrectAnswer && (
                      <CheckCircle2 size={16} className="text-indigo-600 shrink-0" />
                    )}
                    {isAnswerRevealed && isSelected && !isCorrectAnswer && (
                      <XCircle size={16} className="text-rose-600 shrink-0" />
                    )}
                  </button>
                )
              })}
            </div>
          )}

          {/* 2. FILL IN THE BLANK */}
          {questionType === 'FILL_BLANK' && (
            <div className="space-y-3 pt-1">
              <label className="text-xs font-semibold text-text-secondary">
                {tUi('Nhập từ hoặc cụm từ chính xác:')}
              </label>
              <input
                type="text"
                autoFocus
                disabled={isAnswerRevealed || reviewMutation.isPending}
                value={fillBlankInput}
                onChange={(e) => setFillBlankInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !isAnswerRevealed && fillBlankInput.trim()) {
                    handleSubmitReview()
                  }
                }}
                placeholder={tUi('Nhập câu trả lời của bạn...')}
                className={`w-full rounded-2xl border px-4 py-3 text-sm font-medium text-text-primary placeholder:text-text-tertiary transition-all ${
                  isAnswerRevealed
                    ? reviewResult?.is_correct
                      ? 'border-indigo-500 bg-indigo-500/10'
                      : 'border-rose-500 bg-rose-500/10'
                    : 'border-border bg-surface focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20'
                }`}
              />

              {isAnswerRevealed && !reviewResult?.is_correct && (
                <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/30 p-3 text-xs text-rose-950 dark:text-rose-200">
                  <span className="font-semibold text-rose-600 dark:text-rose-400">{tUi('Đáp án chính xác:')} </span>
                  <span className="font-bold">{mistake.correct_answer}</span>
                </div>
              )}
            </div>
          )}

          {/* 3. SENTENCE REORDERING */}
          {questionType === 'ORDERING' && (
            <div className="space-y-4 pt-1">
              {/* Drop area / Constructed sentence */}
              <div className="min-h-[64px] rounded-2xl border-2 border-dashed border-rose-400/40 bg-surface-secondary/40 p-3 flex flex-wrap items-center gap-2">
                {reorderSelectedWords.length === 0 ? (
                  <span className="text-xs text-text-tertiary select-none">
                    {tUi('Nhấp vào các khối từ bên dưới để ghép thành câu hoàn chỉnh...')}
                  </span>
                ) : (
                  reorderSelectedWords.map((word, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={isAnswerRevealed || reviewMutation.isPending}
                      onClick={() => handleRemoveWord(idx)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-rose-700 active:scale-95 transition-all cursor-pointer"
                    >
                      <span>{word}</span>
                      {!isAnswerRevealed && <X size={12} className="opacity-80" />}
                    </button>
                  ))
                )}
              </div>

              {/* Word Bank */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-text-tertiary font-semibold uppercase tracking-wider">
                  <span>{tUi('Ngân hàng từ:')}</span>
                  {reorderSelectedWords.length > 0 && !isAnswerRevealed && (
                    <button
                      type="button"
                      onClick={handleResetReorder}
                      className="text-text-secondary hover:text-rose-600 dark:hover:text-rose-400 transition-colors lowercase font-normal cursor-pointer"
                    >
                      {tUi('Đặt lại')}
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {orderingItems.map((word, idx) => {
                    const timesUsed = reorderSelectedWords.filter((w) => w === word).length
                    const timesInSource = orderingItems.filter((w) => w === word).length
                    const isExhausted = timesUsed >= timesInSource

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={isExhausted || isAnswerRevealed || reviewMutation.isPending}
                        onClick={() => handleSelectWord(word)}
                        className={`rounded-xl border px-3 py-2 text-xs font-medium transition-all ${
                          isExhausted
                            ? 'border-border bg-surface-secondary text-text-tertiary opacity-30 cursor-not-allowed'
                            : 'border-border bg-surface hover:border-rose-400 hover:bg-surface-secondary text-text-primary active:scale-95 cursor-pointer shadow-2xs'
                        }`}
                      >
                        {word}
                      </button>
                    )
                  })}
                </div>
              </div>

              {isAnswerRevealed && !reviewResult?.is_correct && (
                <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/30 p-3 text-xs text-rose-950 dark:text-rose-200">
                  <span className="font-semibold text-rose-600 dark:text-rose-400">{tUi('Đáp án chính xác:')} </span>
                  <span className="font-bold">{mistake.correct_answer}</span>
                </div>
              )}
            </div>
          )}

          {/* Feedback Banner */}
          {isAnswerRevealed && reviewResult && (
            <div
              className={`p-4 rounded-2xl border text-xs space-y-2 animate-in fade-in duration-200 ${
                reviewResult.is_correct
                  ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800/60 text-indigo-950 dark:text-indigo-200'
                  : 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-950 dark:text-rose-200'
              }`}
            >
              <div className="flex items-center justify-between font-bold">
                <div className="flex items-center gap-1.5">
                  {reviewResult.is_correct ? (
                    <CheckCircle2 size={16} className="text-indigo-600 shrink-0" />
                  ) : (
                    <XCircle size={16} className="text-rose-600 shrink-0" />
                  )}
                  <span>{reviewResult.message}</span>
                </div>
                {reviewResult.status === MistakeStatus.MASTERED ? (
                  <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-600 text-white font-bold text-[10px]">
                    <Award size={12} />
                    <span>{tUi('Đã làm chủ hoàn toàn!')}</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-text-secondary">
                    <Flame size={12} className="text-amber-500" />
                    <span>{tUi('Tiến độ:')} {reviewResult.consecutive_correct}/3</span>
                  </span>
                )}
              </div>

              {mistake.explanation && (
                <div className="pt-2 border-t border-border/50 text-[11px] leading-relaxed">
                  <strong>{tUi('Giải thích:')} </strong>
                  <span>{mistake.explanation}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-surface-secondary/50">
          <span className="text-xs text-text-tertiary">
            {isAnswerRevealed ? tUi('Đã lưu kết quả ôn tập') : tUi('Nhập hoặc chọn đáp án đúng')}
          </span>

          <div className="flex items-center gap-2">
            {!isAnswerRevealed ? (
              <Button
                onClick={handleSubmitReview}
                disabled={!canSubmit}
                size="sm"
                className="bg-rose-600 hover:bg-rose-700 text-white cursor-pointer px-4 gap-1.5"
              >
                <Sparkles size={14} />
                <span>{reviewMutation.isPending ? tUi('Đang lưu...') : tUi('Xác nhận đáp án')}</span>
              </Button>
            ) : (
              <Button
                onClick={handleResetAndClose}
                size="sm"
                className="bg-purple-600 hover:bg-purple-700 text-white cursor-pointer px-4"
              >
                {tUi('Đóng')}
              </Button>
            )}
          </div>
        </div>
      </div>
    </ViewportOverlay>
  )
}
