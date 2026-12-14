// Thẻ hiển thị đề bài, ảnh minh họa nền mờ sang trọng, câu hỏi gợi ý và yêu cầu của bài luyện viết Writing.
'use client'

import { useState } from 'react'
import Image from 'next/image'
import {
  ChevronDown,
  ClipboardList,
  Expand,
  HelpCircle,
  Mail,
  X,
} from 'lucide-react'
import { resolveWritingPromptBlocks } from '@/features/practice/lib/writing-prompt-display'
import type { WritingExercise } from '@/features/practice/types/writing'
import { ViewportOverlay } from '@/components/viewport.overlay'

export interface WritingResultPromptCardProps {
  exercise: WritingExercise
  imageUrl: string
  vi: boolean
}

export function WritingResultPromptCard({
  exercise,
  imageUrl,
  vi,
}: WritingResultPromptCardProps) {
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false)
  const promptBlocks = resolveWritingPromptBlocks(exercise)
  const resolvedInstructions = vi
    ? exercise.instruction_vi ||
      exercise.instructions ||
      exercise.description_vi ||
      exercise.description
    : exercise.instruction_en || exercise.description || exercise.instructions
  const cleanKeywords = (exercise.keywords || []).filter(
    (keyword) => Boolean(keyword && keyword.trim()),
  )

  return (
    <details
      open
      className="group overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-xs"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 border-b border-transparent bg-surface-subtle/35 px-5 py-4 transition group-open:border-border/70 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ClipboardList size={16} />
          </span>
          <span className="text-xs font-extrabold uppercase tracking-wider text-text-primary">
            {vi ? 'Đề bài & Yêu cầu' : 'Prompt & Requirements'}
          </span>
        </div>
        <ChevronDown className="h-4 w-4 shrink-0 text-text-tertiary transition-transform duration-200 group-open:rotate-180" />
      </summary>

      <div className="space-y-4 p-5 text-xs text-text-secondary sm:p-6 sm:text-sm">
        {imageUrl && (
          <div>
            <button
              type="button"
              onClick={() => setIsImagePreviewOpen(true)}
              className="group/photo relative block h-64 w-full overflow-hidden rounded-2xl border border-border/80 bg-slate-950/90 sm:h-72 cursor-pointer"
            >
              <Image
                src={imageUrl}
                alt=""
                fill
                unoptimized
                aria-hidden="true"
                className="scale-110 object-cover opacity-45 blur-2xl"
              />
              <div className="relative h-full w-full p-2.5">
                <Image
                  src={imageUrl}
                  alt={exercise.title}
                  fill
                  unoptimized
                  className="object-contain drop-shadow-md transition-transform duration-300 group-hover/photo:scale-[1.015]"
                />
              </div>
              <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-slate-950/75 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xs transition group-hover/photo:bg-slate-950">
                <Expand size={12} />
                <span>{vi ? 'Phóng to ảnh' : 'Expand photo'}</span>
              </span>
            </button>

            {isImagePreviewOpen && (
              <ViewportOverlay
                role="dialog"
                aria-modal="true"
                aria-label={exercise.title}
                className="fixed inset-0 z-[150] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
                onClick={() => setIsImagePreviewOpen(false)}
              >
                <button
                  type="button"
                  aria-label={vi ? 'Đóng ảnh' : 'Close image'}
                  onClick={() => setIsImagePreviewOpen(false)}
                  className="absolute right-4 top-4 rounded-full bg-white/15 p-2.5 text-white transition hover:bg-white/30 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
                <div
                  className="relative h-[85vh] w-[90vw] max-w-5xl"
                  onClick={(event) => event.stopPropagation()}
                >
                  <Image
                    src={imageUrl}
                    alt={exercise.title}
                    fill
                    unoptimized
                    className="object-contain"
                  />
                </div>
              </ViewportOverlay>
            )}
          </div>
        )}

        {resolvedInstructions && (
          <p className="whitespace-pre-wrap leading-relaxed text-text-primary">
            {resolvedInstructions}
          </p>
        )}

        {exercise.guiding_questions && exercise.guiding_questions.length > 0 && (
          <div className="space-y-2.5 rounded-2xl border border-indigo-200/75 bg-indigo-50/45 p-4 dark:border-indigo-800/50 dark:bg-indigo-950/25">
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
              <HelpCircle size={14} />
              <span>
                {vi
                  ? 'Câu hỏi gợi ý cho bức ảnh'
                  : 'Guiding Questions for the Picture'}
              </span>
            </div>
            <ol className="space-y-2">
              {exercise.guiding_questions.map((question, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl border border-indigo-200/50 bg-card/85 px-3 py-2.5 text-text-primary dark:border-indigo-800/40"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-indigo-600/12 text-[10.5px] font-black text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300 tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-semibold leading-snug">{question}</p>
                    {exercise.guiding_questions_vi?.[idx] && (
                      <p className="text-xs italic text-text-secondary">
                        {exercise.guiding_questions_vi[idx]}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}

        {promptBlocks.sourceText && (
          <div className="space-y-2 rounded-2xl border border-border/70 bg-surface-subtle/55 p-4">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary">
              <Mail size={12} />
              <span>
                {exercise.exercise_type === 'WRITE_EMAIL'
                  ? vi
                    ? 'Email nguồn'
                    : 'Original email'
                  : vi
                    ? 'Văn bản nguồn'
                    : 'Source text'}
              </span>
            </span>
            <p className="whitespace-pre-wrap leading-relaxed text-text-primary">
              {promptBlocks.sourceText}
            </p>
            {vi && promptBlocks.sourceTextVi && (
              <p className="whitespace-pre-wrap border-t border-border/60 pt-2 text-xs italic text-text-secondary">
                {promptBlocks.sourceTextVi}
              </p>
            )}
          </div>
        )}

        {promptBlocks.promptEn && (
          <div className="rounded-2xl border border-border/75 bg-surface-subtle/60 p-4 space-y-2.5">
            <span className="block text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary">
              {vi ? 'Đề bài' : 'Prompt'}
            </span>
            <p className="whitespace-pre-wrap text-sm font-semibold leading-relaxed text-text-primary sm:text-[15px]">
              {promptBlocks.promptEn}
            </p>
            {vi && promptBlocks.promptVi && (
              <p className="whitespace-pre-wrap border-t border-border/60 pt-2.5 text-xs leading-relaxed text-text-secondary sm:text-[13px]">
                {promptBlocks.promptVi}
              </p>
            )}
          </div>
        )}

        {(exercise.min_words ||
          exercise.max_words ||
          cleanKeywords.length > 0) && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {exercise.min_words && (
              <span className="rounded-xl border border-border/80 bg-surface-subtle px-3 py-1 text-xs font-bold text-text-primary">
                {vi
                  ? `Tối thiểu ${exercise.min_words} từ`
                  : `Min ${exercise.min_words} words`}
              </span>
            )}
            {exercise.max_words && (
              <span className="rounded-xl border border-border/80 bg-surface-subtle px-3 py-1 text-xs font-bold text-text-primary">
                {vi
                  ? `Tối đa ${exercise.max_words} từ`
                  : `Max ${exercise.max_words} words`}
              </span>
            )}
            {cleanKeywords.map((keyword, index) => (
              <span
                key={index}
                className="rounded-full border border-indigo-200/80 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300"
              >
                {keyword}
              </span>
            ))}
          </div>
        )}
      </div>
    </details>
  )
}
