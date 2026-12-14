// Trang xem chi tiết đề bài luyện viết bố cục toàn chiều rộng hai cột cân đối kèm xem ảnh phóng to và gợi ý cấu trúc.
'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  ClipboardList,
  FileText,
  ImageIcon,
  Maximize2,
  PenLine,
  Sparkles,
  Tag,
  X,
} from 'lucide-react'
import { Button } from '@/components/button'
import {
  PRACTICE_DIFFICULTY_COLORS,
  practiceDifficultyLabel,
  resolvePracticeDifficulty,
} from '@/features/practice/lib/practice-difficulty'
import { resolveWritingPromptBlocks } from '@/features/practice/lib/writing-prompt-display'
import { WritingHintsAccordion } from '@/features/practice/components/writing.hints.accordion'
import type { ExerciseType, WritingExercise } from '@/features/practice/types/writing'
import { resolveMediaUrlAsync } from '@/utils/media.utils'
import { ViewportOverlay } from '@/components/viewport.overlay'

interface WritingExerciseDetailProps {
  exercise: WritingExercise
  onBack: () => void
  onStart: (timeSeconds: number) => void
}

const EXERCISE_TYPE_LABELS: Record<ExerciseType, { vi: string; en: string }> = {
  DESCRIBE_PICTURE: { vi: 'Mô tả tranh', en: 'Picture Description' },
  WRITE_EMAIL: { vi: 'Viết Email', en: 'Email Response' },
  EXPRESS_OPINION: { vi: 'Nêu quan điểm', en: 'Opinion Essay' },
  SENTENCE_ARRANGEMENT: { vi: 'Sắp xếp câu', en: 'Sentence Arrangement' },
  SENTENCE_COMPLETION: { vi: 'Hoàn thành câu', en: 'Sentence Completion' },
  PARAPHRASING: { vi: 'Viết lại câu', en: 'Paraphrasing' },
  KEYWORD_WRITING: { vi: 'Viết theo từ khóa', en: 'Keyword Writing' },
  TOPIC_WRITING: { vi: 'Viết theo chủ đề', en: 'Topic Writing' },
  DIARY: { vi: 'Viết nhật ký', en: 'Diary Writing' },
}

export function WritingExerciseDetail({
  exercise,
  onBack,
  onStart,
}: WritingExerciseDetailProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'
  const [resolvedMedia, setResolvedMedia] = useState<{ mediaId: string; url: string } | null>(null)
  const [isImageZoomOpen, setIsImageZoomOpen] = useState(false)

  const mediaId = exercise.prompt_image_id || exercise.media_id || ''
  const imageUrl =
    mediaId && resolvedMedia && resolvedMedia.mediaId === mediaId
      ? resolvedMedia.url
      : ''

  useEffect(() => {
    if (!mediaId) return
    let isMounted = true
    resolveMediaUrlAsync(mediaId)
      .then((url) => {
        if (isMounted) setResolvedMedia({ mediaId, url: url || '' })
      })
      .catch(() => {
        if (isMounted) setResolvedMedia({ mediaId, url: '' })
      })

    return () => {
      isMounted = false
    }
  }, [mediaId])

  useEffect(() => {
    if (!isImageZoomOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsImageZoomOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isImageZoomOpen])

  const difficulty = resolvePracticeDifficulty(
    exercise.difficulty_level,
    exercise.writing_level,
    exercise.cefr_level
  )
  const typeLabel =
    EXERCISE_TYPE_LABELS[exercise.exercise_type] ?? {
      vi: 'Luyện viết',
      en: 'Writing Practice',
    }

  const mainTitle =
    isVietnamese && exercise.title_vi ? exercise.title_vi : exercise.title
  const subTitle =
    isVietnamese && exercise.title_vi
      ? exercise.title
      : exercise.title_vi || null

  const estimatedMinutes = exercise.estimated_minutes || 10
  const descriptionText =
    exercise.description &&
    exercise.description.trim() &&
    exercise.description !== exercise.instructions
      ? exercise.description_vi || exercise.description
      : ''

  const { sourceText, sourceTextVi, promptEn, promptVi } =
    resolveWritingPromptBlocks(exercise)

  const instructionsText =
    exercise.instruction_vi || exercise.instruction_en || exercise.instructions
      ? isVietnamese
        ? exercise.instruction_vi || exercise.instructions || exercise.instruction_en
        : exercise.instruction_en || exercise.instructions || exercise.instruction_vi
      : ''

  const cleanKeywords = (exercise.keywords || []).filter((k) => Boolean(k && k.trim()))

  const wordCountLabel =
    exercise.min_words && exercise.max_words
      ? `${exercise.min_words}–${exercise.max_words} ${isVietnamese ? 'từ' : 'words'}`
      : exercise.min_words
        ? `${isVietnamese ? 'Tối thiểu' : 'Min'} ${exercise.min_words} ${isVietnamese ? 'từ' : 'words'}`
        : exercise.max_words
          ? `${isVietnamese ? 'Tối đa' : 'Max'} ${exercise.max_words} ${isVietnamese ? 'từ' : 'words'}`
          : null

  const requirementItems: string[] = []
  if (exercise.min_words && exercise.max_words) {
    requirementItems.push(
      `${isVietnamese ? 'Số từ:' : 'Word count:'} ${exercise.min_words}–${exercise.max_words} ${isVietnamese ? 'từ' : 'words'}`
    )
  } else {
    if (exercise.min_words) {
      requirementItems.push(
        `${isVietnamese ? 'Tối thiểu:' : 'Min:'} ${exercise.min_words} ${isVietnamese ? 'từ' : 'words'}`
      )
    }
    if (exercise.max_words) {
      requirementItems.push(
        `${isVietnamese ? 'Tối đa:' : 'Max:'} ${exercise.max_words} ${isVietnamese ? 'từ' : 'words'}`
      )
    }
  }
  if (exercise.task_requirements?.length) {
    requirementItems.push(...exercise.task_requirements)
  }
  if (exercise.exercise_type === 'PARAPHRASING') {
    requirementItems.push(
      isVietnamese ? 'Giữ nguyên nghĩa của câu gốc' : 'Keep the original meaning',
      isVietnamese
        ? 'Sử dụng cách diễn đạt của riêng bạn'
        : 'Use your own expressions'
    )
  }

  const promptCard = (
    <section className="rounded-3xl border border-border/80 bg-surface p-5 shadow-xs sm:p-6 space-y-5">
      <div className="flex items-center gap-2.5 border-b border-border/70 pb-3.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <ClipboardList size={16} />
        </div>
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-text-primary">
          {isVietnamese ? 'Yêu cầu bài tập' : 'Exercise requirements'}
        </h2>
      </div>

      {sourceText && (
        <div className="space-y-2 rounded-2xl border border-border/70 bg-surface-subtle/60 p-4">
          <span className="block text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary">
            {exercise.exercise_type === 'WRITE_EMAIL'
              ? isVietnamese
                ? 'Email nguồn'
                : 'Original email'
              : isVietnamese
                ? 'Văn bản nguồn'
                : 'Source text'}
          </span>
          <p className="whitespace-pre-wrap text-sm sm:text-[15px] leading-relaxed text-text-primary">
            {sourceText}
          </p>
          {isVietnamese && sourceTextVi && (
            <p className="whitespace-pre-wrap border-t border-border/60 pt-2.5 text-xs sm:text-sm italic leading-relaxed text-text-secondary">
              {sourceTextVi}
            </p>
          )}
        </div>
      )}

      {promptEn && (
        <div className="space-y-2">
          <span className="block text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary">
            {isVietnamese ? 'Câu / Đề bài' : 'Prompt / Question'}
          </span>
          <div className="rounded-2xl border border-indigo-200/70 bg-indigo-50/40 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/20">
            <p className="whitespace-pre-wrap text-sm sm:text-[15px] font-semibold leading-relaxed text-text-primary">
              {promptEn}
            </p>
            {promptVi && (
              <p className="mt-3 whitespace-pre-wrap border-t border-indigo-200/60 pt-3 text-xs sm:text-[13px] leading-relaxed text-text-secondary dark:border-indigo-900/50">
                {promptVi}
              </p>
            )}
          </div>
        </div>
      )}

      {instructionsText && (
        <div className="space-y-1.5">
          <span className="block text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary">
            {isVietnamese ? 'Hướng dẫn thực hiện' : 'Instructions'}
          </span>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-text-secondary">
            {instructionsText}
          </p>
        </div>
      )}

      {imageUrl && (
        <>
          {requirementItems.length > 0 && (
            <div className="space-y-2.5 border-t border-border/60 pt-4">
              <span className="block text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary">
                {isVietnamese ? 'Tiêu chí cần đạt' : 'Requirements'}
              </span>
              <ul className="space-y-2">
                {requirementItems.map((req, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-text-secondary"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Check size={12} strokeWidth={2.8} />
                    </span>
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {cleanKeywords.length > 0 && (
            <div className="space-y-2.5 border-t border-border/60 pt-4">
              <span className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary">
                <Tag size={13} className="text-primary" />
                <span>{isVietnamese ? 'Từ khóa cần có' : 'Required keywords'}</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {cleanKeywords.map((keyword, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center rounded-xl border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            </div>
          )}

          <WritingHintsAccordion exercise={exercise} vi={isVietnamese} />
        </>
      )}
    </section>
  )

  const actionLaunchCard = (
    <section className="rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/8 via-surface to-surface p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-primary">
            <Sparkles size={13} />
            <span>{isVietnamese ? 'Sẵn sàng thực hành' : 'Ready to practice'}</span>
          </span>
          <p className="text-xs sm:text-sm text-text-secondary">
            {isVietnamese
              ? `Thời lượng gợi ý ${estimatedMinutes} phút · AI sẽ chấm điểm & sửa lỗi chi tiết ngay sau khi nộp.`
              : `Suggested duration ${estimatedMinutes} min · Instant AI scoring & detailed error corrections.`}
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center justify-end gap-2.5 sm:w-auto">
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            className="flex-1 rounded-xl sm:flex-initial"
          >
            <ArrowLeft size={15} className="mr-1.5" />
            <span>{isVietnamese ? 'Quay lại' : 'Back'}</span>
          </Button>
          <Button
            type="button"
            className="flex-1 rounded-xl bg-primary px-6 font-bold text-white shadow-md shadow-primary/20 hover:bg-primary-hover sm:flex-initial cursor-pointer"
            onClick={() => onStart(0)}
          >
            <PenLine size={15} className="mr-1.5" />
            <span>{isVietnamese ? 'Bắt đầu viết' : 'Start Writing'}</span>
            <ArrowRight size={15} className="ml-1.5" />
          </Button>
        </div>
      </div>
    </section>
  )

  return (
    <main className="w-full space-y-5 px-4 py-5 sm:px-6 lg:px-8">
      <section className="w-full overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-sm">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#2b35ce] via-[#4f46e5] to-[#7c3aed]" />

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-surface-subtle/40 px-5 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border/80 bg-surface px-3 py-1.5 text-xs font-semibold text-text-secondary shadow-2xs transition hover:border-primary/40 hover:text-primary cursor-pointer"
            >
              <ArrowLeft size={14} />
              <span>{isVietnamese ? 'Quay lại' : 'Back'}</span>
            </button>

            <span className="hidden h-4 w-px bg-border sm:inline-block" />

            <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-primary">
              {isVietnamese ? typeLabel.vi : typeLabel.en}
            </span>

            <span
              className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-bold ${PRACTICE_DIFFICULTY_COLORS[difficulty]}`}
            >
              {practiceDifficultyLabel(difficulty, isVietnamese)}
              {exercise.cefr_level ? ` · ${exercise.cefr_level}` : ''}
            </span>

            {exercise.grading_standard === 'TOEIC' && (
              <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/40 dark:text-indigo-300">
                TOEIC Writing
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-surface px-3 py-1.5 font-semibold">
              <Clock size={13} className="text-primary" />
              <strong className="font-bold text-text-primary tabular-nums">
                {estimatedMinutes}
              </strong>
              <span>{isVietnamese ? 'phút' : 'min'}</span>
            </span>

            {wordCountLabel && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-surface px-3 py-1.5 font-semibold">
                <FileText size={13} className="text-indigo-500" />
                <strong className="font-bold text-text-primary">{wordCountLabel}</strong>
              </span>
            )}
          </div>
        </div>

        <div className="px-5 py-4 sm:px-6 sm:py-5 space-y-1.5">
          <h1 className="text-xl font-black tracking-tight text-text-primary sm:text-2xl">
            {mainTitle}
          </h1>
          {subTitle && (
            <p className="text-sm font-medium text-text-secondary">{subTitle}</p>
          )}
          {descriptionText && (
            <p className="pt-1 text-xs sm:text-sm leading-relaxed text-text-secondary">
              {descriptionText}
            </p>
          )}
        </div>
      </section>

      {imageUrl ? (
        <div className="grid w-full grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 lg:sticky lg:top-[88px]">
            <section className="overflow-hidden rounded-3xl border border-border/80 bg-surface p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-text-secondary">
                  <ImageIcon size={14} className="text-primary" />
                  <span>{isVietnamese ? 'Hình ảnh đề bài' : 'Reference Photograph'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsImageZoomOpen(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-border/80 bg-surface-subtle px-2.5 py-1 text-[11px] font-bold text-text-secondary transition hover:border-primary/40 hover:text-primary cursor-pointer"
                >
                  <Maximize2 size={12} />
                  <span>{isVietnamese ? 'Phóng to' : 'Zoom'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsImageZoomOpen(true)}
                className="group relative block h-[340px] sm:h-[420px] lg:h-[480px] w-full overflow-hidden rounded-2xl border border-border/70 bg-slate-100 dark:bg-slate-900 cursor-zoom-in"
                aria-label={isVietnamese ? 'Phóng to hình ảnh đề bài' : 'Zoom reference photograph'}
              >
                <Image
                  unoptimized
                  fill
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  src={imageUrl}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none scale-110 object-cover opacity-35 blur-2xl dark:opacity-20"
                />
                <Image
                  unoptimized
                  fill
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  src={imageUrl}
                  alt={exercise.title}
                  className="relative z-10 object-contain p-2 transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <span className="pointer-events-none absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-slate-950/75 px-3 py-1 text-[11px] font-bold text-white opacity-0 shadow-md backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100">
                  <Maximize2 size={12} />
                  <span>{isVietnamese ? 'Nhấn để xem toàn màn hình' : 'Click to enlarge'}</span>
                </span>
              </button>
            </section>
          </div>

          <div className="space-y-5 lg:col-span-7">
            {promptCard}
            {actionLaunchCard}
          </div>
        </div>
      ) : (
        <div className="grid w-full grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7 xl:col-span-8">
            {promptCard}
            <WritingHintsAccordion exercise={exercise} vi={isVietnamese} />
          </div>

          <div className="space-y-5 lg:col-span-5 xl:col-span-4 lg:sticky lg:top-[88px]">
            {(requirementItems.length > 0 || cleanKeywords.length > 0) && (
              <section className="rounded-3xl border border-border/80 bg-surface p-5 shadow-xs space-y-4">
                <div className="flex items-center gap-2.5 border-b border-border/70 pb-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <BookOpen size={16} />
                  </div>
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-text-primary">
                    {isVietnamese ? 'Tiêu chí & Từ khóa' : 'Requirements & Keywords'}
                  </h2>
                </div>

                {requirementItems.length > 0 && (
                  <ul className="space-y-2.5">
                    {requirementItems.map((req, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-text-secondary"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                          <Check size={12} strokeWidth={2.8} />
                        </span>
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {cleanKeywords.length > 0 && (
                  <div className="space-y-2.5 border-t border-border/60 pt-3.5">
                    <span className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary">
                      <Tag size={13} className="text-primary" />
                      <span>{isVietnamese ? 'Từ khóa cần có' : 'Required keywords'}</span>
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {cleanKeywords.map((keyword, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center rounded-xl border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary"
                        >
                          {keyword}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {actionLaunchCard}
          </div>
        </div>
      )}

      {isImageZoomOpen && imageUrl && (
        <ViewportOverlay
          role="dialog"
          aria-modal="true"
          aria-label={exercise.title}
          className="fixed inset-0 z-[150] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setIsImageZoomOpen(false)}
        >
          <button
            type="button"
            aria-label={isVietnamese ? 'Đóng ảnh' : 'Close image'}
            onClick={() => setIsImageZoomOpen(false)}
            className="absolute right-4 top-4 rounded-full bg-white/20 p-2 text-white transition hover:bg-white/35 cursor-pointer"
          >
            <X className="h-6 w-6" />
          </button>
          <div
            className="relative h-[86vh] w-[90vw]"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              unoptimized
              fill
              sizes="90vw"
              src={imageUrl}
              alt={exercise.title}
              className="rounded-xl object-contain"
            />
          </div>
        </ViewportOverlay>
      )}
    </main>
  )
}
