// Khung hiển thị nội dung bài đọc Reading dạng biên tập hiện đại hỗ trợ đa tài liệu, Part 6, nhiệm vụ thực tế và tra từ chạm nhanh.
'use client'

import { useState, type ReactNode } from 'react'
import {
  BookOpen,
  CheckCircle2,
  FileText,
  Info,
  Search,
  Target,
} from 'lucide-react'
import { ReadingMedia } from '@/features/practice/components/reading.media'
import { parseMultiDocumentSections } from '@/features/practice/lib/reading-display'
import { useLanguage } from '@/hooks/use.language'
import type {
  ReadingPassage,
  ReadingQuestion,
  ReadingType,
} from '@/features/practice/types/reading'

export interface ReadingPassageViewerProps {
  passage: ReadingPassage
  readingType: ReadingType
  questions: ReadingQuestion[]
  activeQuestionIndex: number
  userAnswers: Record<string, string>
  isSubmitted: boolean
  renderText: (text: string) => ReactNode
  onSelectQuestion: (questionIndex: number) => void
}

type FontScale = 'sm' | 'md' | 'lg'

const FONT_SCALE_CLASS: Record<FontScale, string> = {
  sm: 'text-[13.5px] leading-[1.78]',
  md: 'text-[14.5px] leading-[1.82]',
  lg: 'text-[16px] leading-[1.88]',
}

const DOCUMENT_ACCENTS = [
  {
    headerBg:
      'bg-indigo-50/75 border-indigo-200/70 dark:bg-indigo-950/35 dark:border-indigo-800/50',
    badgeBg: 'bg-indigo-600 text-white',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
    stripBg: 'bg-indigo-500',
  },
  {
    headerBg:
      'bg-sky-50/75 border-sky-200/70 dark:bg-sky-950/35 dark:border-sky-800/50',
    badgeBg: 'bg-sky-600 text-white',
    iconColor: 'text-sky-600 dark:text-sky-400',
    stripBg: 'bg-sky-500',
  },
  {
    headerBg:
      'bg-emerald-50/75 border-emerald-200/70 dark:bg-emerald-950/35 dark:border-emerald-800/50',
    badgeBg: 'bg-emerald-600 text-white',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    stripBg: 'bg-emerald-500',
  },
]

function renderParagraphBlocks(
  text: string,
  renderText: (text: string) => ReactNode,
  fontClass: string,
) {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)

  return (
    <div className="space-y-3.5">
      {paragraphs.map((block, index) => (
        <p
          key={index}
          className={`whitespace-pre-line text-text-primary ${fontClass}`}
        >
          {renderText(block)}
        </p>
      ))}
    </div>
  )
}

function renderPart6InteractiveContent(
  text: string,
  questions: ReadingQuestion[],
  activeQuestionIndex: number,
  answers: Record<string, string>,
  onSelectBlank: (questionIndex: number) => void,
  renderText: (text: string) => ReactNode,
  isVi: boolean,
) {
  if (!text) return null
  const regex = /\[(\d+)\]/g
  const parts: ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    const blankNum = parseInt(match[1], 10)
    const questionIndex = questions.findIndex(
      (q) =>
        q.question_number === blankNum || questions.indexOf(q) + 1 === blankNum,
    )
    const targetIndex = questionIndex >= 0 ? questionIndex : 0
    const question = questions[targetIndex]
    const questionId = question ? question._id || question.id || '' : ''
    const selectedKey = answers[questionId]
    const options = question
      ? question.options || question.question_data?.options || []
      : []
    const selectedOptionText = options.find((opt) => opt.key === selectedKey)?.text
    const isFocused = targetIndex === activeQuestionIndex

    if (match.index > lastIndex) {
      parts.push(
        <span key={`txt-${lastIndex}`}>
          {renderText(text.substring(lastIndex, match.index))}
        </span>,
      )
    }

    parts.push(
      <button
        key={`blank-${blankNum}-${match.index}`}
        type="button"
        onClick={() => onSelectBlank(targetIndex)}
        className={`mx-1 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-xs font-bold transition-all cursor-pointer ${
          isFocused
            ? 'border-indigo-500 bg-indigo-600 text-white ring-2 ring-indigo-500/25 shadow-xs'
            : selectedOptionText
              ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
              : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200'
        }`}
      >
        <span className="tabular-nums">[{blankNum}]</span>
        {selectedOptionText ? (
          <span>{selectedOptionText}</span>
        ) : (
          <span className="font-medium opacity-85">{isVi ? 'Chọn đáp án' : 'Select answer'}</span>
        )}
      </button>,
    )

    lastIndex = regex.lastIndex
  }

  if (lastIndex < text.length) {
    parts.push(
      <span key={`txt-end-${lastIndex}`}>
        {renderText(text.substring(lastIndex))}
      </span>,
    )
  }

  return parts
}

export function ReadingPassageViewer({
  passage,
  readingType,
  questions,
  activeQuestionIndex,
  userAnswers,
  isSubmitted,
  renderText,
  onSelectQuestion,
}: ReadingPassageViewerProps) {
  const { isVietnamese: isVi } = useLanguage()
  const [fontScale, setFontScale] = useState<FontScale>('md')
  const fontClass = FONT_SCALE_CLASS[fontScale]
  const currentQuestion = questions[activeQuestionIndex]
  const multiDocs =
    readingType === 'PART_7' ? parseMultiDocumentSections(passage.content) : null

  return (
    <section
      aria-label={isVi ? 'Nội dung bài đọc và thông tin dữ liệu' : 'Reading passage and data content'}
      className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-border/85 bg-card shadow-xs lg:col-span-7"
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border/75 bg-surface-subtle/60 px-4 py-2.5 sm:px-5">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-200/70 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
            {isVi ? 'Nội dung bài đọc & Dữ liệu' : 'Passage & Data'}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label={isVi ? 'Cỡ chữ bài đọc' : 'Passage font size'}
            className="inline-flex items-center rounded-lg border border-border/80 bg-card p-0.5 shadow-2xs"
          >
            {(
              [
                { id: 'sm', label: 'A-' },
                { id: 'md', label: 'A' },
                { id: 'lg', label: 'A+' },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setFontScale(option.id)}
                className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition cursor-pointer ${
                  fontScale === option.id
                    ? 'bg-primary text-white shadow-2xs'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <span className="hidden items-center gap-1.5 rounded-lg border border-indigo-200/70 bg-indigo-50/70 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/50 dark:text-indigo-300 sm:inline-flex">
            <Search size={11} />
            <span>{isVi ? 'Chạm từ để tra nghĩa' : 'Tap any word to look up'}</span>
          </span>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto bg-surface-subtle/35 p-4 sm:p-6 space-y-4">
        {passage.media_id && passage.media_type && (
          <ReadingMedia
            id={passage.media_id}
            kind={passage.media_type}
            title={passage.title}
          />
        )}

        {readingType === 'PART_6' && (
          <article className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs sm:p-6 space-y-4">
            <div className="border-b border-border/60 pb-3.5">
              <h3 className="text-base font-extrabold tracking-tight text-text-primary sm:text-lg">
                {passage.title}
              </h3>
              {passage.source && (
                <p className="mt-1 text-[11.5px] leading-relaxed text-text-tertiary">
                  {isVi ? 'Nguồn:' : 'Source:'} {passage.source}
                </p>
              )}
            </div>
            <div className={`whitespace-pre-line text-text-primary ${fontClass}`}>
              {renderPart6InteractiveContent(
                passage.content,
                questions,
                activeQuestionIndex,
                userAnswers,
                onSelectQuestion,
                renderText,
                isVi,
              )}
            </div>
          </article>
        )}

        {readingType === 'PART_7' &&
          (multiDocs ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-border/80 bg-card px-5 py-4 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold tracking-tight text-text-primary sm:text-[17px]">
                    {passage.title}
                  </h3>
                  <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300">
                    {multiDocs.sections.length} {isVi ? 'tài liệu liên kết' : 'linked documents'}
                  </span>
                </div>
                {passage.source && (
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-text-tertiary">
                    {isVi ? 'Nguồn:' : 'Source:'} {passage.source}
                  </p>
                )}
              </div>

              {multiDocs.intro && (
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs">
                  {renderParagraphBlocks(multiDocs.intro, renderText, fontClass)}
                </div>
              )}

              {multiDocs.sections.map((section, index) => {
                const accent = DOCUMENT_ACCENTS[index % DOCUMENT_ACCENTS.length]
                return (
                  <article
                    key={`${section.label}-${index}`}
                    className="relative overflow-hidden rounded-2xl border border-border/85 bg-card shadow-2xs"
                  >
                    <div
                      className={`absolute bottom-0 left-0 top-0 w-1 ${accent.stripBg}`}
                    />
                    <div
                      className={`flex flex-wrap items-center gap-2.5 border-b px-5 py-3 pl-6 ${accent.headerBg}`}
                    >
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10.5px] font-extrabold tracking-wider ${accent.badgeBg}`}
                      >
                        <FileText size={11} />
                        <span>{section.label}</span>
                      </span>
                      {section.title && (
                        <h4 className="text-[13.5px] font-bold text-text-primary">
                          {renderText(section.title)}
                        </h4>
                      )}
                    </div>

                    <div className="p-5 pl-6 sm:p-6 sm:pl-7">
                      {renderParagraphBlocks(section.body, renderText, fontClass)}
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <article className="relative overflow-hidden rounded-2xl border border-border/85 bg-card shadow-2xs">
              <div className="absolute bottom-0 left-0 top-0 w-1 bg-gradient-to-b from-[#232DC4] to-[#4F46E5]" />
              <div className="border-b border-border/70 bg-surface-subtle/45 px-5 py-4 pl-6">
                <h3 className="text-base font-extrabold tracking-tight text-text-primary sm:text-[17px]">
                  {passage.title}
                </h3>
                {passage.source && (
                  <p className="mt-1 text-[11.5px] leading-relaxed text-text-tertiary">
                    {isVi ? 'Nguồn:' : 'Source:'} {passage.source}
                  </p>
                )}
              </div>
              <div className="p-5 pl-6 sm:p-6 sm:pl-7">
                {renderParagraphBlocks(passage.content, renderText, fontClass)}
              </div>
            </article>
          ))}

        {readingType === 'REAL_WORLD_TASK' && (
          <div className="space-y-4">
            <div className="relative overflow-hidden rounded-2xl border border-indigo-200/80 bg-indigo-50/45 p-5 pl-6 dark:border-indigo-800/50 dark:bg-indigo-950/25 space-y-3">
              <div className="absolute bottom-0 left-0 top-0 w-1 bg-indigo-500" />
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                <Target size={15} />
                <span>{isVi ? 'Nhiệm vụ của bạn (Mission Brief)' : 'Your Mission Brief'}</span>
              </div>
              <p className={`font-medium text-text-primary ${fontClass}`}>
                {renderText(
                  passage.passage_metadata?.scenario_description ||
                    passage.content,
                )}
              </p>

              {passage.passage_metadata?.requirements &&
                passage.passage_metadata.requirements.length > 0 && (
                  <div className="grid grid-cols-1 gap-2 border-t border-indigo-200/60 pt-3 sm:grid-cols-2 dark:border-indigo-800/40">
                    {passage.passage_metadata.requirements.map((req, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 rounded-xl border border-indigo-200/60 bg-card/85 px-3 py-2 text-xs font-semibold text-text-primary dark:border-indigo-800/40"
                      >
                        <CheckCircle2
                          size={14}
                          className="shrink-0 text-emerald-600"
                        />
                        <span>{req.label}</span>
                      </div>
                    ))}
                  </div>
                )}
            </div>

            {passage.passage_metadata?.data_cards ? (
              <div className="grid grid-cols-1 gap-3.5">
                {passage.passage_metadata.data_cards.map((card) => (
                  <div
                    key={card.id}
                    className="rounded-2xl border border-border/85 bg-card p-4 shadow-2xs transition-all hover:border-indigo-300/80"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2 border-b border-border/60 pb-2.5">
                      <h4 className="text-sm font-extrabold text-text-primary">
                        {card.title}
                      </h4>
                      {card.subtitle && (
                        <span className="rounded-lg bg-indigo-50 px-2.5 py-0.5 text-xs font-extrabold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                          {card.subtitle}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                      {Object.entries(card.details).map(([key, val]) => (
                        <div
                          key={key}
                          className="flex items-baseline justify-between gap-2 rounded-lg bg-surface-subtle/50 px-2.5 py-1.5"
                        >
                          <span className="text-text-tertiary">{key}:</span>
                          <span className="text-right font-semibold text-text-primary">
                            {renderText(String(val))}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs">
                {renderParagraphBlocks(passage.content, renderText, fontClass)}
              </div>
            )}
          </div>
        )}

        {readingType === 'INFO_MATCHING' && (
          <div className="space-y-3.5">
            {passage.passage_metadata?.info_paragraphs ? (
              passage.passage_metadata.info_paragraphs.map((paragraph, index) => {
                const isReferenced = currentQuestion?.paragraph_index === index
                return (
                  <article
                    key={paragraph.key}
                    className={`rounded-2xl border bg-card p-5 shadow-2xs transition-all space-y-2.5 ${
                      isReferenced
                        ? 'border-indigo-500 ring-2 ring-indigo-500/15 shadow-sm'
                        : 'border-border/85'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center rounded-lg bg-gradient-to-r from-[#232DC4] to-[#4F46E5] px-2.5 py-0.5 text-xs font-extrabold text-white">
                        {isVi ? 'Đoạn' : 'Text'} [{paragraph.key}]
                      </span>
                      <h4 className="text-sm font-bold text-text-primary">
                        {paragraph.title}
                      </h4>
                    </div>
                    <p className={`text-text-primary ${fontClass}`}>
                      {renderText(paragraph.text)}
                    </p>
                  </article>
                )
              })
            ) : (
              <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs">
                {renderParagraphBlocks(passage.content, renderText, fontClass)}
              </div>
            )}
          </div>
        )}
      </div>

      {!isSubmitted && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border/75 bg-card/90 px-4 py-2 text-[11.5px] text-text-tertiary sm:px-5">
          <div className="flex items-center gap-1.5">
            <Info size={13} className="shrink-0 text-indigo-500" />
            <span>
              {isVi
                ? 'Đáp án được lưu tự động. Bài đọc không giới hạn thời gian.'
                : 'Answers are saved automatically. Reading sessions have no time limit.'}
            </span>
          </div>
        </div>
      )}
    </section>
  )
}
