// Thẻ hiển thị chi tiết câu hỏi, media, lựa chọn đáp án, đánh giá AI và giải thích bài làm.
'use client'

import Image from 'next/image'
import {
  AlertCircle,
  BookOpenCheck,
  Bot,
  CheckCircle2,
  Lightbulb,
  PenTool,
  Volume2,
  XCircle,
} from 'lucide-react'
import { CustomAudioPlayer } from '@/components/custom.audio.player'
import { resolveMediaUrl } from '@/utils/media.utils'

export interface AttemptAnswerDetail {
  question_number: number
  selected_option?: string
  correct_option: string
  is_correct: boolean
  is_skipped: boolean
  whisper_transcript?: string
  ai_score?: number
  ai_feedback?: {
    pronunciation_score?: number
    fluency_score?: number
    grammar_score?: number
    vocabulary_score?: number
    detailed_comment?: string
    improvement_tips?: string[]
  }
  question_id?: {
    question_text_en?: string
    question_text_vi?: string
    options?: Array<{ key: string; text_en: string; text_vi?: string }>
    explanation_en?: string
    explanation_vi?: string
    correct_option?: string
    image_url?: string
    audio_url?: string
    media_url?: string
  }
}

export interface CourseQuestionDetail {
  question_number: number
  question_text: string
  options: string[]
  correct_answer: string
  correct_index?: number
  selected_index?: number
  selected_option?: string
  is_correct?: boolean
  explanation?: string
  media_url?: string
  image_url?: string
}

type QuestionStatus = 'CORRECT' | 'INCORRECT' | 'SKIPPED'

const getAudioSrc = (str?: string): string => {
  if (!str) return ''
  const trimmed = str.trim()
  if (/^data:audio/i.test(trimmed)) {
    const commaIdx = trimmed.indexOf(',')
    if (commaIdx !== -1) {
      const header = trimmed.substring(0, commaIdx).toLowerCase()
      const body = trimmed.substring(commaIdx + 1)
      return `${header},${body}`
    }
  }
  return trimmed
}

const isAudioString = (str?: string): boolean => {
  if (!str) return false
  const s = str.trim().toLowerCase()
  return (
    s.startsWith('data:audio/') ||
    s.startsWith('blob:') ||
    s.includes('audio/webm') ||
    s.includes('audio/mp3') ||
    s.includes('audio/wav') ||
    s.includes('audio/ogg') ||
    s.includes('audio/m4a') ||
    /\.(mp3|wav|ogg|webm|m4a|aac)(\?.*)?$/i.test(s)
  )
}

function getStatusStyles(status: QuestionStatus) {
  if (status === 'CORRECT') {
    return {
      accentBar: 'bg-emerald-500',
      headerBg:
        'border-emerald-200/70 bg-gradient-to-r from-emerald-50/80 via-emerald-50/30 to-card dark:border-emerald-800/40 dark:from-emerald-950/35 dark:via-card dark:to-card',
      numberBadge: 'bg-emerald-600 text-white shadow-xs shadow-emerald-600/20',
      statusPill:
        'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300',
      userValue: 'text-emerald-700 dark:text-emerald-300',
    }
  }
  if (status === 'SKIPPED') {
    return {
      accentBar: 'bg-amber-400',
      headerBg:
        'border-amber-200/70 bg-gradient-to-r from-amber-50/80 via-amber-50/30 to-card dark:border-amber-800/40 dark:from-amber-950/35 dark:via-card dark:to-card',
      numberBadge: 'bg-amber-500 text-white shadow-xs shadow-amber-500/20',
      statusPill:
        'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300',
      userValue: 'text-amber-700 dark:text-amber-300',
    }
  }
  return {
    accentBar: 'bg-rose-500',
    headerBg:
      'border-rose-200/70 bg-gradient-to-r from-rose-50/80 via-rose-50/30 to-card dark:border-rose-800/40 dark:from-rose-950/35 dark:via-card dark:to-card',
    numberBadge: 'bg-rose-600 text-white shadow-xs shadow-rose-600/20',
    statusPill:
      'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300',
    userValue: 'text-rose-600 dark:text-rose-400 line-through',
  }
}

function AnswerComparisonStrip({
  status,
  selectedLabel,
  correctLabel,
}: {
  status: QuestionStatus
  selectedLabel: string
  correctLabel: string
}) {
  const styles = getStatusStyles(status)

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      <div className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-surface-subtle/60 px-3.5 py-2.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
          Lựa chọn của bạn
        </span>
        <span className={`text-sm font-black ${styles.userValue}`}>
          {selectedLabel}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/55 px-3.5 py-2.5 dark:border-emerald-800/50 dark:bg-emerald-950/35">
        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700/80 dark:text-emerald-300/80">
          Đáp án chuẩn xác
        </span>
        <span className="text-sm font-black text-emerald-700 dark:text-emerald-300">
          {correctLabel}
        </span>
      </div>
    </div>
  )
}

function QuestionOptionTile({
  optionKey,
  text,
  isCorrect,
  isSelected,
}: {
  optionKey: string
  text: string
  isCorrect: boolean
  isSelected: boolean
}) {
  const isWrongSelected = !isCorrect && isSelected

  return (
    <div
      className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 transition-all ${
        isCorrect
          ? 'border-emerald-300/90 bg-emerald-50/75 text-emerald-950 shadow-2xs dark:border-emerald-700/60 dark:bg-emerald-950/45 dark:text-emerald-100'
          : isWrongSelected
            ? 'border-rose-300/90 bg-rose-50/75 text-rose-950 dark:border-rose-700/60 dark:bg-rose-950/45 dark:text-rose-100'
            : 'border-border/80 bg-surface-subtle/40 text-text-secondary'
      }`}
    >
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
          isCorrect
            ? 'bg-emerald-600 text-white shadow-xs'
            : isWrongSelected
              ? 'bg-rose-600 text-white shadow-xs'
              : 'border border-border bg-card text-text-tertiary'
        }`}
      >
        {optionKey}
      </span>

      <span
        className={`flex-1 text-[13px] leading-snug ${
          isCorrect || isWrongSelected ? 'font-semibold' : 'font-medium'
        } ${isWrongSelected ? 'line-through opacity-85' : ''}`}
      >
        {text}
      </span>

      {isCorrect && (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-600/15 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 size={13} />
          <span className="hidden sm:inline">Đúng</span>
        </span>
      )}

      {isWrongSelected && (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-600/15 px-2 py-0.5 text-[10px] font-extrabold text-rose-700 dark:text-rose-300">
          <XCircle size={13} />
          <span className="hidden sm:inline">Bạn chọn</span>
        </span>
      )}
    </div>
  )
}

interface ToeicQuestionCardProps {
  answer: AttemptAnswerDetail
}

export function ToeicQuestionCard({ answer }: ToeicQuestionCardProps) {
  const q = answer.question_id
  const isCorrect = answer.is_correct
  const isSkipped = answer.is_skipped || !answer.selected_option
  const status: QuestionStatus = isCorrect
    ? 'CORRECT'
    : isSkipped
      ? 'SKIPPED'
      : 'INCORRECT'
  const styles = getStatusStyles(status)

  const correctKey = answer.correct_option
  const rawAnswer = answer.selected_option || ''
  const isAudioAns = isAudioString(rawAnswer)
  const audioSrc = q?.audio_url || q?.media_url
  const hasImage = Boolean(q?.image_url)

  return (
    <article
      id={`question-${answer.question_number}`}
      className="scroll-mt-24 relative overflow-hidden rounded-[24px] border border-border/85 bg-card shadow-2xs transition-shadow hover:shadow-md"
    >
      <span
        aria-hidden="true"
        className={`absolute bottom-0 left-0 top-0 w-1 ${styles.accentBar}`}
      />

      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5 pl-6 ${styles.headerBg}`}
      >
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex h-7 items-center rounded-lg px-2.5 text-xs font-black tabular-nums ${styles.numberBadge}`}
          >
            Câu {answer.question_number}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${styles.statusPill}`}
          >
            {status === 'CORRECT' ? (
              <>
                <CheckCircle2 size={12} />
                <span>Làm đúng</span>
              </>
            ) : status === 'SKIPPED' ? (
              <>
                <AlertCircle size={12} />
                <span>Chưa làm</span>
              </>
            ) : (
              <>
                <XCircle size={12} />
                <span>Chưa chính xác</span>
              </>
            )}
          </span>
        </div>

        {!isAudioAns && (
          <div className="flex items-center gap-2 text-[11.5px] font-bold">
            <span className="text-text-tertiary">Đáp án đúng:</span>
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-emerald-600 px-1.5 text-xs font-black text-white">
              {correctKey}
            </span>
          </div>
        )}
      </div>

      <div className="space-y-4 p-5 pl-6">
        {hasImage ? (
          <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-12">
            <div className="overflow-hidden rounded-2xl border border-border/85 bg-surface-subtle shadow-2xs md:col-span-5">
              <Image
                src={resolveMediaUrl(q?.image_url)}
                alt={`Hình minh họa câu ${answer.question_number}`}
                width={640}
                height={420}
                unoptimized
                className="h-auto w-full object-cover"
              />
            </div>

            <div className="space-y-3.5 md:col-span-7">
              {q?.question_text_en && (
                <p className="text-sm font-semibold leading-relaxed text-text-primary">
                  {q.question_text_en}
                </p>
              )}

              {audioSrc && (
                <CustomAudioPlayer
                  src={resolveMediaUrl(audioSrc)}
                  title={`Audio câu ${answer.question_number}`}
                />
              )}

              {isAudioAns ? (
                <CustomAudioPlayer
                  src={getAudioSrc(rawAnswer)}
                  title="Bản ghi âm bài nói của bạn"
                />
              ) : (
                <AnswerComparisonStrip
                  status={status}
                  selectedLabel={answer.selected_option ?? 'Chưa chọn'}
                  correctLabel={correctKey}
                />
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {q?.question_text_en && (
              <p className="text-sm font-semibold leading-relaxed text-text-primary">
                {q.question_text_en}
              </p>
            )}

            {audioSrc && (
              <div className="max-w-2xl">
                <CustomAudioPlayer
                  src={resolveMediaUrl(audioSrc)}
                  title={`Audio câu ${answer.question_number}`}
                />
              </div>
            )}

            {isAudioAns ? (
              <div className="max-w-2xl">
                <CustomAudioPlayer
                  src={getAudioSrc(rawAnswer)}
                  title="Bản ghi âm bài nói của bạn"
                />
              </div>
            ) : (
              <AnswerComparisonStrip
                status={status}
                selectedLabel={answer.selected_option ?? 'Chưa chọn'}
                correctLabel={correctKey}
              />
            )}
          </div>
        )}

        {q?.options && q.options.length > 0 && (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {q.options.map((opt, oIdx) => {
              const optKey = opt.key || ['A', 'B', 'C', 'D'][oIdx]
              return (
                <QuestionOptionTile
                  key={oIdx}
                  optionKey={optKey}
                  text={opt.text_en || opt.text_vi || ''}
                  isCorrect={correctKey === optKey}
                  isSelected={answer.selected_option === optKey}
                />
              )
            })}
          </div>
        )}

        {!isAudioAns &&
          rawAnswer.length > 15 &&
          (!q?.options || q.options.length === 0) && (
            <div className="space-y-2 rounded-2xl border border-border/80 bg-surface-subtle/50 p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                <PenTool size={14} />
                <span>Bài viết của bạn</span>
              </div>
              <p className="whitespace-pre-wrap rounded-xl border border-border bg-card p-3.5 text-xs leading-relaxed text-text-primary">
                {rawAnswer}
              </p>
            </div>
          )}

        {(answer.whisper_transcript ||
          answer.ai_score !== undefined ||
          answer.ai_feedback) && (
          <div className="space-y-3 rounded-2xl border border-violet-200/80 bg-gradient-to-br from-violet-50/80 via-indigo-50/40 to-card p-4 dark:border-violet-800/50 dark:from-violet-950/35 dark:via-indigo-950/20 dark:to-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-violet-700 dark:text-violet-300">
                <Bot size={15} />
                <span>Đánh Giá & Chấm Điểm Từ AI (Whisper STT + AI Evaluator)</span>
              </div>
              {answer.ai_score !== undefined && (
                <span className="rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-3 py-0.5 text-xs font-black text-white shadow-xs tabular-nums">
                  Điểm AI: {answer.ai_score}/100
                </span>
              )}
            </div>

            {answer.whisper_transcript && (
              <div className="space-y-1 rounded-xl border border-violet-200/60 bg-card p-3 dark:border-violet-900/50">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-violet-600 dark:text-violet-400">
                  <Volume2 size={13} />
                  <span>Nội dung bài nói đã nhận diện (Whisper STT)</span>
                </div>
                <p className="pl-1 text-xs font-medium italic text-text-primary">
                  &ldquo;{answer.whisper_transcript}&rdquo;
                </p>
              </div>
            )}

            {answer.ai_feedback && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {answer.ai_feedback.pronunciation_score !== undefined && (
                    <div className="rounded-xl border border-violet-200/60 bg-card p-2.5 text-center dark:border-violet-900/50">
                      <span className="block text-[10px] font-bold uppercase text-text-tertiary">
                        Phát âm
                      </span>
                      <span className="text-sm font-black text-violet-600 tabular-nums dark:text-violet-400">
                        {answer.ai_feedback.pronunciation_score}/100
                      </span>
                    </div>
                  )}
                  {answer.ai_feedback.fluency_score !== undefined && (
                    <div className="rounded-xl border border-indigo-200/60 bg-card p-2.5 text-center dark:border-indigo-900/50">
                      <span className="block text-[10px] font-bold uppercase text-text-tertiary">
                        Trôi chảy
                      </span>
                      <span className="text-sm font-black text-indigo-600 tabular-nums dark:text-indigo-400">
                        {answer.ai_feedback.fluency_score}/100
                      </span>
                    </div>
                  )}
                  {answer.ai_feedback.grammar_score !== undefined && (
                    <div className="rounded-xl border border-sky-200/60 bg-card p-2.5 text-center dark:border-sky-900/50">
                      <span className="block text-[10px] font-bold uppercase text-text-tertiary">
                        Ngữ pháp
                      </span>
                      <span className="text-sm font-black text-sky-600 tabular-nums dark:text-sky-400">
                        {answer.ai_feedback.grammar_score}/100
                      </span>
                    </div>
                  )}
                  {answer.ai_feedback.vocabulary_score !== undefined && (
                    <div className="rounded-xl border border-emerald-200/60 bg-card p-2.5 text-center dark:border-emerald-900/50">
                      <span className="block text-[10px] font-bold uppercase text-text-tertiary">
                        Từ vựng
                      </span>
                      <span className="text-sm font-black text-emerald-600 tabular-nums dark:text-emerald-400">
                        {answer.ai_feedback.vocabulary_score}/100
                      </span>
                    </div>
                  )}
                </div>

                {answer.ai_feedback.detailed_comment && (
                  <div className="space-y-1 rounded-xl border border-violet-200/60 bg-card p-3 text-xs text-text-primary dark:border-violet-900/50">
                    <span className="block font-extrabold text-violet-700 dark:text-violet-300">
                      Nhận xét chi tiết từ AI
                    </span>
                    <p className="whitespace-pre-wrap leading-relaxed text-text-secondary">
                      {answer.ai_feedback.detailed_comment}
                    </p>
                  </div>
                )}

                {answer.ai_feedback.improvement_tips &&
                  answer.ai_feedback.improvement_tips.length > 0 && (
                    <div className="space-y-1.5 rounded-xl border border-amber-200/80 bg-amber-50/75 p-3 text-xs text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/35 dark:text-amber-200">
                      <span className="flex items-center gap-1.5 font-extrabold text-amber-700 dark:text-amber-300">
                        <Lightbulb size={14} />
                        <span>Gợi ý cải thiện</span>
                      </span>
                      <ul className="list-disc space-y-0.5 pl-5 text-[11.5px]">
                        {answer.ai_feedback.improvement_tips.map((tip, tIdx) => (
                          <li key={tIdx}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  )}
              </div>
            )}
          </div>
        )}

        {(q?.explanation_en || q?.explanation_vi) && (
          <div className="space-y-2.5 rounded-2xl border border-sky-200/80 bg-sky-50/55 p-4 text-xs dark:border-sky-800/50 dark:bg-sky-950/30">
            <div className="flex items-center gap-1.5 font-extrabold text-sky-700 dark:text-sky-300">
              <BookOpenCheck size={15} />
              <span>Giải thích chi tiết</span>
            </div>
            {q?.explanation_en && (
              <p className="leading-relaxed text-text-primary">
                {q.explanation_en}
              </p>
            )}
            {q?.explanation_vi && (
              <p className="border-t border-sky-200/60 pt-2 italic leading-relaxed text-text-secondary dark:border-sky-800/40">
                {q.explanation_vi}
              </p>
            )}
          </div>
        )}
      </div>
    </article>
  )
}

interface CourseQuestionCardProps {
  question: CourseQuestionDetail
  courseTitle?: string
  courseId?: string
}

export function CourseQuestionCard({
  question,
  courseTitle,
}: CourseQuestionCardProps) {
  const isAnswered =
    (question.selected_index !== undefined && question.selected_index >= 0) ||
    Boolean(question.selected_option)
  const isCorrect = question.is_correct === true
  const isSkipped = !isAnswered
  const status: QuestionStatus = isCorrect
    ? 'CORRECT'
    : isSkipped
      ? 'SKIPPED'
      : 'INCORRECT'
  const styles = getStatusStyles(status)

  const selectedLabel = (() => {
    if (question.selected_index !== undefined && question.selected_index >= 0) {
      const letter =
        ['A', 'B', 'C', 'D'][question.selected_index] ||
        String(question.selected_index + 1)
      const text = question.options?.[question.selected_index]
      return text ? `${letter}. ${text}` : letter
    }
    if (question.selected_option) {
      return question.selected_option
    }
    return 'Chưa chọn'
  })()

  const correctLabel = (() => {
    if (question.correct_index !== undefined && question.correct_index >= 0) {
      const letter =
        ['A', 'B', 'C', 'D'][question.correct_index] ||
        String(question.correct_index + 1)
      const text = question.options?.[question.correct_index]
      return text ? `${letter}. ${text}` : letter
    }
    if (question.correct_answer) {
      return question.correct_answer
    }
    return 'Đang cập nhật'
  })()

  const isAudioAns = isAudioString(question.selected_option)
  const hasImage = Boolean(question.image_url)

  return (
    <article
      id={`question-${question.question_number}`}
      className="scroll-mt-24 relative overflow-hidden rounded-[24px] border border-border/85 bg-card shadow-2xs transition-shadow hover:shadow-md"
    >
      <span
        aria-hidden="true"
        className={`absolute bottom-0 left-0 top-0 w-1 ${styles.accentBar}`}
      />

      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5 pl-6 ${styles.headerBg}`}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex h-7 items-center rounded-lg px-2.5 text-xs font-black tabular-nums ${styles.numberBadge}`}
          >
            Câu {question.question_number}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${styles.statusPill}`}
          >
            {status === 'CORRECT' ? (
              <>
                <CheckCircle2 size={12} />
                <span>Làm đúng (+1 điểm)</span>
              </>
            ) : status === 'SKIPPED' ? (
              <>
                <AlertCircle size={12} />
                <span>Chưa làm</span>
              </>
            ) : (
              <>
                <XCircle size={12} />
                <span>Chưa chính xác (0 điểm)</span>
              </>
            )}
          </span>
        </div>

        {courseTitle && (
          <span className="rounded-full border border-border/80 bg-card px-2.5 py-0.5 text-[10.5px] font-bold text-text-secondary">
            {courseTitle}
          </span>
        )}
      </div>

      <div className="space-y-4 p-5 pl-6">
        {hasImage ? (
          <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-12">
            <div className="overflow-hidden rounded-2xl border border-border/85 bg-surface-subtle shadow-2xs md:col-span-5">
              <Image
                src={resolveMediaUrl(question.image_url)}
                alt={`Hình minh họa câu ${question.question_number}`}
                width={640}
                height={420}
                unoptimized
                className="h-auto w-full object-cover"
              />
            </div>

            <div className="space-y-3.5 md:col-span-7">
              {question.question_text && (
                <p className="text-sm font-semibold leading-relaxed text-text-primary">
                  {question.question_text}
                </p>
              )}

              {question.media_url && (
                <CustomAudioPlayer
                  src={resolveMediaUrl(question.media_url)}
                  title={`Audio câu ${question.question_number}`}
                />
              )}

              {isAudioAns ? (
                <CustomAudioPlayer
                  src={question.selected_option}
                  title="Bản ghi âm bài nói của bạn"
                />
              ) : (
                <AnswerComparisonStrip
                  status={status}
                  selectedLabel={selectedLabel}
                  correctLabel={correctLabel}
                />
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {question.question_text && (
              <p className="text-sm font-semibold leading-relaxed text-text-primary">
                {question.question_text}
              </p>
            )}

            {question.media_url && (
              <div className="max-w-2xl">
                <CustomAudioPlayer
                  src={resolveMediaUrl(question.media_url)}
                  title={`Audio câu ${question.question_number}`}
                />
              </div>
            )}

            {isAudioAns ? (
              <div className="max-w-2xl">
                <CustomAudioPlayer
                  src={question.selected_option}
                  title="Bản ghi âm bài nói của bạn"
                />
              </div>
            ) : (
              <AnswerComparisonStrip
                status={status}
                selectedLabel={selectedLabel}
                correctLabel={correctLabel}
              />
            )}
          </div>
        )}

        {question.options && question.options.length > 0 && (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {question.options.map((opt, oIdx) => {
              const optKey = ['A', 'B', 'C', 'D'][oIdx] || String(oIdx + 1)
              const isOptCorrect = Boolean(
                question.correct_index === oIdx ||
                  question.correct_answer === optKey ||
                  question.correct_answer?.toLowerCase() === opt.toLowerCase() ||
                  question.correct_answer?.startsWith(optKey),
              )

              const isOptSelected = Boolean(
                question.selected_index === oIdx ||
                  question.selected_option === optKey ||
                  question.selected_option?.toLowerCase() === opt.toLowerCase() ||
                  question.selected_option?.startsWith(optKey),
              )

              return (
                <QuestionOptionTile
                  key={oIdx}
                  optionKey={optKey}
                  text={opt}
                  isCorrect={isOptCorrect}
                  isSelected={isOptSelected}
                />
              )
            })}
          </div>
        )}

        {question.explanation && (
          <div className="space-y-1.5 rounded-2xl border border-sky-200/80 bg-sky-50/55 p-4 text-xs dark:border-sky-800/50 dark:bg-sky-950/30">
            <div className="flex items-center gap-1.5 font-extrabold text-sky-700 dark:text-sky-300">
              <BookOpenCheck size={15} />
              <span>Giải thích chi tiết</span>
            </div>
            <p className="leading-relaxed text-text-primary">
              {question.explanation}
            </p>
          </div>
        )}
      </div>
    </article>
  )
}
