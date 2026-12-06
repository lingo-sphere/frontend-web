// Trang kết quả luyện viết Writing bố cục toàn chiều rộng với thẻ điểm số, bài viết tô sáng lỗi và phân tích AI/giáo viên.
'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  ArrowRight,
  BarChart3,
  BookMarked,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  PenLine,
  Sparkles,
  Wrench,
} from 'lucide-react'
import { usePracticeReview } from '@/features/practice/hooks/use.practice.review'
import { PracticeReviewPanel } from '@/features/practice/components/practice.review.panel'
import { WritingCorrections } from '@/features/practice/components/writing.corrections'
import { WritingEvaluationCard } from '@/features/practice/components/writing.evaluation.card'
import {
  WritingResultHero,
  type WritingSubScoreItem,
} from '@/features/practice/components/writing.result.hero'
import { WritingResultPromptCard } from '@/features/practice/components/writing.result.prompt.card'
import { Button } from '@/components/button'
import { practiceService } from '@/features/practice/services/practice.service'
import { useNavigate } from '@/lib/navigation'
import { resolveMediaUrlAsync } from '@/utils/media.utils'
import type {
  WritingExercise,
  WritingSubmission,
} from '@/features/practice/types/writing'

interface WritingResultProps {
  submission: WritingSubmission
  exercise: WritingExercise
  onBack: () => void
  onTryAgain: () => void
  onNextExercise: () => void
  onViewHistory: () => void
}

export function WritingResult({
  submission,
  exercise,
  onBack,
  onTryAgain,
  onNextExercise,
}: WritingResultProps) {
  const reviewState = usePracticeReview(
    'WRITING',
    submission.id,
    Number.isFinite(submission.overall_score),
  )
  const comparisonQuery = useQuery({
    queryKey: ['writing-comparison', submission.id],
    queryFn: () => practiceService.getSubmissionComparison(submission.id),
    enabled: Boolean(submission.parent_submission_id && /^[a-f\d]{24}$/i.test(submission.id)),
    staleTime: 5 * 60 * 1000,
  })
  const comparison = comparisonQuery.data?.has_comparison ? comparisonQuery.data : null
  const navigate = useNavigate()
  const { i18n } = useTranslation()
  const vi = i18n.language.startsWith('vi')

  const [copiedOriginal, setCopiedOriginal] = useState(false)
  const [copiedSuggested, setCopiedSuggested] = useState(false)
  const [rightTab, setRightTab] = useState<'assessment' | 'criteria'>('assessment')
  const [highlightedErrIdx, setHighlightedErrIdx] = useState<number | null>(null)
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [resolvedImage, setResolvedImage] = useState<{
    mediaId: string
    url: string
  } | null>(null)

  const targetMediaId = exercise.prompt_image_id || exercise.media_id || ''
  const imageUrl =
    targetMediaId && resolvedImage && resolvedImage.mediaId === targetMediaId
      ? resolvedImage.url
      : ''

  useEffect(() => {
    if (!targetMediaId) return
    let isMounted = true
    resolveMediaUrlAsync(targetMediaId)
      .then((url) => {
        if (isMounted) setResolvedImage({ mediaId: targetMediaId, url: url || '' })
      })
      .catch(() => {
        if (isMounted) setResolvedImage({ mediaId: targetMediaId, url: '' })
      })
    return () => {
      isMounted = false
    }
  }, [targetMediaId])

  const evaluation = submission.ai_evaluation
  const toeic = submission.grading_standard === 'TOEIC'
  const errors = useMemo(() => evaluation?.errors || [], [evaluation?.errors])

  const handleCopy = async (text: string, type: 'original' | 'suggested') => {
    try {
      await navigator.clipboard.writeText(text)
      if (type === 'original') {
        setCopiedOriginal(true)
        setTimeout(() => setCopiedOriginal(false), 2000)
      } else {
        setCopiedSuggested(true)
        setTimeout(() => setCopiedSuggested(false), 2000)
      }
    } catch {
      return
    }
  }

  const submittedAtText = useMemo(() => {
    const raw = submission.submitted_at || submission.created_at
    if (!raw) return ''
    const date = new Date(raw)
    if (Number.isNaN(date.getTime())) return ''
    return date.toLocaleString(vi ? 'vi-VN' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour12: false,
    })
  }, [submission.submitted_at, submission.created_at, vi])

  const highlightedParagraphs = useMemo(() => {
    const content = submission.content || ''
    const paragraphs = content.split(/\n+/).filter((p) => p.trim().length > 0)
    const terms = errors
      .map((err, idx) => ({
        term: (err.original || '').trim(),
        idx,
      }))
      .filter((item) => item.term.length > 0)

    return paragraphs.map((paragraph) => {
      if (terms.length === 0) {
        return [{ text: paragraph, errIdx: null as number | null }]
      }

      const segments: Array<{ text: string; errIdx: number | null }> = []
      let cursor = 0

      while (cursor < paragraph.length) {
        let bestMatch: { start: number; len: number; errIdx: number } | null = null
        const lowerSlice = paragraph.slice(cursor).toLowerCase()

        for (const item of terms) {
          const pos = lowerSlice.indexOf(item.term.toLowerCase())
          if (pos !== -1) {
            const absPos = cursor + pos
            if (!bestMatch || absPos < bestMatch.start) {
              bestMatch = {
                start: absPos,
                len: item.term.length,
                errIdx: item.idx,
              }
            }
          }
        }

        if (!bestMatch) {
          segments.push({ text: paragraph.slice(cursor), errIdx: null })
          break
        }

        if (bestMatch.start > cursor) {
          segments.push({
            text: paragraph.slice(cursor, bestMatch.start),
            errIdx: null,
          })
        }
        segments.push({
          text: paragraph.slice(bestMatch.start, bestMatch.start + bestMatch.len),
          errIdx: bestMatch.errIdx,
        })
        cursor = bestMatch.start + bestMatch.len
      }

      return segments
    })
  }, [submission.content, errors])

  const wordCount = submission.word_count || 0
  const writingSeconds = Math.max(0, Math.round(submission.writing_time_seconds || 0))
  const writingDurationText =
    writingSeconds < 60
      ? `${writingSeconds} ${vi ? 'giây' : 'secs'}`
      : `${Math.round(writingSeconds / 60)} ${vi ? 'phút' : 'mins'}`
  const paragraphCount = highlightedParagraphs.length || 1
  const minWordsMet = !exercise.min_words || wordCount >= exercise.min_words

  const subScores: WritingSubScoreItem[] = [
    {
      label: vi ? 'Nhiệm vụ' : 'Task',
      score: submission.task_achievement_score,
    },
    {
      label: vi ? 'Liên kết' : 'Coherence',
      score: submission.coherence_score,
    },
    {
      label: vi ? 'Từ vựng' : 'Lexical',
      score: submission.lexical_resource_score,
    },
    {
      label: vi ? 'Ngữ pháp' : 'Grammar',
      score: submission.grammatical_accuracy_score,
    },
  ].filter(
    (item): item is WritingSubScoreItem =>
      typeof item.score === 'number' && Number.isFinite(item.score),
  )

  const insightGroups = [
    {
      title: vi ? 'Điểm mạnh nổi bật' : 'Key Strengths',
      dot: 'bg-emerald-500',
      badge: 'border-emerald-200/80 bg-emerald-50/70 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300',
      items: evaluation?.strengths || [],
    },
    {
      title: vi ? 'Trọng tâm cần khắc phục' : 'Focus Areas',
      dot: 'bg-amber-500',
      badge: 'border-amber-200/80 bg-amber-50/70 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300',
      items: evaluation?.weaknesses || [],
    },
    {
      title: vi ? 'Định hướng cải thiện' : 'Next Steps',
      dot: 'bg-indigo-600',
      badge: 'border-indigo-200/80 bg-indigo-50/70 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/40 dark:text-indigo-300',
      items: evaluation?.improvement_tips || [],
    },
  ]

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current)
    }
  }, [])

  const handleSelectHighlight = (errIdx: number) => {
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current)
    setRightTab('assessment')
    setHighlightedErrIdx(errIdx)
    highlightTimerRef.current = setTimeout(
      () => setHighlightedErrIdx(null),
      2200,
    )
  }

  const activeAssessment =
    reviewState.query.data?.review?.teacher_grading?.task_assessment ||
    evaluation?.task_assessment

  const hasReviewPanel = reviewState.enabled
  const hasSrsBanner = ['writing-v2', 'writing-v3', 'writing-v4'].includes(
    submission.grading_version || '',
  )
  const srsDescription =
    submission.writing_srs_version !== 1
      ? vi
        ? 'Điểm bài đã lưu. Lỗi và bằng chứng sẵn sàng đồng bộ vào sổ tay.'
        : 'Score saved. Target mistakes are queued for your notebook.'
      : submission.writing_srs_summary?.some((row) => row.credited)
        ? vi
          ? 'Đã ghi nhận vận dụng đúng trong bài viết khác. Lịch ôn đã cập nhật.'
          : 'Independent application recorded. Spaced schedule updated.'
        : submission.writing_srs_summary?.some((row) => row.outcome === 'ERROR')
          ? vi
            ? 'Đã ghi nhận các lỗi trong bài này vào sổ tay để nhắc ôn tập ngắt quãng.'
            : 'Recorded error targets in this response for your spaced review.'
          : vi
            ? 'Lượt này chưa phát hiện thêm lỗi cần theo dõi mới.'
            : 'No new error targets recorded for this response.'

  return (
    <main className="w-full space-y-5 px-4 py-5 sm:px-6 lg:px-8">
      <WritingResultHero
        submission={submission}
        exercise={exercise}
        scoreSource={reviewState.query.data || submission}
        subScores={subScores}
        wordCount={wordCount}
        minWordsMet={minWordsMet}
        writingDurationText={writingDurationText}
        errorsCount={errors.length}
        submittedAtText={submittedAtText}
        toeic={toeic}
        vi={vi}
        onBack={onBack}
        onTryAgain={onTryAgain}
        onNextExercise={onNextExercise}
      />

      {(hasReviewPanel || hasSrsBanner) && (
        <div
          className={`grid grid-cols-1 items-stretch gap-5 ${
            hasReviewPanel && hasSrsBanner ? 'xl:grid-cols-12' : ''
          }`}
        >
          {hasReviewPanel && (
            <div className={hasSrsBanner ? 'xl:col-span-7' : ''}>
              <PracticeReviewPanel
                state={reviewState}
                className="h-full space-y-3 rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/55 via-surface to-surface p-5 text-sm shadow-xs dark:border-indigo-900/60 dark:from-indigo-950/25 dark:via-surface dark:to-surface"
              />
            </div>
          )}

          {hasSrsBanner && (
            <section
              className={`flex flex-col justify-between gap-4 rounded-3xl border border-indigo-200/75 bg-gradient-to-br from-card via-card to-indigo-50/40 p-5 shadow-xs dark:border-indigo-800/50 dark:to-indigo-950/25 ${
                hasReviewPanel ? 'xl:col-span-5' : ''
              }`}
              aria-label={vi ? 'Theo dõi ôn Writing' : 'Writing review tracking'}
            >
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-600/12 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
                  <BookMarked size={19} />
                </span>
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-extrabold text-text-primary">
                    {vi
                      ? 'Đồng bộ lỗi vào Sổ tay ôn tập SRS'
                      : 'Spaced Repetition Notebook Synced'}
                  </p>
                  <p className="text-xs leading-relaxed text-text-secondary sm:text-[13px]">
                    {srsDescription}
                  </p>
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/practice/mistakes?section=WRITING')}
                  className="inline-flex items-center gap-1.5 rounded-xl border-indigo-200/90 bg-card text-xs font-bold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800/70 dark:text-indigo-300 dark:hover:bg-indigo-950/50 cursor-pointer"
                >
                  <span>{vi ? 'Mở Sổ tay Writing' : 'Open Notebook'}</span>
                  <ArrowRight size={13} />
                </Button>
              </div>
            </section>
          )}
        </div>
      )}

      {comparison && (
        <section
          aria-label={vi ? 'So sánh với phiên bản trước' : 'Comparison with previous draft'}
          className="rounded-3xl border border-indigo-200/80 bg-surface p-5 shadow-xs dark:border-indigo-900/50"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <BarChart3 size={16} />
              </span>
              <div>
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-text-primary">
                  {vi ? 'Tiến bộ so với lần viết trước' : 'Progress vs. Previous Version'}
                </h2>
                <p className="text-[11px] text-text-tertiary">
                  {vi
                    ? `Lần ${comparison.v1?.version_number || 1} → Lần ${submission.version_number}`
                    : `Version ${comparison.v1?.version_number || 1} → Version ${submission.version_number}`}
                </p>
              </div>
            </div>
            {typeof comparison.delta?.overall_score === 'number' && (
              <span
                className={`rounded-full px-3 py-1 text-xs font-extrabold tabular-nums ${
                  comparison.delta.overall_score >= 0
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                }`}
              >
                {comparison.delta.overall_score >= 0 ? `+${comparison.delta.overall_score}` : comparison.delta.overall_score} {vi ? 'điểm' : 'pts'}
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { label: vi ? 'Nhiệm vụ' : 'Task', val: comparison.delta?.task_achievement_score },
              { label: vi ? 'Liên kết' : 'Coherence', val: comparison.delta?.coherence_score },
              { label: vi ? 'Từ vựng' : 'Vocabulary', val: comparison.delta?.lexical_resource_score },
              { label: vi ? 'Ngữ pháp' : 'Grammar', val: comparison.delta?.grammatical_accuracy_score },
            ]
              .filter((item) => typeof item.val === 'number')
              .map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-border/70 bg-surface-subtle/50 px-3 py-2 text-xs"
                >
                  <span className="block text-[11px] text-text-tertiary">{item.label}</span>
                  <span
                    className={`font-bold tabular-nums ${
                      (item.val as number) >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {(item.val as number) >= 0 ? `+${item.val}` : item.val}
                  </span>
                </div>
              ))}
          </div>
        </section>
      )}

      <div className="grid w-full grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <WritingResultPromptCard
            exercise={exercise}
            imageUrl={imageUrl}
            vi={vi}
          />

          <section className="overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-surface-subtle/35 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <PenLine size={16} />
                </span>
                <div>
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-text-primary">
                    {vi ? 'Bài viết của bạn' : 'Your Essay'}
                  </h2>
                  {errors.length > 0 && (
                    <p className="mt-0.5 text-[11px] text-text-tertiary">
                      {vi
                        ? 'Nhấp vào chữ tô sáng để xem góp ý sửa lỗi bên phải'
                        : 'Click highlighted phrases to view corrections'}
                    </p>
                  )}
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleCopy(submission.content, 'original')}
                className="h-8 rounded-xl px-3 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer"
              >
                {copiedOriginal ? (
                  <>
                    <Check size={13} className="mr-1.5 text-indigo-500" />
                    {vi ? 'Đã chép' : 'Copied'}
                  </>
                ) : (
                  <>
                    <Copy size={13} className="mr-1.5" />
                    {vi ? 'Sao chép' : 'Copy'}
                  </>
                )}
              </Button>
            </div>

            <div className="space-y-4 p-5 text-[15.5px] leading-[1.85] text-text-primary select-text sm:p-6">
              {highlightedParagraphs.length > 0 ? (
                highlightedParagraphs.map((segments, pIdx) => (
                  <p key={pIdx} className="whitespace-pre-wrap">
                    {segments.map((seg, sIdx) =>
                      seg.errIdx !== null ? (
                        <mark
                          key={sIdx}
                          onClick={() => handleSelectHighlight(seg.errIdx!)}
                          title={
                            vi
                              ? 'Nhấp để xem sửa lỗi'
                              : 'Click to inspect correction'
                          }
                          className={`cursor-pointer rounded-md px-1 py-0.5 transition-colors ${
                            highlightedErrIdx === seg.errIdx
                              ? 'bg-amber-300/75 text-text-primary ring-2 ring-amber-500'
                              : 'bg-rose-500/15 text-rose-700 hover:bg-rose-500/25 dark:text-rose-300'
                          }`}
                        >
                          {seg.text}
                        </mark>
                      ) : (
                        <span key={sIdx}>{seg.text}</span>
                      ),
                    )}
                  </p>
                ))
              ) : (
                <p className="italic text-text-tertiary">
                  {vi ? 'Không có nội dung bài viết.' : 'No writing content.'}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-surface-subtle/30 px-5 py-3 text-xs text-text-secondary sm:px-6">
              <div className="flex flex-wrap items-center gap-4">
                <span>
                  {vi ? 'Đoạn văn:' : 'Paragraphs:'}{' '}
                  <strong className="font-bold text-text-primary tabular-nums">
                    {paragraphCount}
                  </strong>
                </span>
                <span>
                  {vi ? 'Số từ:' : 'Words:'}{' '}
                  <strong className="font-bold text-text-primary tabular-nums">
                    {wordCount}
                  </strong>
                </span>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold ${
                  minWordsMet
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                }`}
              >
                {exercise.min_words
                  ? minWordsMet
                    ? vi
                      ? `Đạt độ dài yêu cầu (${wordCount}/${exercise.min_words} từ)`
                      : `Target length met (${wordCount}/${exercise.min_words} words)`
                    : vi
                      ? `Chưa đạt tối thiểu ${exercise.min_words} từ (${wordCount}/${exercise.min_words})`
                      : `Below target length (${wordCount}/${exercise.min_words} words)`
                  : vi
                    ? 'Đã hoàn thành bài viết'
                    : 'Submission recorded'}
              </span>
            </div>
          </section>

          <section className="overflow-hidden rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/50 via-surface to-surface shadow-xs dark:border-indigo-800/50 dark:from-indigo-950/25">
            <div className="flex items-center justify-between gap-2 border-b border-indigo-200/60 px-5 py-4 sm:px-6 dark:border-indigo-800/40">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600/12 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
                  <Sparkles size={16} />
                </span>
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  {vi
                    ? 'Bản hoàn thiện tham khảo (AI)'
                    : 'Suggested Polished Version (AI)'}
                </h2>
              </div>

              {evaluation?.suggested_version && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    void handleCopy(evaluation.suggested_version!, 'suggested')
                  }
                  className="h-8 rounded-xl px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-100/70 dark:text-indigo-300 dark:hover:bg-indigo-950/60 cursor-pointer"
                >
                  {copiedSuggested ? (
                    <>
                      <Check size={13} className="mr-1.5 text-indigo-600" />
                      {vi ? 'Đã chép' : 'Copied'}
                    </>
                  ) : (
                    <>
                      <Copy size={13} className="mr-1.5" />
                      {vi ? 'Sao chép' : 'Copy'}
                    </>
                  )}
                </Button>
              )}
            </div>

            <div className="p-5 sm:p-6">
              <div className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5 text-[14.5px] leading-[1.8] text-text-primary whitespace-pre-wrap shadow-2xs">
                {evaluation?.suggested_version ? (
                  evaluation.suggested_version
                ) : (
                  <span className="italic text-text-tertiary">
                    {vi
                      ? 'Chưa có bản sửa mẫu cho bài viết này.'
                      : 'Suggested revision unavailable.'}
                  </span>
                )}
              </div>
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-5 lg:sticky lg:top-20">
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border/80 bg-surface-subtle/75 p-1.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setRightTab('assessment')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all cursor-pointer ${
                rightTab === 'assessment'
                  ? 'bg-card text-primary shadow-xs ring-1 ring-border/70'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <Wrench size={14} />
              <span>
                {vi
                  ? `Sửa lỗi & Góp ý (${errors.length})`
                  : `Fixes & Feedback (${errors.length})`}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setRightTab('criteria')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all cursor-pointer ${
                rightTab === 'criteria'
                  ? 'bg-card text-primary shadow-xs ring-1 ring-border/70'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <BarChart3 size={14} />
              <span>
                {vi ? 'Phân tích & Định hướng' : 'Analysis & Insights'}
              </span>
            </button>
          </div>

          {rightTab === 'assessment' ? (
            <div className="space-y-4">
              {!activeAssessment &&
                (evaluation?.score_reason || evaluation?.overall_feedback) && (
                  <div className="space-y-2 rounded-3xl border border-indigo-200/80 bg-indigo-50/45 p-5 text-sm text-text-primary shadow-2xs dark:border-indigo-800/50 dark:bg-indigo-950/25">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                      <Sparkles size={13} />
                      <span>{vi ? 'Đánh giá AI' : 'AI Assessment'}</span>
                    </span>
                    <p className="whitespace-pre-wrap leading-relaxed text-text-secondary">
                      {evaluation?.score_reason || evaluation?.overall_feedback}
                    </p>
                  </div>
                )}

              {errors.length > 0 ? (
                <WritingCorrections
                  submissionId={submission.id}
                  errors={errors}
                  content={submission.content}
                  compact
                  highlightedIndex={highlightedErrIdx}
                />
              ) : (
                <div className="flex flex-col items-center rounded-3xl border border-border/80 bg-surface px-6 py-8 text-center shadow-xs space-y-2.5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                    <CheckCircle2 size={22} />
                  </span>
                  <h3 className="text-sm font-extrabold text-text-primary">
                    {vi
                      ? 'Không phát hiện lỗi sai nào!'
                      : 'No errors detected!'}
                  </h3>
                  <p className="max-w-sm text-xs leading-relaxed text-text-secondary">
                    {vi
                      ? 'Bài viết của bạn có độ chính xác ngữ pháp và từ vựng tốt. Hãy chuyển sang tab Phân tích & Định hướng để xem đánh giá chi tiết từng tiêu chí.'
                      : 'Your writing shows good grammar and lexical accuracy. Open the Analysis & Insights tab for detailed rubric diagnostics.'}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              <WritingEvaluationCard submission={submission} />

              <section className="overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-xs">
                <div className="flex items-center gap-2.5 border-b border-border/70 bg-surface-subtle/35 px-5 py-4">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Compass size={16} />
                  </span>
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-text-primary">
                    {vi ? 'Tổng hợp & Định hướng' : 'Summary & Action Plan'}
                  </h2>
                </div>

                <div className="divide-y divide-border/60 p-5">
                  {insightGroups.map(({ title, dot, items }) => (
                    <div
                      key={title}
                      className="space-y-2 py-3.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`}
                        />
                        <h3 className="text-xs font-extrabold text-text-primary sm:text-sm">
                          {title}
                        </h3>
                      </div>
                      {items.length > 0 ? (
                        <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-text-secondary sm:text-[13px]">
                          {items.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="pl-4 text-xs italic text-text-tertiary">
                          {vi ? 'Không có ghi chú thêm.' : 'No additional points.'}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>

      {toeic && !!evaluation?.rubric_snapshot?.bands.length && (
        <details className="rounded-3xl border border-border/80 bg-surface p-5 text-xs text-text-secondary shadow-xs">
          <summary className="cursor-pointer font-bold text-text-primary transition hover:text-primary">
            {vi
              ? 'Xem mô tả thang điểm Rubric TOEIC nhiệm vụ này'
              : 'View TOEIC task rubric band descriptions'}
          </summary>
          <ul className="mt-3.5 space-y-2">
            {evaluation.rubric_snapshot.bands.map((band, index) => (
              <li
                key={index}
                className={`rounded-xl border p-3 ${
                  index === submission.raw_score
                    ? 'border-indigo-300 bg-indigo-50/70 font-semibold text-indigo-800 dark:border-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-200'
                    : 'border-border/60 bg-surface-subtle/40'
                }`}
              >
                <span className="mr-1.5 font-extrabold">Band {index}:</span>
                {band}
              </li>
            ))}
          </ul>
        </details>
      )}
    </main>
  )
}
