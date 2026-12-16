// Thẻ hiển thị chi tiết câu hỏi, media, lựa chọn đáp án, đánh giá AI và giải thích bài làm.
'use client'

import Image from 'next/image'
import {
  AlertCircle,
  AlertTriangle,
  BookOpenCheck,
  Bot,
  CheckCircle2,
  Lightbulb,
  Mic,
  PenTool,
  Sparkles,
  ThumbsUp,
  Volume2,
  XCircle,
} from 'lucide-react'
import { CustomAudioPlayer } from '@/components/custom.audio.player'
import { RichTextContent } from '@/components/rich.text.content'
import { useLanguage } from '@/hooks/use.language'
import { resolveMediaUrl } from '@/utils/media.utils'
import { CourseQuestionAiExplain } from '@/features/toeic/components/course.question.ai.explain'

export interface AiGrammarErrorItem {
  original?: string
  error?: string
  corrected?: string
  correction?: string
  explanation?: string
  reason?: string
}

export interface AiVocabularyErrorItem {
  original?: string
  word?: string
  suggestion?: string
  corrected?: string
  explanation?: string
  reason?: string
}

export interface AiMispronouncedWordItem {
  word?: string
  expected?: string
  actual?: string
  tip?: string
  suggestion?: string
}

export interface AttemptAiFeedback {
  pronunciation_score?: number
  fluency_score?: number
  task_achievement_score?: number
  coherence_score?: number
  grammar_score?: number
  vocabulary_score?: number
  detailed_comment?: string
  improvement_tips?: string[]
  strengths?: string[]
  weaknesses?: string[]
  grammar_errors?: Array<AiGrammarErrorItem | string>
  vocabulary_errors?: Array<AiVocabularyErrorItem | string>
  mispronounced_words?: Array<AiMispronouncedWordItem | string>
  improved_version?: string
  evaluation_failed?: boolean
  task_assessment?: {
    outcome?: 'ON_TASK' | 'PARTIAL' | 'OFF_TOPIC' | 'UNGRADABLE' | 'UNCERTAIN' | string
    reason?: string
  }
  score_policy?: {
    pre_policy_score?: number
    final_score?: number
    applied_cap?: number | null
    reason_code?: string
    cap_reasons?: Array<{ code?: string; cap?: number; detail?: string }>
  }
}

export function ExamTaskGateBanner({
  feedback,
  isVi = true,
}: {
  feedback?: AttemptAiFeedback
  isVi?: boolean
}) {
  if (!feedback || feedback.evaluation_failed) return null
  const taskAssessment = feedback.task_assessment
  const scorePolicy = feedback.score_policy
  const capReasons = Array.isArray(scorePolicy?.cap_reasons)
    ? scorePolicy.cap_reasons.filter((r) => Boolean(r?.detail))
    : []
  const outcome = String(taskAssessment?.outcome || '').toUpperCase()
  const showBanner =
    Boolean(outcome && outcome !== 'ON_TASK') ||
    capReasons.length > 0 ||
    (typeof scorePolicy?.applied_cap === 'number' &&
      typeof scorePolicy?.pre_policy_score === 'number' &&
      scorePolicy.final_score !== scorePolicy.pre_policy_score)

  if (!showBanner) return null

  const isSevere = outcome === 'OFF_TOPIC' || outcome === 'UNGRADABLE'
  const title =
    outcome === 'OFF_TOPIC'
      ? isVi ? 'Trả lời lạc đề' : 'Off-topic response'
      : outcome === 'UNGRADABLE'
        ? isVi ? 'Chưa đủ dữ liệu chấm điểm' : 'Insufficient speech / text'
        : outcome === 'PARTIAL'
          ? isVi ? 'Mới đáp ứng một phần đề bài' : 'Partially fulfilled task'
          : isVi ? 'Áp dụng trần điểm theo quy chuẩn' : 'Score policy cap applied'

  return (
    <div
      className={
        isSevere
          ? 'space-y-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-900 dark:text-rose-200'
          : 'space-y-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-extrabold">
          <AlertTriangle size={14} />
          <span>{title}</span>
        </span>
        {typeof scorePolicy?.applied_cap === 'number' && (
          <span className="rounded-full border border-current/25 px-2 py-0.5 text-[11px] font-black tabular-nums">
            {isVi ? `Trần ${scorePolicy.applied_cap}/100` : `Cap ${scorePolicy.applied_cap}/100`}
          </span>
        )}
      </div>
      {taskAssessment?.reason && (
        <p className="leading-relaxed opacity-95">{taskAssessment.reason}</p>
      )}
      {capReasons.length > 0 && (
        <ul className="list-disc space-y-0.5 pl-4 text-[11.5px] opacity-90">
          {capReasons.map((cr, idx) => (
            <li key={`${cr.code || 'cap'}-${idx}`}>{cr.detail}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

export interface AttemptAnswerDetail {
  question_number: number
  part_number?: number | string
  skill_type?: string
  question_type?: string
  selected_option?: string
  correct_option: string
  is_correct: boolean
  is_skipped: boolean
  whisper_transcript?: string
  ai_score?: number
  ai_feedback?: AttemptAiFeedback
  question_id?: {
    part_number?: number | string
    skill_type?: string
    question_type?: string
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
  audio_url?: string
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
  isVi,
}: {
  status: QuestionStatus
  selectedLabel: string
  correctLabel: string
  isVi: boolean
}) {
  const styles = getStatusStyles(status)

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      <div className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-surface-subtle/60 px-3.5 py-2.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
          {isVi ? 'Lựa chọn của bạn' : 'Your Answer'}
        </span>
        <span className={`text-sm font-black ${styles.userValue}`}>
          {selectedLabel}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/55 px-3.5 py-2.5 dark:border-emerald-800/50 dark:bg-emerald-950/35">
        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700/80 dark:text-emerald-300/80">
          {isVi ? 'Đáp án chuẩn xác' : 'Correct Answer'}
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
  isVi,
}: {
  optionKey: string
  text: string
  isCorrect: boolean
  isSelected: boolean
  isVi: boolean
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
          <span className="hidden sm:inline">{isVi ? 'Đúng' : 'Correct'}</span>
        </span>
      )}

      {isWrongSelected && (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-600/15 px-2 py-0.5 text-[10px] font-extrabold text-rose-700 dark:text-rose-300">
          <XCircle size={13} />
          <span className="hidden sm:inline">{isVi ? 'Bạn chọn' : 'Selected'}</span>
        </span>
      )}
    </div>
  )
}

interface ToeicQuestionCardProps {
  answer: AttemptAnswerDetail
}

export function ToeicQuestionCard({ answer }: ToeicQuestionCardProps) {
  const { isVietnamese: isVi } = useLanguage()
  const q = answer.question_id
  const isCorrect = answer.is_correct
  const isSkipped = answer.is_skipped || !answer.selected_option?.trim()
  const status: QuestionStatus = isCorrect
    ? 'CORRECT'
    : isSkipped
      ? 'SKIPPED'
      : 'INCORRECT'
  const styles = getStatusStyles(status)

  const correctKey = (answer.correct_option || '').trim()
  const rawAnswer = answer.selected_option || ''
  const trimmedAnswer = rawAnswer.trim()
  const isAudioAns = isAudioString(rawAnswer)

  const rawPart = answer.part_number ?? q?.part_number
  const partNum = typeof rawPart === 'number' ? rawPart : Number(rawPart)
  const partStr = String(rawPart ?? '').toLowerCase()
  const skillType = String(answer.skill_type ?? q?.skill_type ?? '').toUpperCase()
  const questionType = String(answer.question_type ?? q?.question_type ?? '').toUpperCase()
  const hasOptions = Boolean(q?.options && q.options.length > 0)
  const hasCorrectKey = correctKey.length > 0

  const isSpeaking = Boolean(
    isAudioAns ||
      partNum === 8 ||
      partStr.includes('speak') ||
      skillType === 'SPEAKING' ||
      questionType === 'SPEAKING' ||
      Boolean(answer.whisper_transcript) ||
      answer.ai_feedback?.pronunciation_score !== undefined ||
      answer.ai_feedback?.fluency_score !== undefined,
  )

  const isWriting = Boolean(
    !isSpeaking &&
      (partNum === 9 ||
        partStr.includes('writ') ||
        skillType === 'WRITING' ||
        questionType === 'WRITING' ||
        questionType === 'ESSAY' ||
        answer.ai_feedback?.task_achievement_score !== undefined ||
        answer.ai_feedback?.coherence_score !== undefined ||
        (!hasOptions &&
          !hasCorrectKey &&
          (answer.ai_score !== undefined || Boolean(answer.ai_feedback) || trimmedAnswer.length > 0))),
  )

  const isConstructedResponse = isSpeaking || isWriting
  const essayWordCount = trimmedAnswer ? trimmedAnswer.split(/\s+/).filter(Boolean).length : 0

  const audioSrc = q?.audio_url || q?.media_url
  const hasImage = Boolean(q?.image_url)

  const renderUserResponseBlock = (constrainWidth: boolean) => {
    if (isSpeaking) {
      if (isAudioAns) {
        return (
          <div className={constrainWidth ? 'max-w-2xl' : undefined}>
            <CustomAudioPlayer
              src={getAudioSrc(rawAnswer)}
              title={isVi ? 'Bản ghi âm bài nói của bạn' : 'Your Speaking Recording'}
            />
          </div>
        )
      }
      return (
        <div className="space-y-2 rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4 dark:border-amber-800/50 dark:bg-amber-950/20">
          <div className="flex items-center gap-2 text-xs font-extrabold text-amber-700 dark:text-amber-300">
            <Mic size={14} />
            <span>{isVi ? 'Câu trả lời bài nói của bạn' : 'Your Speaking Response'}</span>
          </div>
          {trimmedAnswer ? (
            <p className="whitespace-pre-wrap rounded-xl border border-border bg-card p-3.5 text-xs leading-relaxed text-text-primary">
              {rawAnswer}
            </p>
          ) : (
            <p className="text-xs italic text-text-tertiary">
              {isVi ? 'Chưa trả lời' : 'No response'}
            </p>
          )}
        </div>
      )
    }

    if (isWriting) {
      return (
        <div className="space-y-2 rounded-2xl border border-indigo-200/80 bg-indigo-50/35 p-4 dark:border-indigo-800/50 dark:bg-indigo-950/20">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
              <PenTool size={14} />
              <span>{isVi ? 'Bài viết của bạn' : 'Your Writing Response'}</span>
            </div>
            <span className="rounded-full border border-indigo-200/80 bg-card px-2.5 py-0.5 text-[11px] font-bold text-text-secondary tabular-nums dark:border-indigo-800/60">
              {essayWordCount} {isVi ? 'từ' : 'words'}
            </span>
          </div>
          {trimmedAnswer ? (
            <p className="whitespace-pre-wrap rounded-xl border border-border bg-card p-3.5 text-xs leading-relaxed text-text-primary">
              {rawAnswer}
            </p>
          ) : (
            <div className="rounded-xl border border-dashed border-border bg-card/60 p-3.5 text-xs italic text-text-tertiary">
              {isVi ? 'Chưa trả lời' : 'No response'}
            </div>
          )}
        </div>
      )
    }

    return (
      <AnswerComparisonStrip
        status={status}
        selectedLabel={answer.selected_option ?? (isVi ? 'Chưa chọn' : 'Not answered')}
        correctLabel={correctKey || (isVi ? 'Đang cập nhật' : 'Updating')}
        isVi={isVi}
      />
    )
  }

  const aiFeedback = answer.ai_feedback
  const strengths = Array.isArray(aiFeedback?.strengths)
    ? aiFeedback.strengths.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : []
  const weaknesses = Array.isArray(aiFeedback?.weaknesses)
    ? aiFeedback.weaknesses.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : []
  const grammarErrors = Array.isArray(aiFeedback?.grammar_errors) ? aiFeedback.grammar_errors : []
  const vocabularyErrors = Array.isArray(aiFeedback?.vocabulary_errors) ? aiFeedback.vocabulary_errors : []
  const mispronouncedWords = Array.isArray(aiFeedback?.mispronounced_words) ? aiFeedback.mispronounced_words : []
  const improvedVersion =
    typeof aiFeedback?.improved_version === 'string' && aiFeedback.improved_version.trim().length > 0
      ? aiFeedback.improved_version.trim()
      : ''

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
            {isVi ? `Câu ${answer.question_number}` : `Q${answer.question_number}`}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${styles.statusPill}`}
          >
            {status === 'CORRECT' ? (
              <>
                <CheckCircle2 size={12} />
                <span>
                  {isConstructedResponse
                    ? (isVi ? 'Đạt chuẩn' : 'Passed')
                    : (isVi ? 'Làm đúng' : 'Correct')}
                </span>
              </>
            ) : status === 'SKIPPED' ? (
              <>
                <AlertCircle size={12} />
                <span>{isVi ? 'Chưa làm' : 'Skipped'}</span>
              </>
            ) : (
              <>
                <XCircle size={12} />
                <span>
                  {isConstructedResponse
                    ? (isVi ? 'Cần cải thiện' : 'Needs Improvement')
                    : (isVi ? 'Chưa chính xác' : 'Incorrect')}
                </span>
              </>
            )}
          </span>
        </div>

        {isSpeaking ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
            <Mic size={12} />
            <span>Speaking</span>
          </span>
        ) : isWriting ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-purple-200/80 bg-purple-50 px-2.5 py-0.5 text-[11px] font-extrabold text-purple-700 dark:border-purple-800/60 dark:bg-purple-950/60 dark:text-purple-300">
            <PenTool size={12} />
            <span>Writing</span>
          </span>
        ) : (
          hasCorrectKey && (
            <div className="flex items-center gap-2 text-[11.5px] font-bold">
              <span className="text-text-tertiary">
                {isVi ? 'Đáp án đúng:' : 'Correct answer:'}
              </span>
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-emerald-600 px-1.5 text-xs font-black text-white">
                {correctKey}
              </span>
            </div>
          )
        )}
      </div>

      <div className="space-y-4 p-5 pl-6">
        {hasImage ? (
          <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-12">
            <div className="overflow-hidden rounded-2xl border border-border/85 bg-surface-subtle shadow-2xs md:col-span-5">
              <Image
                src={resolveMediaUrl(q?.image_url)}
                alt={
                  isVi
                    ? `Hình minh họa câu ${answer.question_number}`
                    : `Illustration for question ${answer.question_number}`
                }
                width={640}
                height={420}
                unoptimized
                className="h-auto w-full object-cover"
              />
            </div>

            <div className="space-y-3.5 md:col-span-7">
              {q?.question_text_en && (
                <RichTextContent
                  html={q.question_text_en}
                  className="text-sm font-semibold leading-relaxed text-text-primary"
                />
              )}

              {audioSrc && (
                <CustomAudioPlayer
                  src={resolveMediaUrl(audioSrc)}
                  title={
                    isVi
                      ? `Audio câu ${answer.question_number}`
                      : `Question ${answer.question_number} Audio`
                  }
                />
              )}

              {renderUserResponseBlock(false)}
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {q?.question_text_en && (
              <RichTextContent
                html={q.question_text_en}
                className="text-sm font-semibold leading-relaxed text-text-primary"
              />
            )}

            {audioSrc && (
              <div className="max-w-2xl">
                <CustomAudioPlayer
                  src={resolveMediaUrl(audioSrc)}
                  title={
                    isVi
                      ? `Audio câu ${answer.question_number}`
                      : `Question ${answer.question_number} Audio`
                  }
                />
              </div>
            )}

            {renderUserResponseBlock(true)}
          </div>
        )}

        {!isConstructedResponse && q?.options && q.options.length > 0 && (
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
                  isVi={isVi}
                />
              )
            })}
          </div>
        )}

        {(answer.whisper_transcript ||
          answer.ai_score !== undefined ||
          aiFeedback) && (
          <div className="space-y-3 rounded-2xl border border-violet-200/80 bg-gradient-to-br from-violet-50/80 via-indigo-50/40 to-card p-4 dark:border-violet-800/50 dark:from-violet-950/35 dark:via-indigo-950/20 dark:to-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-violet-700 dark:text-violet-300">
                <Bot size={15} />
                <span>
                  {isVi ? 'Đánh Giá & Chấm Điểm Từ AI' : 'AI Evaluation & Scoring'}
                </span>
              </div>
              {answer.ai_score !== undefined && (
                <span className="rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-3 py-0.5 text-xs font-black text-white shadow-xs tabular-nums">
                  {isVi ? 'Điểm AI:' : 'AI Score:'} {answer.ai_score}/100
                </span>
              )}
            </div>

            {answer.whisper_transcript && (
              <div className="space-y-1 rounded-xl border border-violet-200/60 bg-card p-3 dark:border-violet-900/50">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-violet-600 dark:text-violet-400">
                  <Volume2 size={13} />
                  <span>
                    {isVi
                      ? 'Nội dung bài nói đã nhận diện'
                      : 'Recognized Speech Transcript'}
                  </span>
                </div>
                <p className="pl-1 text-xs font-medium italic text-text-primary">
                  &ldquo;{answer.whisper_transcript}&rdquo;
                </p>
              </div>
            )}

            {aiFeedback && (
              <div className="space-y-2.5">
                {aiFeedback.evaluation_failed ? (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs font-semibold text-amber-800 dark:text-amber-300">
                    {aiFeedback.detailed_comment ||
                      (isVi
                        ? 'Chưa thể hoàn tất chấm điểm AI cho câu này.'
                        : 'Could not complete AI grading for this question.')}
                  </div>
                ) : (
                  <>
                    <ExamTaskGateBanner feedback={aiFeedback} isVi={isVi} />
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {isSpeaking && aiFeedback.pronunciation_score !== undefined && (
                      <div className="rounded-xl border border-violet-200/60 bg-card p-2.5 text-center dark:border-violet-900/50">
                        <span className="block text-[10px] font-bold uppercase text-text-tertiary">
                          {isVi ? 'Phát âm' : 'Pronunciation'}
                        </span>
                        <span className="text-sm font-black text-violet-600 tabular-nums dark:text-violet-400">
                          {aiFeedback.pronunciation_score}/100
                        </span>
                      </div>
                    )}
                    {isSpeaking && aiFeedback.fluency_score !== undefined && (
                      <div className="rounded-xl border border-indigo-200/60 bg-card p-2.5 text-center dark:border-indigo-900/50">
                        <span className="block text-[10px] font-bold uppercase text-text-tertiary">
                          {isVi ? 'Trôi chảy' : 'Fluency'}
                        </span>
                        <span className="text-sm font-black text-indigo-600 tabular-nums dark:text-indigo-400">
                          {aiFeedback.fluency_score}/100
                        </span>
                      </div>
                    )}
                    {aiFeedback.task_achievement_score !== undefined && (
                      <div className="rounded-xl border border-violet-200/60 bg-card p-2.5 text-center dark:border-violet-900/50">
                        <span className="block text-[10px] font-bold uppercase text-text-tertiary">
                          {isVi ? 'Hoàn thành yêu cầu' : 'Task Achievement'}
                        </span>
                        <span className="text-sm font-black text-violet-600 tabular-nums dark:text-violet-400">
                          {aiFeedback.task_achievement_score}/100
                        </span>
                      </div>
                    )}
                    {aiFeedback.coherence_score !== undefined && (
                      <div className="rounded-xl border border-indigo-200/60 bg-card p-2.5 text-center dark:border-indigo-900/50">
                        <span className="block text-[10px] font-bold uppercase text-text-tertiary">
                          {isVi ? 'Mạch lạc' : 'Coherence'}
                        </span>
                        <span className="text-sm font-black text-indigo-600 tabular-nums dark:text-indigo-400">
                          {aiFeedback.coherence_score}/100
                        </span>
                      </div>
                    )}
                    {aiFeedback.grammar_score !== undefined && (
                      <div className="rounded-xl border border-sky-200/60 bg-card p-2.5 text-center dark:border-sky-900/50">
                        <span className="block text-[10px] font-bold uppercase text-text-tertiary">
                          {isVi ? 'Ngữ pháp' : 'Grammar'}
                        </span>
                        <span className="text-sm font-black text-sky-600 tabular-nums dark:text-sky-400">
                          {aiFeedback.grammar_score}/100
                        </span>
                      </div>
                    )}
                    {aiFeedback.vocabulary_score !== undefined && (
                      <div className="rounded-xl border border-emerald-200/60 bg-card p-2.5 text-center dark:border-emerald-900/50">
                        <span className="block text-[10px] font-bold uppercase text-text-tertiary">
                          {isVi ? 'Từ vựng' : 'Vocabulary'}
                        </span>
                        <span className="text-sm font-black text-emerald-600 tabular-nums dark:text-emerald-400">
                          {aiFeedback.vocabulary_score}/100
                        </span>
                      </div>
                    )}
                    </div>
                  </>
                )}

                {aiFeedback.detailed_comment && (
                  <div className="space-y-1 rounded-xl border border-violet-200/60 bg-card p-3 text-xs text-text-primary dark:border-violet-900/50">
                    <span className="block font-extrabold text-violet-700 dark:text-violet-300">
                      {isVi ? 'Nhận xét chi tiết từ AI' : 'Detailed AI Feedback'}
                    </span>
                    <p className="whitespace-pre-wrap leading-relaxed text-text-secondary">
                      {aiFeedback.detailed_comment}
                    </p>
                  </div>
                )}

                {(strengths.length > 0 || weaknesses.length > 0) && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {strengths.length > 0 && (
                      <div className="space-y-1.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3 text-xs text-emerald-950 dark:border-emerald-800/50 dark:bg-emerald-950/30 dark:text-emerald-100">
                        <span className="flex items-center gap-1.5 font-extrabold text-emerald-700 dark:text-emerald-300">
                          <ThumbsUp size={13} />
                          <span>{isVi ? 'Điểm mạnh' : 'Strengths'}</span>
                        </span>
                        <ul className="list-disc space-y-0.5 pl-4 text-[11.5px]">
                          {strengths.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {weaknesses.length > 0 && (
                      <div className="space-y-1.5 rounded-xl border border-rose-200/80 bg-rose-50/70 p-3 text-xs text-rose-950 dark:border-rose-800/50 dark:bg-rose-950/30 dark:text-rose-100">
                        <span className="flex items-center gap-1.5 font-extrabold text-rose-700 dark:text-rose-300">
                          <AlertTriangle size={13} />
                          <span>{isVi ? 'Điểm cần khắc phục' : 'Areas to Improve'}</span>
                        </span>
                        <ul className="list-disc space-y-0.5 pl-4 text-[11.5px]">
                          {weaknesses.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {mispronouncedWords.length > 0 && (
                  <div className="space-y-1.5 rounded-xl border border-amber-200/80 bg-amber-50/60 p-3 text-xs dark:border-amber-800/50 dark:bg-amber-950/30">
                    <span className="flex items-center gap-1.5 font-extrabold text-amber-700 dark:text-amber-300">
                      <Mic size={13} />
                      <span>{isVi ? 'Từ phát âm cần lưu ý' : 'Words to Watch'}</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {mispronouncedWords.map((item, idx) => {
                        if (typeof item === 'string') {
                          return (
                            <span
                              key={idx}
                              className="rounded-lg border border-amber-300/80 bg-card px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-700/60 dark:text-amber-200"
                            >
                              {item}
                            </span>
                          )
                        }
                        const word = item.word || item.actual || ''
                        const hint = item.expected || item.tip || item.suggestion || ''
                        return (
                          <span
                            key={idx}
                            className="rounded-lg border border-amber-300/80 bg-card px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-700/60 dark:text-amber-200"
                          >
                            {word}
                            {hint ? ` (${hint})` : ''}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                )}

                {grammarErrors.length > 0 && (
                  <div className="space-y-2 rounded-xl border border-rose-200/70 bg-card p-3 text-xs dark:border-rose-900/50">
                    <span className="flex items-center gap-1.5 font-extrabold text-rose-700 dark:text-rose-300">
                      <AlertCircle size={13} />
                      <span>{isVi ? 'Lỗi ngữ pháp & Cách sửa' : 'Grammar Errors & Corrections'}</span>
                    </span>
                    <div className="space-y-1.5">
                      {grammarErrors.map((err, idx) => {
                        if (typeof err === 'string') {
                          return (
                            <p key={idx} className="text-[11.5px] text-text-secondary">
                              • {err}
                            </p>
                          )
                        }
                        const orig = err.original || err.error || ''
                        const corr = err.corrected || err.correction || ''
                        const exp = err.explanation || err.reason || ''
                        return (
                          <div
                            key={idx}
                            className="rounded-lg border border-border/70 bg-surface-subtle/50 p-2.5 text-[11.5px] space-y-0.5"
                          >
                            {(orig || corr) && (
                              <p className="font-medium text-text-primary">
                                {orig && (
                                  <span className="text-rose-600 line-through dark:text-rose-400">
                                    {orig}
                                  </span>
                                )}
                                {orig && corr && <span className="mx-1.5 text-text-tertiary">→</span>}
                                {corr && (
                                  <span className="font-bold text-emerald-700 dark:text-emerald-300">
                                    {corr}
                                  </span>
                                )}
                              </p>
                            )}
                            {exp && (
                              <p className="text-text-secondary leading-relaxed">{exp}</p>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {vocabularyErrors.length > 0 && (
                  <div className="space-y-2 rounded-xl border border-sky-200/70 bg-card p-3 text-xs dark:border-sky-900/50">
                    <span className="flex items-center gap-1.5 font-extrabold text-sky-700 dark:text-sky-300">
                      <BookOpenCheck size={13} />
                      <span>{isVi ? 'Lỗi & Gợi ý từ vựng' : 'Vocabulary Notes & Suggestions'}</span>
                    </span>
                    <div className="space-y-1.5">
                      {vocabularyErrors.map((err, idx) => {
                        if (typeof err === 'string') {
                          return (
                            <p key={idx} className="text-[11.5px] text-text-secondary">
                              • {err}
                            </p>
                          )
                        }
                        const orig = err.original || err.word || ''
                        const corr = err.suggestion || err.corrected || ''
                        const exp = err.explanation || err.reason || ''
                        return (
                          <div
                            key={idx}
                            className="rounded-lg border border-border/70 bg-surface-subtle/50 p-2.5 text-[11.5px] space-y-0.5"
                          >
                            {(orig || corr) && (
                              <p className="font-medium text-text-primary">
                                {orig && (
                                  <span className="text-rose-600 line-through dark:text-rose-400">
                                    {orig}
                                  </span>
                                )}
                                {orig && corr && <span className="mx-1.5 text-text-tertiary">→</span>}
                                {corr && (
                                  <span className="font-bold text-sky-700 dark:text-sky-300">
                                    {corr}
                                  </span>
                                )}
                              </p>
                            )}
                            {exp && (
                              <p className="text-text-secondary leading-relaxed">{exp}</p>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {improvedVersion && (
                  <div className="space-y-1.5 rounded-xl border border-indigo-200/80 bg-indigo-50/55 p-3 text-xs dark:border-indigo-800/50 dark:bg-indigo-950/30">
                    <span className="flex items-center gap-1.5 font-extrabold text-indigo-700 dark:text-indigo-300">
                      <Sparkles size={13} />
                      <span>{isVi ? 'Phiên bản cải thiện gợi ý' : 'Suggested Improved Version'}</span>
                    </span>
                    <p className="whitespace-pre-wrap leading-relaxed text-text-primary">
                      {improvedVersion}
                    </p>
                  </div>
                )}

                {aiFeedback.improvement_tips &&
                  aiFeedback.improvement_tips.length > 0 && (
                    <div className="space-y-1.5 rounded-xl border border-amber-200/80 bg-amber-50/75 p-3 text-xs text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/35 dark:text-amber-200">
                      <span className="flex items-center gap-1.5 font-extrabold text-amber-700 dark:text-amber-300">
                        <Lightbulb size={14} />
                        <span>{isVi ? 'Gợi ý cải thiện' : 'Improvement Tips'}</span>
                      </span>
                      <ul className="list-disc space-y-0.5 pl-5 text-[11.5px]">
                        {aiFeedback.improvement_tips.map((tip, tIdx) => (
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
              <span>{isVi ? 'Giải thích chi tiết' : 'Detailed Explanation'}</span>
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
  testType?: string
}

export function CourseQuestionCard({
  question,
  courseTitle,
  courseId,
  testType,
}: CourseQuestionCardProps) {
  const { isVietnamese: isVi } = useLanguage()
  const audioSrc = question.audio_url || (isAudioString(question.media_url) ? question.media_url : undefined)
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
    return isVi ? 'Chưa chọn' : 'Not answered'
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
    return isVi ? 'Đang cập nhật' : 'Updating'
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
            {isVi ? `Câu ${question.question_number}` : `Q${question.question_number}`}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${styles.statusPill}`}
          >
            {status === 'CORRECT' ? (
              <>
                <CheckCircle2 size={12} />
                <span>{isVi ? 'Làm đúng (+1 điểm)' : 'Correct (+1 pt)'}</span>
              </>
            ) : status === 'SKIPPED' ? (
              <>
                <AlertCircle size={12} />
                <span>{isVi ? 'Chưa làm' : 'Skipped'}</span>
              </>
            ) : (
              <>
                <XCircle size={12} />
                <span>{isVi ? 'Chưa chính xác (0 điểm)' : 'Incorrect (0 pts)'}</span>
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
                alt={
                  isVi
                    ? `Hình minh họa câu ${question.question_number}`
                    : `Illustration for question ${question.question_number}`
                }
                width={640}
                height={420}
                unoptimized
                className="h-auto w-full object-cover"
              />
            </div>

            <div className="space-y-3.5 md:col-span-7">
              {question.question_text && (
                <RichTextContent
                  html={question.question_text}
                  className="text-sm font-semibold leading-relaxed text-text-primary"
                />
              )}

              {audioSrc && (
                <CustomAudioPlayer
                  src={resolveMediaUrl(audioSrc)}
                  title={
                    isVi
                      ? `Audio câu ${question.question_number}`
                      : `Question ${question.question_number} Audio`
                  }
                />
              )}

              {isAudioAns ? (
                <CustomAudioPlayer
                  src={question.selected_option}
                  title={isVi ? 'Bản ghi âm bài nói của bạn' : 'Your Speaking Recording'}
                />
              ) : (
                <AnswerComparisonStrip
                  status={status}
                  selectedLabel={selectedLabel}
                  correctLabel={correctLabel}
                  isVi={isVi}
                />
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {question.question_text && (
              <RichTextContent
                html={question.question_text}
                className="text-sm font-semibold leading-relaxed text-text-primary"
              />
            )}

            {audioSrc && (
              <div className="max-w-2xl">
                <CustomAudioPlayer
                  src={resolveMediaUrl(audioSrc)}
                  title={
                    isVi
                      ? `Audio câu ${question.question_number}`
                      : `Question ${question.question_number} Audio`
                  }
                />
              </div>
            )}

            {isAudioAns ? (
              <div className="max-w-2xl">
                <CustomAudioPlayer
                  src={question.selected_option}
                  title={isVi ? 'Bản ghi âm bài nói của bạn' : 'Your Speaking Recording'}
                />
              </div>
            ) : (
              <AnswerComparisonStrip
                status={status}
                selectedLabel={selectedLabel}
                correctLabel={correctLabel}
                isVi={isVi}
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
                  isVi={isVi}
                />
              )
            })}
          </div>
        )}

        {question.explanation && (
          <div className="space-y-1.5 rounded-2xl border border-sky-200/80 bg-sky-50/55 p-4 text-xs dark:border-sky-800/50 dark:bg-sky-950/30">
            <div className="flex items-center gap-1.5 font-extrabold text-sky-700 dark:text-sky-300">
              <BookOpenCheck size={15} />
              <span>{isVi ? 'Giải thích chi tiết' : 'Detailed Explanation'}</span>
            </div>
            <p className="leading-relaxed text-text-primary">
              {question.explanation}
            </p>
          </div>
        )}

        {courseId && !isAudioAns && (
          <CourseQuestionAiExplain
            courseId={courseId}
            testTitle={courseTitle}
            testType={testType}
            questionNumber={question.question_number}
            questionText={question.question_text}
            selectedAnswer={
              question.selected_index !== undefined && question.selected_index >= 0
                ? question.options?.[question.selected_index] ?? question.selected_option ?? ''
                : question.selected_option ?? ''
            }
            correctAnswer={
              question.correct_index !== undefined && question.correct_index >= 0
                ? question.options?.[question.correct_index] ?? question.correct_answer
                : question.correct_answer
            }
            isCorrect={isCorrect}
          />
        )}
      </div>
    </article>
  )
}
