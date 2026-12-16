// Khối tổng hợp nhận xét chi tiết từ AI cho các câu Speaking & Writing trong đề thi Đầu vào / TOEIC 4 kỹ năng (đồng bộ giao diện accordion với bài kiểm tra khóa học).
'use client'

import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  BarChart3,
  ChevronDown,
  ExternalLink,
  Mic,
  PenTool,
  Volume2,
} from 'lucide-react'
import { CustomAudioPlayer } from '@/components/custom.audio.player'
import { RichTextContent } from '@/components/rich.text.content'
import { SkillEvaluationFeedback } from '@/features/practice/components/skill.evaluation.feedback'
import type { SkillEvaluation } from '@/features/courses/services/course.service'
import type { AttemptAiFeedback, AttemptAnswerDetail } from '@/features/toeic/components/attempt.question.item'
import { resolveMediaUrl } from '@/utils/media.utils'
import { useLanguage } from '@/hooks/use.language'

type SkillFilter = 'ALL' | 'SPEAKING' | 'WRITING'

interface ResolvedSkillAnswer {
  skill: 'SPEAKING' | 'WRITING'
  skillTaskNumber: number
  answer: AttemptAnswerDetail
}

function resolveConstructedSkill(answer: AttemptAnswerDetail): 'SPEAKING' | 'WRITING' | null {
  const q = answer.question_id
  const partNum = Number(answer.part_number ?? q?.part_number)
  const rawPart = String(answer.part_number ?? q?.part_number ?? '').toLowerCase()
  const skillType = String(answer.skill_type ?? q?.skill_type ?? '').toUpperCase()
  const questionType = String(answer.question_type ?? q?.question_type ?? '').toUpperCase()
  const trimmedAnswer = (answer.selected_option || '').trim()
  const isAudioAns = Boolean(
    trimmedAnswer &&
      (trimmedAnswer.startsWith('data:audio') ||
        trimmedAnswer.startsWith('http') ||
        trimmedAnswer.startsWith('/uploads/') ||
        trimmedAnswer.startsWith('uploads/') ||
        trimmedAnswer.startsWith('/media/') ||
        /\.(webm|mp3|wav|m4a|ogg)(\?|$)/i.test(trimmedAnswer)),
  )

  if (
    partNum === 8 ||
    rawPart.includes('speak') ||
    skillType === 'SPEAKING' ||
    questionType === 'SPEAKING' ||
    isAudioAns ||
    Boolean(answer.whisper_transcript) ||
    answer.ai_feedback?.pronunciation_score !== undefined ||
    answer.ai_feedback?.fluency_score !== undefined
  ) {
    return 'SPEAKING'
  }

  if (
    partNum === 9 ||
    rawPart.includes('writ') ||
    skillType === 'WRITING' ||
    questionType === 'WRITING' ||
    questionType === 'ESSAY' ||
    answer.ai_feedback?.task_achievement_score !== undefined ||
    answer.ai_feedback?.coherence_score !== undefined
  ) {
    return 'WRITING'
  }

  return null
}

function isAudioAnswerUrl(value?: string | null): boolean {
  const trimmed = (value || '').trim()
  if (!trimmed) return false
  return (
    trimmed.startsWith('data:audio') ||
    trimmed.startsWith('http') ||
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('uploads/') ||
    trimmed.startsWith('/media/') ||
    /\.(webm|mp3|wav|m4a|ogg)(\?|$)/i.test(trimmed)
  )
}

function mapAttemptFeedbackToSkillEvaluation(
  skill: 'SPEAKING' | 'WRITING',
  aiScore?: number,
  fb?: AttemptAiFeedback,
): SkillEvaluation | null {
  if (!fb && aiScore === undefined) return null

  const criteriaScores: Record<string, number | null> = {}
  if (skill === 'SPEAKING') {
    if (typeof fb?.pronunciation_score === 'number') criteriaScores.pronunciation = fb.pronunciation_score
    if (typeof fb?.fluency_score === 'number') criteriaScores.fluency = fb.fluency_score
  }
  if (typeof fb?.task_achievement_score === 'number') {
    criteriaScores.task_achievement = fb.task_achievement_score
  }
  if (typeof fb?.coherence_score === 'number') {
    criteriaScores.coherence = fb.coherence_score
  }
  if (typeof fb?.grammar_score === 'number') {
    criteriaScores.grammatical_accuracy = fb.grammar_score
  }
  if (typeof fb?.vocabulary_score === 'number') {
    criteriaScores.lexical_resource = fb.vocabulary_score
  }

  const rawFb = fb as (AttemptAiFeedback & {
    suggested_version?: string
    sample_essay?: string
    revised_essay?: string
    better_alternative?: string
    azure_assessments?: SkillEvaluation['azure_assessments']
  }) | undefined

  const grammarErrors = Array.isArray(fb?.grammar_errors)
    ? fb.grammar_errors
        .map((err) => {
          if (typeof err === 'string') {
            return { original: err, corrected: '', explanation: undefined }
          }
          const rec = err as {
            original?: string
            corrected?: string
            correction?: string
            suggestion?: string
            explanation?: string
          }
          return {
            original: rec.original || '',
            corrected: rec.corrected || rec.correction || rec.suggestion || '',
            explanation: rec.explanation,
          }
        })
        .filter((err) => Boolean(err.original || err.corrected || err.explanation))
    : undefined

  const improvedVersion =
    rawFb?.improved_version ||
    rawFb?.suggested_version ||
    rawFb?.sample_essay ||
    rawFb?.revised_essay ||
    rawFb?.better_alternative

  const strengths = Array.isArray(fb?.strengths)
    ? fb.strengths.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    : undefined
  const weaknesses = Array.isArray(fb?.weaknesses)
    ? fb.weaknesses.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    : undefined
  const actionableTips = Array.isArray(fb?.improvement_tips)
    ? fb.improvement_tips.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    : undefined

  return {
    overall_score: typeof aiScore === 'number' ? aiScore : undefined,
    criteria_scores: Object.keys(criteriaScores).length > 0 ? criteriaScores : undefined,
    strengths: strengths?.length ? strengths : undefined,
    weaknesses: weaknesses?.length ? weaknesses : undefined,
    actionable_tips: actionableTips?.length ? actionableTips : undefined,
    detailed_feedback: fb?.detailed_comment,
    improved_version: improvedVersion,
    grammar_errors: grammarErrors?.length ? grammarErrors : undefined,
    task_assessment: fb?.task_assessment as SkillEvaluation['task_assessment'],
    score_policy: fb?.score_policy as SkillEvaluation['score_policy'],
    azure_assessments: rawFb?.azure_assessments,
  }
}

interface AttemptSkillFeedbackSectionProps {
  answers: AttemptAnswerDetail[]
  onJumpToQuestion?: (questionNumber: number) => void
}

export function AttemptSkillFeedbackSection({
  answers,
  onJumpToQuestion,
}: AttemptSkillFeedbackSectionProps) {
  const { isVietnamese: isVi } = useLanguage()
  const [skillFilter, setSkillFilter] = useState<SkillFilter>('ALL')

  const { items, speakingCount, writingCount, gradedCount } = useMemo(() => {
    const runningIdx: Record<'SPEAKING' | 'WRITING', number> = { SPEAKING: 0, WRITING: 0 }
    const resolved: ResolvedSkillAnswer[] = []
    let graded = 0

    for (const answer of answers) {
      const skill = resolveConstructedSkill(answer)
      if (!skill) continue
      runningIdx[skill] += 1
      if (
        !answer.ai_feedback?.evaluation_failed &&
        (typeof answer.ai_score === 'number' || Boolean(answer.ai_feedback?.detailed_comment))
      ) {
        graded += 1
      }
      resolved.push({
        skill,
        skillTaskNumber: runningIdx[skill],
        answer,
      })
    }

    return {
      items: resolved,
      speakingCount: runningIdx.SPEAKING,
      writingCount: runningIdx.WRITING,
      gradedCount: graded,
    }
  }, [answers])

  if (items.length === 0) return null

  const filteredItems =
    skillFilter === 'ALL' ? items : items.filter((item) => item.skill === skillFilter)
  const hasBothSkills = speakingCount > 0 && writingCount > 0

  return (
    <section className="space-y-4 rounded-[24px] border border-border/85 bg-card p-5 shadow-2xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-200/70 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400">
            <BarChart3 size={18} />
          </div>
          <div>
            <h2 className="text-sm font-black tracking-tight text-text-primary sm:text-base">
              {isVi
                ? 'Nhận xét chi tiết từ AI — Kỹ năng Nói & Viết'
                : 'Detailed AI Feedback — Speaking & Writing'}
            </h2>
            <p className="text-[11.5px] font-medium text-text-tertiary">
              {isVi
                ? `Bấm vào từng câu để xem điểm thành phần, nhận xét chi tiết và gợi ý cải thiện (${gradedCount}/${items.length} câu đã chấm)`
                : `Expand each task to view rubric scores, detailed feedback, and tips (${gradedCount}/${items.length} graded)`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasBothSkills && (
            <div className="inline-flex items-center gap-1 rounded-xl border border-border/80 bg-surface-subtle/60 p-1">
              {(
                [
                  { key: 'ALL', label: isVi ? `Tất cả (${items.length})` : `All (${items.length})` },
                  { key: 'SPEAKING', label: isVi ? `Nói (${speakingCount})` : `Speaking (${speakingCount})` },
                  { key: 'WRITING', label: isVi ? `Viết (${writingCount})` : `Writing (${writingCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setSkillFilter(tab.key)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-colors cursor-pointer ${
                    skillFilter === tab.key
                      ? 'bg-primary text-white shadow-2xs'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-2.5">
        {filteredItems.map(({ skill, skillTaskNumber, answer }) => {
          const isSpeaking = skill === 'SPEAKING'
          const SkillIcon = isSpeaking ? Mic : PenTool
          const iconBoxClass = isSpeaking
            ? 'border-amber-200/70 bg-amber-50 text-amber-600 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-400'
            : 'border-purple-200/70 bg-purple-50 text-purple-600 dark:border-purple-800/60 dark:bg-purple-950/60 dark:text-purple-400'
          const scoreBadgeClass = isSpeaking
            ? 'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/70 dark:text-amber-300'
            : 'border-purple-200/80 bg-purple-50 text-purple-700 dark:border-purple-800/60 dark:bg-purple-950/70 dark:text-purple-300'

          const trimmedAnswer = (answer.selected_option || '').trim()
          const hasSubmission = Boolean(trimmedAnswer) && !answer.is_skipped
          const evalFailed = Boolean(answer.ai_feedback?.evaluation_failed)
          const hasScore = typeof answer.ai_score === 'number' && Number.isFinite(answer.ai_score)
          const displayScore = hasScore ? Math.round(answer.ai_score!) : 0
          const evaluation = evalFailed
            ? null
            : mapAttemptFeedbackToSkillEvaluation(skill, answer.ai_score, answer.ai_feedback)
          const hasDetailedEvaluation = Boolean(
            evaluation &&
              (evaluation.detailed_feedback ||
                evaluation.criteria_scores ||
                evaluation.strengths?.length ||
                evaluation.weaknesses?.length ||
                evaluation.actionable_tips?.length ||
                evaluation.grammar_errors?.length ||
                evaluation.improved_version ||
                evaluation.azure_assessments?.length),
          )
          const promptText = answer.question_id?.question_text_en

          return (
            <details
              key={`${skill}-${answer.question_number}`}
              className="group overflow-hidden rounded-2xl border border-border/80 bg-surface-subtle/40 transition-colors hover:border-indigo-200/80 dark:hover:border-indigo-800/60"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-xs font-extrabold text-text-primary sm:text-sm [&::-webkit-details-marker]:hidden">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${iconBoxClass}`}>
                    <SkillIcon size={15} />
                  </span>
                  <span className="truncate">
                    {isVi ? 'Nhận xét chi tiết' : 'Detailed Feedback'} —{' '}
                    {isSpeaking
                      ? (isVi ? 'Kỹ năng Nói (Speaking)' : 'Speaking')
                      : (isVi ? 'Kỹ năng Viết (Writing)' : 'Writing')}{' '}
                    · {isVi ? `Câu ${skillTaskNumber}` : `Task ${skillTaskNumber}`}
                    <span className="ml-1.5 text-[11px] font-semibold text-text-tertiary">
                      ({isVi ? `Câu ${answer.question_number}` : `Q${answer.question_number}`})
                    </span>
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {evalFailed ? (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-amber-200/90 bg-amber-50 px-2.5 py-0.5 text-xs font-extrabold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
                      <AlertTriangle size={12} />
                      {isVi ? 'AI chưa chấm được' : 'Grading failed'}
                    </span>
                  ) : hasScore || hasSubmission ? (
                    <span className={`rounded-lg border px-2.5 py-0.5 text-xs font-black tabular-nums ${scoreBadgeClass}`}>
                      {displayScore} / 100
                    </span>
                  ) : (
                    <span className="rounded-lg border border-border/80 bg-surface px-2.5 py-0.5 text-xs font-bold text-text-tertiary tabular-nums">
                      0 / 100 · {isVi ? 'Chưa làm' : 'Skipped'}
                    </span>
                  )}
                  <ChevronDown
                    size={16}
                    className="text-text-tertiary transition-transform duration-200 group-open:rotate-180"
                  />
                </div>
              </summary>

              <div className="space-y-4 border-t border-border/60 bg-card/70 px-4 py-4">
                {promptText && (
                  <div className="rounded-xl border border-border/70 bg-surface-subtle/50 p-3">
                    <span className="mb-1 block text-[10.5px] font-extrabold uppercase tracking-wider text-text-tertiary">
                      {isVi ? 'Đề bài' : 'Prompt'}
                    </span>
                    <RichTextContent html={promptText} className="text-xs font-medium text-text-primary" />
                  </div>
                )}

                {isSpeaking && hasSubmission && isAudioAnswerUrl(trimmedAnswer) && (
                  <CustomAudioPlayer
                    src={resolveMediaUrl(trimmedAnswer)}
                    title={isVi ? 'Bản ghi âm của bạn' : 'Your recording'}
                    preload="none"
                  />
                )}

                {isSpeaking && answer.whisper_transcript && (
                  <div className="space-y-1 rounded-xl border border-violet-200/60 bg-violet-50/40 p-3 dark:border-violet-900/50 dark:bg-violet-950/20">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-violet-700 dark:text-violet-300">
                      <Volume2 size={13} />
                      <span>{isVi ? 'Nội dung bài nói đã nhận diện' : 'Recognized Speech Transcript'}</span>
                    </div>
                    <p className="text-xs font-medium italic leading-relaxed text-text-primary">
                      &ldquo;{answer.whisper_transcript}&rdquo;
                    </p>
                  </div>
                )}

                {!isSpeaking && hasSubmission && (
                  <div className="space-y-1 rounded-xl border border-purple-200/70 bg-purple-50/40 p-3 dark:border-purple-900/50 dark:bg-purple-950/20">
                    <span className="block text-[10.5px] font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                      {isVi ? 'Bài viết của bạn' : 'Your Writing Response'}
                    </span>
                    <p className="whitespace-pre-wrap text-xs font-medium leading-relaxed text-text-primary">
                      {trimmedAnswer}
                    </p>
                  </div>
                )}

                {evalFailed ? (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/90 bg-amber-50/75 p-3.5 text-xs font-semibold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
                    <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                    <span>
                      {answer.ai_feedback?.detailed_comment ||
                        (isVi
                          ? 'Không thể hoàn tất chấm điểm AI cho câu này do gián đoạn dịch vụ.'
                          : 'Could not complete AI grading for this question due to a service interruption.')}
                    </span>
                  </div>
                ) : hasDetailedEvaluation && evaluation ? (
                  <SkillEvaluationFeedback skill={skill} evaluation={evaluation} />
                ) : hasSubmission ? (
                  <p className="rounded-xl border border-border/70 bg-surface-subtle/50 px-3.5 py-3 text-xs font-medium text-text-secondary">
                    {isVi
                      ? `Bài làm đã được chấm (${displayScore}/100) nhưng chưa có nhận xét chi tiết bổ sung từ AI.`
                      : `This response was scored (${displayScore}/100) with no additional AI breakdown.`}
                  </p>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-surface-subtle/40 px-3.5 py-3 text-xs text-text-secondary">
                    <span>
                      {isVi
                        ? 'Bạn chưa trả lời câu này nên chưa có bài nộp để AI đánh giá.'
                        : 'You did not submit an answer for this task, so no AI evaluation is available.'}
                    </span>
                    {onJumpToQuestion && (
                      <button
                        type="button"
                        onClick={() => onJumpToQuestion(answer.question_number)}
                        className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-bold text-primary hover:bg-primary/5 cursor-pointer"
                      >
                        <span>{isVi ? `Xem câu ${answer.question_number}` : `Go to Q${answer.question_number}`}</span>
                        <ExternalLink size={11} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </details>
          )
        })}
      </div>
    </section>
  )
}
