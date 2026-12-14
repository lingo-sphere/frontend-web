// Khối hiển thị chi tiết nhận xét đánh giá kỹ năng Viết và Nói theo tiêu chí rubric hiện đại.
'use client'

import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookMarked,
  CheckCircle2,
  Info,
  Layers,
  Lightbulb,
  MessageSquareQuote,
  PenTool,
  Quote,
  ShieldCheck,
  Sparkles,
  Target,
  Volume2,
  Wand2,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import type { SkillEvaluation } from '@/features/courses/services/course.service'
import { WritingTaskAssessmentView } from '@/features/practice/components/writing.task.assessment'
import { SpeakingLearningFeedback } from '@/features/practice/components/speaking.learning.feedback'
import type { SpeakingLearningIssue } from '@/features/practice/types/speaking'
import { useLanguage } from '@/hooks/use.language'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

const labels: Record<string, string> = {
  get pronunciation() {
    return tUi('Phát âm')
  },
  get fluency() {
    return tUi('Lưu loát')
  },
  get grammatical_accuracy() {
    return tUi('Ngữ pháp')
  },
  get lexical_resource() {
    return tUi('Từ vựng')
  },
  get task_achievement() {
    return tUi('Đáp ứng yêu cầu')
  },
  get coherence() {
    return tUi('Mạch lạc và liên kết')
  },
  get naturalness() {
    return tUi('Diễn đạt tự nhiên')
  },
  get register() {
    return tUi('Văn phong phù hợp')
  },
}

interface CriterionVisual {
  icon: LucideIcon
  strip: string
  card: string
  iconBox: string
  scoreBadge: string
  bar: string
  track: string
  chip: string
  quoteBorder: string
}

const CRITERION_VISUALS: Record<string, CriterionVisual> = {
  task_achievement: {
    icon: Target,
    strip: 'bg-indigo-500',
    card: 'border-indigo-200/75 hover:border-indigo-300 dark:border-indigo-800/50',
    iconBox:
      'border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400',
    scoreBadge:
      'border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/70 dark:text-indigo-300',
    bar: 'from-[#232DC4] to-[#6366f1]',
    track: 'bg-indigo-100/90 dark:bg-indigo-950/70',
    chip: 'border-indigo-200/80 bg-indigo-50/80 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/50 dark:text-indigo-300',
    quoteBorder: 'border-l-indigo-500',
  },
  grammatical_accuracy: {
    icon: ShieldCheck,
    strip: 'bg-emerald-500',
    card: 'border-emerald-200/75 hover:border-emerald-300 dark:border-emerald-800/50',
    iconBox:
      'border-emerald-200/80 bg-emerald-50 text-emerald-600 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-400',
    scoreBadge:
      'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/70 dark:text-emerald-300',
    bar: 'from-emerald-500 to-teal-500',
    track: 'bg-emerald-100/90 dark:bg-emerald-950/70',
    chip: 'border-emerald-200/80 bg-emerald-50/80 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300',
    quoteBorder: 'border-l-emerald-500',
  },
  lexical_resource: {
    icon: BookMarked,
    strip: 'bg-purple-500',
    card: 'border-purple-200/75 hover:border-purple-300 dark:border-purple-800/50',
    iconBox:
      'border-purple-200/80 bg-purple-50 text-purple-600 dark:border-purple-800/60 dark:bg-purple-950/60 dark:text-purple-400',
    scoreBadge:
      'border-purple-200/80 bg-purple-50 text-purple-700 dark:border-purple-800/60 dark:bg-purple-950/70 dark:text-purple-300',
    bar: 'from-purple-500 to-fuchsia-500',
    track: 'bg-purple-100/90 dark:bg-purple-950/70',
    chip: 'border-purple-200/80 bg-purple-50/80 text-purple-700 dark:border-purple-800/60 dark:bg-purple-950/50 dark:text-purple-300',
    quoteBorder: 'border-l-purple-500',
  },
  coherence: {
    icon: Layers,
    strip: 'bg-sky-500',
    card: 'border-sky-200/75 hover:border-sky-300 dark:border-sky-800/50',
    iconBox:
      'border-sky-200/80 bg-sky-50 text-sky-600 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-400',
    scoreBadge:
      'border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/70 dark:text-sky-300',
    bar: 'from-sky-500 to-blue-600',
    track: 'bg-sky-100/90 dark:bg-sky-950/70',
    chip: 'border-sky-200/80 bg-sky-50/80 text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/50 dark:text-sky-300',
    quoteBorder: 'border-l-sky-500',
  },
  pronunciation: {
    icon: Volume2,
    strip: 'bg-amber-500',
    card: 'border-amber-200/75 hover:border-amber-300 dark:border-amber-800/50',
    iconBox:
      'border-amber-200/80 bg-amber-50 text-amber-600 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-400',
    scoreBadge:
      'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/70 dark:text-amber-300',
    bar: 'from-amber-500 to-orange-500',
    track: 'bg-amber-100/90 dark:bg-amber-950/70',
    chip: 'border-amber-200/80 bg-amber-50/80 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300',
    quoteBorder: 'border-l-amber-500',
  },
  fluency: {
    icon: Zap,
    strip: 'bg-teal-500',
    card: 'border-teal-200/75 hover:border-teal-300 dark:border-teal-800/50',
    iconBox:
      'border-teal-200/80 bg-teal-50 text-teal-600 dark:border-teal-800/60 dark:bg-teal-950/60 dark:text-teal-400',
    scoreBadge:
      'border-teal-200/80 bg-teal-50 text-teal-700 dark:border-teal-800/60 dark:bg-teal-950/70 dark:text-teal-300',
    bar: 'from-teal-500 to-cyan-500',
    track: 'bg-teal-100/90 dark:bg-teal-950/70',
    chip: 'border-teal-200/80 bg-teal-50/80 text-teal-700 dark:border-teal-800/60 dark:bg-teal-950/50 dark:text-teal-300',
    quoteBorder: 'border-l-teal-500',
  },
  naturalness: {
    icon: Sparkles,
    strip: 'bg-rose-500',
    card: 'border-rose-200/75 hover:border-rose-300 dark:border-rose-800/50',
    iconBox:
      'border-rose-200/80 bg-rose-50 text-rose-600 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-400',
    scoreBadge:
      'border-rose-200/80 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/70 dark:text-rose-300',
    bar: 'from-rose-500 to-pink-500',
    track: 'bg-rose-100/90 dark:bg-rose-950/70',
    chip: 'border-rose-200/80 bg-rose-50/80 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300',
    quoteBorder: 'border-l-rose-500',
  },
  register: {
    icon: Award,
    strip: 'bg-blue-500',
    card: 'border-blue-200/75 hover:border-blue-300 dark:border-blue-800/50',
    iconBox:
      'border-blue-200/80 bg-blue-50 text-blue-600 dark:border-blue-800/60 dark:bg-blue-950/60 dark:text-blue-400',
    scoreBadge:
      'border-blue-200/80 bg-blue-50 text-blue-700 dark:border-blue-800/60 dark:bg-blue-950/70 dark:text-blue-300',
    bar: 'from-blue-500 to-indigo-500',
    track: 'bg-blue-100/90 dark:bg-blue-950/70',
    chip: 'border-blue-200/80 bg-blue-50/80 text-blue-700 dark:border-blue-800/60 dark:bg-blue-950/50 dark:text-blue-300',
    quoteBorder: 'border-l-blue-500',
  },
}

export function SkillEvaluationFeedback({
  evaluation,
  skill,
  onPlayIssue,
}: {
  evaluation?: SkillEvaluation
  skill?: 'SPEAKING' | 'WRITING'
  onPlayIssue?: (issue: SpeakingLearningIssue) => void
}) {
  useUiLanguage()
  const { isVietnamese: isVi } = useLanguage()
  if (!evaluation) return null

  const criteriaEntries = Object.entries(evaluation.criteria_scores || {}).filter(
    ([key]) => labels[key],
  )

  const insightSections = (
    [
      {
        key: 'strengths',
        title: tUi('Điểm mạnh'),
        items: evaluation.strengths,
        icon: CheckCircle2,
        card: 'border-emerald-200/80 bg-gradient-to-br from-emerald-50/55 via-card to-card dark:border-emerald-800/50 dark:from-emerald-950/25',
        iconBox:
          'border-emerald-200/80 bg-emerald-50 text-emerald-600 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-400',
        dot: 'bg-emerald-500',
      },
      {
        key: 'weaknesses',
        title: tUi('Cần cải thiện'),
        items: evaluation.weaknesses,
        icon: AlertTriangle,
        card: 'border-amber-200/80 bg-gradient-to-br from-amber-50/55 via-card to-card dark:border-amber-800/50 dark:from-amber-950/25',
        iconBox:
          'border-amber-200/80 bg-amber-50 text-amber-600 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-400',
        dot: 'bg-amber-500',
      },
      {
        key: 'tips',
        title: tUi('Gợi ý luyện tập'),
        items: evaluation.actionable_tips,
        icon: Lightbulb,
        card: 'border-indigo-200/80 bg-gradient-to-br from-indigo-50/55 via-card to-card dark:border-indigo-800/50 dark:from-indigo-950/25',
        iconBox:
          'border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400',
        dot: 'bg-indigo-500',
      },
    ] as const
  ).filter((sec) => Boolean(sec.items?.length))

  const insightGridClass =
    insightSections.length === 1
      ? 'grid-cols-1'
      : insightSections.length === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'

  return (
    <div className="space-y-5">
      <WritingTaskAssessmentView
        assessment={evaluation.task_assessment}
        policy={evaluation.score_policy}
        skill={
          skill ||
          (evaluation.task_policy_version?.startsWith('speaking-task-gate-')
            ? 'SPEAKING'
            : 'WRITING')
        }
      />

      {skill === 'SPEAKING' &&
        (!!evaluation.azure_assessments?.length ||
          !!evaluation.learning_issues?.length) && (
          <SpeakingLearningFeedback
            readOnly
            onPlay={onPlayIssue}
            issues={evaluation.learning_issues || []}
            assessments={evaluation.azure_assessments}
          />
        )}

      {evaluation.detailed_feedback && (
        <div className="relative overflow-hidden rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/75 via-card to-purple-50/60 p-4 shadow-2xs sm:p-5 dark:border-indigo-800/50 dark:from-indigo-950/35 dark:via-card dark:to-purple-950/25">
          <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-indigo-400/15 blur-2xl" />
          <div className="relative flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#232DC4] to-[#6366f1] text-white shadow-sm shadow-indigo-500/20">
              <MessageSquareQuote size={18} />
            </div>
            <div className="min-w-0 space-y-1">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                {isVi ? 'Nhận xét tổng quan' : 'Overall Evaluation'}
              </p>
              <p className="text-sm font-medium leading-relaxed text-text-primary">
                {evaluation.detailed_feedback}
              </p>
            </div>
          </div>
        </div>
      )}

      {evaluation.grading_standard === 'TOEIC' && (
        <div className="flex items-start gap-2.5 rounded-xl border border-sky-200/80 bg-sky-50/60 px-4 py-3 text-xs font-medium text-sky-900 dark:border-sky-800/50 dark:bg-sky-950/30 dark:text-sky-200">
          <Info size={15} className="mt-0.5 shrink-0 text-sky-600 dark:text-sky-400" />
          <span>
            {tUi('Điểm nhiệm vụ:')} <strong>{evaluation.raw_score}/{evaluation.max_score}</strong>
            {tUi(
              '. Các chỉ số dưới đây dùng để giải thích bài làm, không phải điểm TOEIC trên thang 200.',
            )}
          </span>
        </div>
      )}

      {criteriaEntries.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-tertiary">
              {isVi ? 'Phân tích chi tiết theo từng tiêu chí' : 'Detailed Rubric Breakdown'}
            </h3>
            <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-bold text-text-secondary tabular-nums">
              {criteriaEntries.length} {isVi ? 'tiêu chí' : 'criteria'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {criteriaEntries.map(([key, score]) => {
              const visual = CRITERION_VISUALS[key] ?? CRITERION_VISUALS.task_achievement
              const CriterionIcon = visual.icon
              const numericScore =
                typeof score === 'number' && Number.isFinite(score)
                  ? Math.max(0, Math.min(100, Math.round(score)))
                  : null
              const comment = evaluation.criteria_feedback?.[key]?.comment
              const evidence = (evaluation.criteria_feedback?.[key]?.evidence ?? []).filter(
                (item) => Boolean(item?.trim()),
              )
              const renderAsChips =
                evidence.length > 0 && evidence.every((item) => item.trim().length <= 44)

              return (
                <div
                  key={key}
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-card p-4 pl-5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${visual.card}`}
                >
                  <div className={`absolute bottom-0 left-0 top-0 w-1 ${visual.strip}`} />

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105 ${visual.iconBox}`}
                        >
                          <CriterionIcon size={17} />
                        </div>
                        <span className="truncate text-sm font-extrabold text-text-primary">
                          {labels[key]}
                        </span>
                      </div>

                      {numericScore === null ? (
                        <span className="shrink-0 rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-bold text-text-tertiary">
                          {tUi('Không áp dụng')}
                        </span>
                      ) : (
                        <span
                          className={`shrink-0 rounded-xl border px-2.5 py-1 text-xs font-black tabular-nums ${visual.scoreBadge}`}
                        >
                          {numericScore}
                          <span className="text-[10.5px] font-bold opacity-70">/100</span>
                        </span>
                      )}
                    </div>

                    {numericScore !== null && (
                      <div className={`h-1.5 w-full overflow-hidden rounded-full ${visual.track}`}>
                        <div
                          className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${visual.bar}`}
                          style={{ width: `${Math.max(numericScore > 0 ? 4 : 0, numericScore)}%` }}
                        />
                      </div>
                    )}

                    {comment && (
                      <p className="text-[13px] leading-relaxed text-text-secondary">
                        {comment}
                      </p>
                    )}
                  </div>

                  {evidence.length > 0 && (
                    <div className="mt-3.5 border-t border-border/60 pt-3">
                      <span className="mb-2 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-text-tertiary">
                        <Quote size={11} />
                        <span>{isVi ? 'Dẫn chứng từ bài làm' : 'Evidence'}</span>
                      </span>

                      {renderAsChips ? (
                        <div className="flex flex-wrap gap-1.5">
                          {evidence.map((item, i) => (
                            <span
                              key={i}
                              className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold ${visual.chip}`}
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {evidence.map((item, i) => (
                            <blockquote
                              key={i}
                              className={`rounded-r-lg border border-border/60 border-l-[3px] bg-surface-subtle/50 px-3 py-1.5 text-xs italic leading-relaxed text-text-secondary ${visual.quoteBorder}`}
                            >
                              “{item}”
                            </blockquote>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {insightSections.length > 0 && (
        <div className={`grid gap-3.5 ${insightGridClass}`}>
          {insightSections.map((section) => {
            const SectionIcon = section.icon
            return (
              <div
                key={section.key}
                className={`rounded-2xl border p-4 shadow-2xs space-y-3 ${section.card}`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${section.iconBox}`}
                  >
                    <SectionIcon size={16} />
                  </div>
                  <h4 className="text-sm font-extrabold text-text-primary">
                    {section.title}
                  </h4>
                </div>
                <ul className="space-y-2 text-[13px] leading-relaxed text-text-secondary">
                  {section.items?.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${section.dot}`} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      )}

      {!!evaluation.grammar_errors?.length && (
        <div className="space-y-3 rounded-2xl border border-rose-200/75 bg-gradient-to-br from-rose-50/40 via-card to-card p-4 shadow-2xs sm:p-5 dark:border-rose-800/50 dark:from-rose-950/20">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-200/80 bg-rose-50 text-rose-600 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-400">
                <PenTool size={15} />
              </div>
              <h4 className="text-sm font-extrabold text-text-primary">
                {tUi('Sửa lỗi ngữ pháp')}
              </h4>
            </div>
            <span className="rounded-full border border-rose-200/80 bg-rose-50 px-2.5 py-0.5 text-[11px] font-extrabold text-rose-700 tabular-nums dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300">
              {evaluation.grammar_errors.length} {isVi ? 'lỗi' : 'items'}
            </span>
          </div>

          <div className="space-y-2.5">
            {evaluation.grammar_errors.map((error, i) => (
              <div
                key={i}
                className="space-y-1.5 rounded-xl border border-border/80 bg-card p-3.5 text-sm shadow-2xs"
              >
                <div className="flex flex-wrap items-center gap-2 text-[13px]">
                  <del className="rounded-lg border border-rose-200/80 bg-rose-50 px-2.5 py-0.5 font-medium text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300">
                    {error.original}
                  </del>
                  <ArrowRight size={14} className="shrink-0 text-text-tertiary" />
                  <span className="rounded-lg border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                    {error.corrected}
                  </span>
                </div>
                {error.explanation && (
                  <p className="text-xs leading-relaxed text-text-secondary">
                    {error.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {evaluation.improved_version && (
        <div className="space-y-3 rounded-2xl border border-purple-200/80 bg-gradient-to-br from-purple-50/55 via-card to-indigo-50/40 p-4 shadow-2xs sm:p-5 dark:border-purple-800/50 dark:from-purple-950/25 dark:via-card dark:to-indigo-950/20">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-purple-200/80 bg-purple-50 text-purple-600 dark:border-purple-800/60 dark:bg-purple-950/60 dark:text-purple-400">
              <Wand2 size={15} />
            </div>
            <h4 className="text-sm font-extrabold text-text-primary">
              {tUi('Gợi ý diễn đạt')}
            </h4>
          </div>
          <p className="whitespace-pre-wrap rounded-xl border border-purple-100/90 bg-card/85 p-4 text-[13.5px] leading-relaxed text-text-primary shadow-2xs dark:border-purple-900/50">
            {evaluation.improved_version}
          </p>
        </div>
      )}
    </div>
  )
}
