// Trang kết quả luyện đọc Reading bố cục toàn chiều rộng với thẻ điểm số, phân tích câu sai/AI và đối chiếu đoạn văn.
'use client'

import { useEffect, useState, type ReactNode } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart2,
  BookOpen,
  BookText,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  FileText,
  Folder,
  Lightbulb,
  Loader2,
  RotateCcw,
  Sparkles,
  Tag,
  Volume2,
  XCircle,
} from 'lucide-react'
import { Button } from '@/components/button'
import { Badge } from '@/components/badge'
import { DictionaryModal } from '@/features/vocabulary/components/dictionary.modal'
import { toast } from '@/store/toast.store'
import { useLanguage } from '@/hooks/use.language'
import {
  formatReadingSkillLabel,
  formatReadingTypeLabel,
  parseMultiDocumentSections,
  resolveReviewQuestionResolution,
} from '@/features/practice/lib/reading-display'
import type {
  AIReadingExplanation,
  ReadingAttemptResultEnhanced,
  ReadingPassage,
  ReadingQuestion,
  SkillBreakdownItem,
} from '@/features/practice/types/reading'

export interface ReadingResultViewProps {
  passage: ReadingPassage
  result: ReadingAttemptResultEnhanced
  elapsedTime: number
  aiExplanation: AIReadingExplanation | null
  aiExplanationStatus: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | null
  canRetryAi?: boolean
  onRetryAi?: () => void
  onBack: () => void
  onComplete?: () => void
  onRetry?: () => void
  isRetrying?: boolean
  formatTime: (seconds: number) => string
  renderText?: (text: string) => ReactNode
  userId?: string
}

type ResultTabId = 'wrong_answers' | 'passage_review' | 'skill_breakdown'

const DOCUMENT_ACCENTS = [
  {
    headerBg:
      'bg-indigo-50/75 border-indigo-200/70 dark:bg-indigo-950/35 dark:border-indigo-800/50',
    badgeBg: 'bg-indigo-600 text-white',
    stripBg: 'bg-indigo-500',
  },
  {
    headerBg:
      'bg-sky-50/75 border-sky-200/70 dark:bg-sky-950/35 dark:border-sky-800/50',
    badgeBg: 'bg-sky-600 text-white',
    stripBg: 'bg-sky-500',
  },
  {
    headerBg:
      'bg-emerald-50/75 border-emerald-200/70 dark:bg-emerald-950/35 dark:border-emerald-800/50',
    badgeBg: 'bg-emerald-600 text-white',
    stripBg: 'bg-emerald-500',
  },
]

function resolveScorePalette(score: number, isVi: boolean) {
  if (score >= 80) {
    return {
      stroke: '#4f46e5',
      text: 'text-indigo-600 dark:text-indigo-400',
      pill: 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/50 dark:text-indigo-300',
      tierLabel: isVi ? 'Xuất sắc • Nắm vững bài đọc' : 'Excellent • Strong Comprehension',
    }
  }
  if (score >= 50) {
    return {
      stroke: '#f59e0b',
      text: 'text-amber-600 dark:text-amber-400',
      pill: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300',
      tierLabel: isVi ? 'Khá tốt • Cần rà soát một số bẫy' : 'Good • Review Key Traps',
    }
  }
  return {
    stroke: '#f43f5e',
    text: 'text-rose-600 dark:text-rose-400',
    pill: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300',
    tierLabel: isVi ? 'Cần nỗ lực • Đọc kỹ lại ngữ cảnh' : 'Needs Focus • Re-read Context',
  }
}

function resolveOptionLabel(
  answerKey: string,
  question?: ReadingQuestion,
  isVi = true,
): string {
  const trimmed = (answerKey || '').trim()
  if (!trimmed) return isVi ? '(Chưa chọn)' : '(Not answered)'
  const options = question?.options || question?.question_data?.options || []
  const matched = options.find(
    (opt) => opt.key.trim().toUpperCase() === trimmed.toUpperCase(),
  )
  return matched ? `${matched.key}. ${matched.text}` : trimmed
}

function SkillBreakdownBar({ skill, isVi }: { skill: SkillBreakdownItem; isVi: boolean }) {
  const barColor =
    skill.status === 'excellent'
      ? 'bg-emerald-500'
      : skill.status === 'good'
        ? 'bg-indigo-600'
        : 'bg-rose-500'
  const textColor =
    skill.status === 'excellent'
      ? 'text-emerald-600 dark:text-emerald-400'
      : skill.status === 'good'
        ? 'text-indigo-600 dark:text-indigo-400'
        : 'text-rose-600 dark:text-rose-400'
  const statusLabel =
    skill.status === 'excellent'
      ? (isVi ? 'Xuất sắc' : 'Excellent')
      : skill.status === 'good'
        ? (isVi ? 'Khá tốt' : 'Good')
        : (isVi ? 'Cần cải thiện' : 'Needs Work')

  return (
    <div className="space-y-1.5 rounded-2xl border border-border/75 bg-surface-subtle/45 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-text-primary">
          {isVi
            ? (skill.label_vi || formatReadingSkillLabel(skill.exercise_type, true))
            : (skill.label_en || formatReadingSkillLabel(skill.exercise_type, false))}
        </span>
        <div className="flex items-center gap-2 tabular-nums">
          <span className="text-text-tertiary">
            {skill.correct}/{skill.total} {isVi ? 'câu đúng' : 'correct'}
          </span>
          <span className={`font-extrabold ${textColor}`}>
            {skill.percent}%
          </span>
          <span className="rounded-md border border-border bg-card px-2 py-0.5 text-[10.5px] font-bold text-text-secondary">
            {statusLabel}
          </span>
        </div>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-border/70">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${Math.min(100, Math.max(0, skill.percent))}%` }}
        />
      </div>
    </div>
  )
}

function AIExplanationPanel({
  status,
  explanation,
  canRetryAi,
  onRetryAi,
  isVi,
}: {
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | null
  explanation: AIReadingExplanation | null
  canRetryAi?: boolean
  onRetryAi?: () => void
  isVi: boolean
}) {
  if (status === null) return null

  if (status === 'PENDING' || status === 'PROCESSING') {
    return (
      <div className="rounded-3xl border border-indigo-200/80 bg-indigo-50/50 p-5 dark:border-indigo-800/60 dark:bg-indigo-950/30 space-y-2.5">
        <div className="flex items-center gap-3">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm font-extrabold text-primary">
            {status === 'PENDING'
              ? (isVi ? 'Đang chuẩn bị phân tích AI...' : 'Preparing AI explanation...')
              : (isVi ? 'AI đang phân tích câu sai...' : 'AI is analyzing mistakes...')}
          </p>
        </div>
        <p className="text-xs leading-relaxed text-text-secondary">
          {isVi
            ? 'Phân tích chi tiết và gợi ý khắc phục bẫy đề thi sẽ tự động hiển thị ngay khi hoàn tất.'
            : 'Detailed explanations and trap insights will appear automatically once ready.'}
        </p>
      </div>
    )
  }

  if (status === 'FAILED') {
    return (
      <div className="rounded-3xl border border-rose-200 bg-rose-50/70 p-5 dark:border-rose-800/60 dark:bg-rose-950/30 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-rose-700 dark:text-rose-300">
          <AlertCircle size={16} />
          <span>{isVi ? 'Không thể tải phân tích AI. Vui lòng thử lại sau.' : 'Could not load AI analysis. Please try again.'}</span>
        </div>
        {canRetryAi && onRetryAi && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRetryAi}
            className="rounded-xl text-xs cursor-pointer"
          >
            {isVi ? 'Thử phân tích AI lại' : 'Retry AI Analysis'}
          </Button>
        )}
      </div>
    )
  }

  if (status === 'COMPLETED' && explanation) {
    return (
      <div className="space-y-4">
        {explanation.summary && (
          <div className="rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/60 via-surface to-surface p-5 shadow-xs dark:border-indigo-800/50 dark:from-indigo-950/30 space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
              <Sparkles size={14} />
              <span>{isVi ? 'Tổng kết phân tích AI' : 'AI Summary'}</span>
            </div>
            <p className="text-xs leading-relaxed text-text-secondary sm:text-[13px]">
              {explanation.summary}
            </p>
          </div>
        )}

        {explanation.overall_advice && (
          <div className="rounded-3xl border border-amber-200/80 bg-amber-50/55 p-5 shadow-xs dark:border-amber-800/50 dark:bg-amber-950/25 space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              <Lightbulb size={14} />
              <span>{isVi ? 'Gợi ý cải thiện' : 'Improvement Advice'}</span>
            </div>
            <p className="text-xs leading-relaxed text-text-secondary sm:text-[13px]">
              {explanation.overall_advice}
            </p>
          </div>
        )}

        {explanation.explanations && explanation.explanations.length > 0 && (
          <div className="rounded-3xl border border-border/80 bg-surface p-5 shadow-xs space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
              {isVi ? 'Phân tích chi tiết từ AI' : 'Detailed AI Breakdown'}
            </h4>
            <div className="space-y-3">
              {explanation.explanations.map((exp, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-2xl border border-border/75 bg-surface-subtle/45 p-3.5 text-xs"
                >
                  <div className="font-bold text-text-primary">
                    {isVi ? 'Câu' : 'Question'} {exp.question_number}
                    {exp.recommended_topic && (
                      <span className="ml-2 text-primary">
                        ({exp.recommended_topic})
                      </span>
                    )}
                  </div>
                  {exp.why_wrong && (
                    <p className="text-text-secondary">
                      <span className="font-bold text-rose-600">{isVi ? 'Sai: ' : 'Why wrong: '}</span>
                      {exp.why_wrong}
                    </p>
                  )}
                  {exp.why_correct && (
                    <p className="text-text-secondary">
                      <span className="font-bold text-emerald-600">{isVi ? 'Đúng: ' : 'Why correct: '}</span>
                      {exp.why_correct}
                    </p>
                  )}
                  {exp.trap_identified && (
                    <p className="text-text-secondary">
                      <span className="font-bold text-amber-700 dark:text-amber-300">
                        {isVi ? 'Bẫy: ' : 'Trap: '}
                      </span>
                      {exp.trap_identified}
                    </p>
                  )}
                  {exp.study_focus && (
                    <p className="text-text-secondary">
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">
                        {isVi ? 'Trọng tâm: ' : 'Focus: '}
                      </span>
                      {exp.study_focus}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  return null
}

export function ReadingResultView({
  passage,
  result,
  elapsedTime,
  aiExplanation,
  aiExplanationStatus,
  canRetryAi,
  onRetryAi,
  onBack,
  onComplete,
  onRetry,
  isRetrying = false,
  formatTime,
  renderText,
  userId,
}: ReadingResultViewProps) {
  const { isVietnamese: isVi } = useLanguage()
  const wrongAnswers = result.wrong_answers || []
  const wrongCount = result.wrong_count ?? wrongAnswers.length
  const questions = passage.questions || []
  const score = Math.min(100, Math.max(0, Math.round(result.score_percent ?? 0)))
  const isPassed = score >= 80
  const palette = resolveScorePalette(score, isVi)
  const radius = 46
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (score / 100) * circumference

  const [activeTab, setActiveTab] = useState<ResultTabId>(
    wrongCount > 0 ? 'wrong_answers' : 'passage_review',
  )
  const [lookupWord, setLookupWord] = useState('')
  const [selectedReviewQuestionIndex, setSelectedReviewQuestionIndex] =
    useState(0)
  const [playingKey, setPlayingKey] = useState<string | null>(null)
  const [expandedWrongIndex, setExpandedWrongIndex] = useState<Set<number>>(
    () => {
      const initial = new Set<number>()
      wrongAnswers.forEach((_, idx) => initial.add(idx))
      return initial
    },
  )

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  const renderInteractiveText = (text: string) => {
    if (renderText) return renderText(text)
    return text.split(/([A-Za-z][A-Za-z'-]+)/g).map((part, index) =>
      index % 2 ? (
        <button
          key={index}
          type="button"
          aria-label={(isVi ? 'Tra từ ' : 'Look up ') + part}
          onClick={() => {
            if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
              window.speechSynthesis.cancel()
              setPlayingKey(null)
            }
            setLookupWord(part)
          }}
          className="inline cursor-help rounded hover:bg-primary/10 hover:text-primary"
        >
          {part}
        </button>
      ) : (
        part
      ),
    )
  }

  const speakText = (text?: string, key?: string) => {
    if (
      !text ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      return
    }
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'en-US'
    utterance.rate = 0.95
    if (key) setPlayingKey(key)
    utterance.onend = () => setPlayingKey(null)
    utterance.onerror = () => setPlayingKey(null)
    window.speechSynthesis.speak(utterance)
  }

  const toggleExpandWrong = (idx: number) => {
    setExpandedWrongIndex((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
  }

  const handleFinish = () => {
    if (onComplete) onComplete()
    else onBack()
  }

  const handleRetryAction = () => {
    if (isRetrying) return
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      setPlayingKey(null)
    }
    if (onRetry) onRetry()
    else onBack()
  }

  const currentReviewQuestion = questions[selectedReviewQuestionIndex]
  const currentReviewResolution = resolveReviewQuestionResolution(
    currentReviewQuestion,
    selectedReviewQuestionIndex,
    result,
  )
  const multiDocs =
    passage.reading_type === 'PART_7' || !passage.reading_type
      ? parseMultiDocumentSections(passage.content)
      : null
  const hasRightSidebarOnMistakes =
    aiExplanationStatus !== null ||
    (result.skill_breakdown && result.skill_breakdown.length > 0)

  return (
    <main className="w-full space-y-5 px-4 py-5 sm:px-6 lg:px-8">
      <section className="w-full overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-sm">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#232DC4] via-[#4f46e5] to-[#7c3aed]" />

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-surface-subtle/40 px-5 py-3.5 sm:px-6 lg:px-7">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border/80 bg-surface px-3 py-1.5 text-xs font-semibold text-text-secondary shadow-2xs transition hover:border-primary/40 hover:text-primary cursor-pointer"
            >
              <ArrowLeft size={14} />
              <span>{isVi ? 'Về danh sách bài đọc' : 'Back to Passages'}</span>
            </button>

            <span className="hidden h-4 w-px bg-border sm:inline-block" />

            <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-primary">
              {formatReadingTypeLabel(passage.reading_type, isVi)}
            </span>

            {result.context && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/50 dark:text-indigo-300">
                <Folder size={11} />
                <span>{isVi ? (result.context.name_vi || result.context.name_en) : (result.context.name_en || result.context.name_vi)}</span>
              </span>
            )}

            {passage.cefr_level && (
              <Badge variant="secondary" className="text-[11px] font-bold">
                CEFR {passage.cefr_level}
              </Badge>
            )}

            {passage.word_count > 0 && (
              <span className="text-xs font-medium text-text-tertiary">
                · {passage.word_count} {isVi ? 'từ' : 'words'}
              </span>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRetryAction}
              disabled={isRetrying}
              className="flex items-center gap-1.5 rounded-xl text-xs font-semibold cursor-pointer"
            >
              {isRetrying ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}
              <span>
                {isRetrying
                  ? (isVi ? 'Đang tạo bài...' : 'Starting...')
                  : (isVi ? 'Làm lại bài này' : 'Retry Passage')}
              </span>
            </Button>
            <Button
              size="sm"
              onClick={handleFinish}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-xs font-extrabold text-white shadow-sm hover:brightness-105 cursor-pointer"
            >
              <span>{isVi ? 'Hoàn tất & Quay về' : 'Done & Return'}</span>
              <ChevronRight size={15} />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 items-center gap-6 p-5 sm:p-6 lg:grid-cols-12 lg:p-7">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center lg:col-span-6">
            <div className="relative flex h-[118px] w-[118px] shrink-0 items-center justify-center rounded-2xl border border-border/80 bg-gradient-to-br from-surface-subtle/85 to-surface p-2 shadow-xs">
              <svg
                className="h-full w-full -rotate-90"
                viewBox="0 0 112 112"
                aria-hidden="true"
              >
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="9"
                  className="text-border/70"
                />
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  fill="none"
                  stroke={palette.stroke}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span
                  className={`text-2xl font-black leading-none tracking-tight tabular-nums ${palette.text}`}
                >
                  {score}%
                </span>
                <span className="mt-1 text-[9.5px] font-extrabold uppercase tracking-wider text-text-tertiary">
                  {isVi ? 'Chính xác' : 'Accuracy'}
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-extrabold ${palette.pill}`}
                >
                  <Sparkles size={11} />
                  <span>{palette.tierLabel}</span>
                </span>
                {isPassed && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300">
                    <CheckCircle2 size={11} />
                    <span>{isVi ? 'Đạt yêu cầu' : 'Passed'}</span>
                  </span>
                )}
              </div>

              <div>
                <h1 className="text-xl font-black leading-snug tracking-tight text-text-primary sm:text-2xl">
                  {isVi ? (passage.title_vi || passage.title) : (passage.title || passage.title_vi)}
                </h1>
                {passage.title_vi && passage.title && (
                  <p className="mt-0.5 text-xs font-medium text-text-secondary sm:text-sm">
                    {isVi ? passage.title : passage.title_vi}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-6">
            <div className="rounded-2xl border border-border/75 bg-surface-subtle/55 p-3.5 shadow-2xs">
              <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-text-secondary">
                <CheckCircle2 size={14} className="text-indigo-500" />
                <span>{isVi ? 'Số câu đúng' : 'Correct'}</span>
              </div>
              <div className="mt-2 flex items-baseline gap-1 tabular-nums">
                <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                  {result.correct_count}
                </span>
                <span className="text-xs font-semibold text-text-tertiary">
                  / {result.total_questions}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-border/75 bg-surface-subtle/55 p-3.5 shadow-2xs">
              <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-text-secondary">
                <XCircle size={14} className="text-rose-500" />
                <span>{isVi ? 'Chưa đúng' : 'Incorrect'}</span>
              </div>
              <div className="mt-2 flex items-baseline gap-1 tabular-nums">
                <span className="text-2xl font-black text-rose-600 dark:text-rose-400">
                  {wrongCount}
                </span>
                <span className="text-xs font-semibold text-text-tertiary">
                  {isVi ? 'câu' : 'items'}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-border/75 bg-surface-subtle/55 p-3.5 shadow-2xs">
              <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-text-secondary">
                <Clock size={14} className="text-primary" />
                <span>{isVi ? 'Thời gian' : 'Time Spent'}</span>
              </div>
              <div className="mt-2 font-mono text-2xl font-black text-text-primary tabular-nums">
                {formatTime(result.time_spent_seconds ?? elapsedTime)}
              </div>
            </div>

            <div className="rounded-2xl border border-border/75 bg-surface-subtle/55 p-3.5 shadow-2xs">
              <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-text-secondary">
                <Award size={14} className="text-amber-500" />
                <span>{isVi ? 'Độ chính xác' : 'Score'}</span>
              </div>
              <div
                className={`mt-2 text-2xl font-black tabular-nums ${palette.text}`}
              >
                {score}%
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2.5 border-t border-border/70 bg-surface-subtle/35 px-5 py-3.5 sm:px-6 lg:px-7">
          <div className="flex items-start gap-2.5 text-xs text-text-secondary sm:text-[13px]">
            <Lightbulb
              size={15}
              className="mt-0.5 shrink-0 text-amber-500"
            />
            <p className="leading-relaxed">
              <strong className="mr-1.5 text-text-primary">
                {isPassed
                  ? (isVi ? 'Đánh giá:' : 'Assessment:')
                  : (isVi ? 'Nhận xét:' : 'Feedback:')}
              </strong>
              {isPassed
                ? (isVi
                    ? 'Kỹ năng đọc hiểu bài này của bạn rất xuất sắc! Tốc độ đọc và khả năng xác định thông tin then chốt rất chính xác.'
                    : 'Excellent reading comprehension! Your reading accuracy and key-detail scanning were very strong.')
                : score >= 60
                  ? (isVi
                      ? 'Bạn đã nắm được nội dung chính của bài đọc, chỉ nhầm lẫn ở một số câu bẫy chi tiết hoặc từ vựng ngữ cảnh. Hãy xem giải thích bên dưới.'
                      : 'You grasped the main ideas well, with a few slips on detail traps or contextual vocabulary. Review the explanations below.')
                  : (isVi
                      ? 'Bài đọc có nhiều cấu trúc hoặc từ vựng mới khiến bạn gặp trở ngại. Hãy mở tab Đoạn văn & Toàn bộ câu hỏi để đọc kỹ lại ngữ cảnh.'
                      : 'This passage had challenging structures or vocabulary. Open Passage & All Questions to inspect the full context and tap unfamiliar words.')}
            </p>
          </div>

          {result.submitted_after_deadline && (
            <p
              role="status"
              className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <AlertTriangle size={14} className="shrink-0" />
              <span>
                {isVi
                  ? 'Phiên đã hết hạn thời gian quy định. Điểm số được tính dựa trên đáp án đã gửi lên máy chủ.'
                  : 'Session passed the time limit. Score reflects the answers submitted to the server.'}
              </span>
            </p>
          )}
        </div>
      </section>

      <div className="space-y-5">
        <div
          role="tablist"
          aria-label={isVi ? 'Các mục xem kết quả bài đọc' : 'Reading result tabs'}
          className="inline-flex w-full flex-wrap items-center gap-1.5 rounded-2xl border border-border/80 bg-surface p-1.5 shadow-2xs sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'wrong_answers'}
            onClick={() => setActiveTab('wrong_answers')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-all sm:text-[13px] cursor-pointer ${
              activeTab === 'wrong_answers'
                ? 'bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-sm'
                : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
            }`}
          >
            <AlertTriangle size={15} />
            <span>{isVi ? 'Câu sai & Phân tích AI' : 'Mistakes & AI Review'}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-black tabular-nums ${
                activeTab === 'wrong_answers'
                  ? 'bg-white/20 text-white'
                  : wrongCount > 0
                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    : 'bg-surface-subtle text-text-secondary'
              }`}
            >
              {wrongCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'passage_review'}
            onClick={() => setActiveTab('passage_review')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-all sm:text-[13px] cursor-pointer ${
              activeTab === 'passage_review'
                ? 'bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-sm'
                : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
            }`}
          >
            <BookOpen size={15} />
            <span>{isVi ? 'Đoạn văn & Toàn bộ câu hỏi' : 'Passage & All Questions'}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-black tabular-nums ${
                activeTab === 'passage_review'
                  ? 'bg-white/20 text-white'
                  : 'bg-surface-subtle text-text-secondary'
              }`}
            >
              {result.total_questions}
            </span>
          </button>

          {result.skill_breakdown && result.skill_breakdown.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'skill_breakdown'}
              onClick={() => setActiveTab('skill_breakdown')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-all sm:text-[13px] cursor-pointer ${
                activeTab === 'skill_breakdown'
                  ? 'bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-sm'
                  : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
              }`}
            >
              <BarChart2 size={15} />
              <span>{isVi ? 'Kỹ năng đọc' : 'Reading Skills'}</span>
            </button>
          )}
        </div>

        {activeTab === 'wrong_answers' && (
          <div className="space-y-5">
            {wrongCount === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-emerald-200/80 bg-emerald-50/45 p-10 text-center dark:border-emerald-900/50 dark:bg-emerald-950/20">
                <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md">
                  <CheckCircle2 size={28} />
                </span>
                <h3 className="text-base font-extrabold text-emerald-800 dark:text-emerald-300">
                  {isVi ? 'Xuất sắc! Bạn không làm sai câu nào' : 'Perfect! Zero mistakes'}
                </h3>
                <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-text-secondary sm:text-sm">
                  {isVi
                    ? 'Tất cả câu trả lời của bạn đều chuẩn xác. Bạn có thể chuyển sang tab Đoạn văn & Toàn bộ câu hỏi để đọc lại bài đọc và tra cứu từ vựng mới.'
                    : 'Every answer is correct. Switch to Passage & All Questions to re-read the text and look up vocabulary.'}
                </p>
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 items-start gap-5 ${
                  hasRightSidebarOnMistakes ? 'xl:grid-cols-12' : ''
                }`}
              >
                <div
                  className={`space-y-4 ${
                    hasRightSidebarOnMistakes ? 'xl:col-span-8' : ''
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-text-secondary">
                    <span>
                      {isVi
                        ? `Chi tiết các câu cần lưu ý (${wrongAnswers.length} câu)`
                        : `Questions to review (${wrongAnswers.length})`}
                    </span>
                  </div>

                  {wrongAnswers.map((wrong, idx) => {
                    const isExpanded = expandedWrongIndex.has(idx)
                    const qKey = `rw_${wrong.question_number || idx + 1}`
                    const matchedQuestion = questions.find(
                      (q, qIdx) =>
                        (q.question_number || qIdx + 1) ===
                        wrong.question_number,
                    )
                    const userAnswerText = resolveOptionLabel(
                      wrong.user_answer,
                      matchedQuestion,
                      isVi,
                    )
                    const correctAnswerText = resolveOptionLabel(
                      wrong.correct_answer,
                      matchedQuestion,
                      isVi,
                    )

                    return (
                      <article
                        key={idx}
                        className="overflow-hidden rounded-3xl border border-rose-200/85 bg-surface shadow-xs transition-all dark:border-rose-900/50"
                      >
                        <button
                          type="button"
                          onClick={() => toggleExpandWrong(idx)}
                          className="flex w-full items-center justify-between gap-3 border-b border-rose-100 bg-rose-50/55 px-5 py-3.5 text-left transition hover:bg-rose-50/85 dark:border-rose-900/35 dark:bg-rose-950/25 cursor-pointer"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-lg bg-rose-600 px-2.5 py-0.5 text-xs font-extrabold text-white">
                              {isVi ? 'Câu' : 'Q'} {wrong.question_number}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-lg border border-border/80 bg-card px-2.5 py-0.5 text-[11px] font-bold text-text-secondary">
                              <Tag size={11} />
                              <span>
                                {formatReadingSkillLabel(wrong.exercise_type, isVi)}
                              </span>
                            </span>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700 dark:bg-rose-900/50 dark:text-rose-200">
                              <XCircle size={13} strokeWidth={2.5} />
                              <span>{isVi ? 'Chưa đúng' : 'Incorrect'}</span>
                            </span>
                            <span className="text-text-secondary">
                              {isExpanded ? (
                                <ChevronUp size={16} />
                              ) : (
                                <ChevronDown size={16} />
                              )}
                            </span>
                          </div>
                        </button>

                        <div className="space-y-4 p-5 sm:p-6">
                          <div className="flex items-start justify-between gap-3">
                            <h4 className="text-[15px] font-extrabold leading-snug text-text-primary sm:text-base">
                              {wrong.question_text}
                            </h4>
                            <button
                              type="button"
                              onClick={() =>
                                speakText(wrong.question_text, qKey)
                              }
                              className="shrink-0 rounded-xl border border-border/80 bg-surface-subtle/60 p-2 text-text-secondary transition hover:border-primary/40 hover:text-primary cursor-pointer"
                              title={isVi ? 'Nghe phát âm câu hỏi' : 'Listen to question pronunciation'}
                            >
                              <Volume2
                                size={16}
                                className={
                                  playingKey === qKey
                                    ? 'animate-pulse text-primary'
                                    : ''
                                }
                              />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className="rounded-2xl border border-rose-200/80 bg-rose-50/55 px-4 py-3 dark:border-rose-900/50 dark:bg-rose-950/25">
                              <span className="block text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                                {isVi ? 'Đáp án của bạn' : 'Your Answer'}
                              </span>
                              <p className="mt-1 text-xs font-semibold text-rose-800 line-through decoration-rose-400 sm:text-sm dark:text-rose-200">
                                {userAnswerText}
                              </p>
                            </div>

                            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/55 px-4 py-3 dark:border-emerald-900/50 dark:bg-emerald-950/25">
                              <span className="block text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                {isVi ? 'Đáp án đúng' : 'Correct Answer'}
                              </span>
                              <p className="mt-1 text-xs font-extrabold text-emerald-800 sm:text-sm dark:text-emerald-200">
                                {correctAnswerText}
                              </p>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="space-y-3 pt-1">
                              {(wrong.why_correct ||
                                wrong.explanation_vi ||
                                wrong.explanation) && (
                                <div className="space-y-1.5 rounded-2xl border border-indigo-200/80 bg-indigo-50/50 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/25">
                                  <span className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-800 dark:text-indigo-300">
                                    <BookOpen size={14} />
                                    <span>{isVi ? 'Giải thích chi tiết' : 'Detailed Explanation'}</span>
                                  </span>
                                  <p className="text-xs leading-relaxed text-text-secondary sm:text-[13.5px]">
                                    {isVi
                                      ? (wrong.why_correct || wrong.explanation_vi || wrong.explanation)
                                      : (wrong.explanation || wrong.why_correct || wrong.explanation_vi)}
                                  </p>
                                </div>
                              )}

                              {(wrong.trap_identified || wrong.why_wrong) && (
                                <div className="space-y-1.5 rounded-2xl border border-amber-200/80 bg-amber-50/55 p-4 dark:border-amber-900/50 dark:bg-amber-950/25">
                                  <span className="flex items-center gap-1.5 text-xs font-extrabold text-amber-800 dark:text-amber-300">
                                    <AlertTriangle size={14} />
                                    <span>{isVi ? 'Bẫy đề thi & Lỗi thường gặp' : 'Exam Trap & Common Pitfall'}</span>
                                  </span>
                                  <p className="text-xs leading-relaxed text-text-secondary sm:text-[13.5px]">
                                    {wrong.trap_identified || wrong.why_wrong}
                                  </p>
                                </div>
                              )}

                              {(wrong.study_focus ||
                                wrong.recommended_topic) && (
                                <div className="space-y-1.5 rounded-2xl border border-sky-200/80 bg-sky-50/55 p-4 dark:border-sky-900/50 dark:bg-sky-950/25">
                                  <span className="flex items-center gap-1.5 text-xs font-extrabold text-sky-800 dark:text-sky-300">
                                    <Sparkles size={14} />
                                    <span>{isVi ? 'Trọng tâm ôn luyện' : 'Study Focus'}</span>
                                  </span>
                                  <p className="text-xs leading-relaxed text-text-secondary sm:text-[13.5px]">
                                    {wrong.study_focus ||
                                      wrong.recommended_topic}
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </article>
                    )
                  })}
                </div>

                {hasRightSidebarOnMistakes && (
                  <aside className="space-y-4 xl:col-span-4 xl:sticky xl:top-20">
                    <AIExplanationPanel
                      status={aiExplanationStatus}
                      explanation={aiExplanation}
                      canRetryAi={canRetryAi}
                      onRetryAi={onRetryAi}
                      isVi={isVi}
                    />

                    {result.skill_breakdown &&
                      result.skill_breakdown.length > 0 && (
                        <div className="rounded-3xl border border-border/80 bg-surface p-5 shadow-xs space-y-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <BarChart2 size={14} />
                              </span>
                              <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
                                {isVi ? 'Tóm tắt kỹ năng đọc' : 'Reading Skill Summary'}
                              </h3>
                            </div>
                            <button
                              type="button"
                              onClick={() => setActiveTab('skill_breakdown')}
                              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
                            >
                              <span>{isVi ? 'Chi tiết' : 'Details'}</span>
                              <ArrowRight size={12} />
                            </button>
                          </div>

                          <div className="space-y-2.5">
                            {result.skill_breakdown.map((skill) => (
                              <SkillBreakdownBar
                                key={skill.exercise_type}
                                skill={skill}
                                isVi={isVi}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                  </aside>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'passage_review' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-surface px-4 py-3 shadow-2xs">
              <span className="text-xs font-bold text-text-secondary">
                {isVi ? 'Chọn câu hỏi để đối chiếu với bài đọc:' : 'Select a question to inspect against the passage:'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {questions.map((question, idx) => {
                  const resolution = resolveReviewQuestionResolution(question, idx, result)
                  const isWrong = !resolution.isCorrect
                  const isCurrent = idx === selectedReviewQuestionIndex
                  return (
                    <button
                      key={question._id || idx}
                      type="button"
                      onClick={() => setSelectedReviewQuestionIndex(idx)}
                      className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-extrabold transition cursor-pointer ${
                        isCurrent ? 'ring-2 ring-primary ring-offset-2' : ''
                      } ${
                        isWrong
                          ? 'bg-rose-100 text-rose-700 hover:bg-rose-200 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
              <div className="overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-xs lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-surface-subtle/40 px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <BookText size={15} />
                    </span>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-primary">
                      {isVi ? 'Đoạn văn bài đọc' : 'Reading Passage'}
                    </h3>
                  </div>
                  <span className="text-xs text-text-tertiary">
                    {isVi ? 'Chạm vào từ tiếng Anh để tra nghĩa' : 'Tap any English word to look it up'}
                  </span>
                </div>

                <div className="max-h-[640px] space-y-4 overflow-y-auto p-5 sm:p-6">
                  {passage.content ? (
                    multiDocs ? (
                      <div className="space-y-4">
                        {multiDocs.intro && (
                          <p className="whitespace-pre-line text-sm leading-[1.8] text-text-primary">
                            {renderInteractiveText(multiDocs.intro)}
                          </p>
                        )}
                        {multiDocs.sections.map((section, index) => {
                          const accent =
                            DOCUMENT_ACCENTS[index % DOCUMENT_ACCENTS.length]
                          return (
                            <article
                              key={`${section.label}-${index}`}
                              className="relative overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs"
                            >
                              <div
                                className={`absolute bottom-0 left-0 top-0 w-1 ${accent.stripBg}`}
                              />
                              <div
                                className={`flex flex-wrap items-center gap-2 border-b px-4 py-2.5 pl-5 ${accent.headerBg}`}
                              >
                                <span
                                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10.5px] font-extrabold ${accent.badgeBg}`}
                                >
                                  <FileText size={11} />
                                  <span>{section.label}</span>
                                </span>
                                {section.title && (
                                  <h4 className="text-xs font-bold text-text-primary sm:text-[13px]">
                                    {renderInteractiveText(section.title)}
                                  </h4>
                                )}
                              </div>
                              <div className="p-4 pl-5 text-sm leading-[1.8] whitespace-pre-line text-text-primary">
                                {renderInteractiveText(section.body)}
                              </div>
                            </article>
                          )
                        })}
                      </div>
                    ) : (
                      <div className="whitespace-pre-wrap text-sm leading-[1.85] text-text-primary">
                        {renderInteractiveText(passage.content)}
                      </div>
                    )
                  ) : (
                    <span className="italic text-text-tertiary">
                      {isVi ? 'Không có nội dung bài đọc.' : 'No passage content available.'}
                    </span>
                  )}
                </div>
              </div>

              <div className="overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-xs lg:col-span-5 lg:sticky lg:top-20">
                <div className="flex items-center justify-between border-b border-border/70 bg-surface-subtle/40 px-5 py-3.5">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                    {isVi ? 'Câu hỏi' : 'Question'} {selectedReviewQuestionIndex + 1} /{' '}
                    {questions.length}
                  </span>
                  {currentReviewQuestion?.exercise_type && (
                    <span className="rounded-lg border border-border bg-card px-2 py-0.5 text-[11px] font-bold text-text-secondary">
                      {formatReadingSkillLabel(
                        currentReviewQuestion.exercise_type,
                        isVi,
                      )}
                    </span>
                  )}
                </div>

                {currentReviewQuestion && (
                  <div className="space-y-4 p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-extrabold leading-snug text-text-primary sm:text-[15.5px]">
                        {currentReviewQuestion.question_text_en ||
                          currentReviewQuestion.question_text_vi}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          speakText(
                            currentReviewQuestion.question_text_en ||
                              currentReviewQuestion.question_text_vi,
                            `rq_${selectedReviewQuestionIndex}`,
                          )
                        }
                        className="shrink-0 rounded-xl border border-border/80 bg-surface-subtle/60 p-2 text-text-secondary transition hover:border-primary/40 hover:text-primary cursor-pointer"
                        title={isVi ? 'Nghe phát âm câu hỏi' : 'Listen to question pronunciation'}
                      >
                        <Volume2
                          size={16}
                          className={
                            playingKey === `rq_${selectedReviewQuestionIndex}`
                              ? 'animate-pulse text-primary'
                              : ''
                          }
                        />
                      </button>
                    </div>

                    <div className="space-y-2">
                      {(
                        currentReviewQuestion.options ||
                        currentReviewQuestion.question_data?.options ||
                        []
                      ).map((opt) => {
                        const isCorrect = opt.key === currentReviewResolution.correctAnswer
                        const isUserChoice = currentReviewResolution.userAnswer === opt.key

                        return (
                          <div
                            key={opt.key}
                            className={`flex items-center justify-between gap-2 rounded-2xl border p-3 text-xs sm:text-[13.5px] ${
                              isCorrect
                                ? 'border-emerald-300 bg-emerald-50/75 font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                                : isUserChoice
                                  ? 'border-rose-300 bg-rose-50/75 text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
                                  : 'border-border/70 bg-surface-subtle/40 text-text-secondary'
                            }`}
                          >
                            <span className="flex items-start gap-2">
                              <strong className="text-text-primary">
                                {opt.key}.
                              </strong>
                              <span>{opt.text}</span>
                            </span>
                            {isCorrect && (
                              <span className="shrink-0 rounded-md bg-emerald-600 px-2 py-0.5 text-[10.5px] font-bold text-white">
                                {isVi ? 'Đáp án đúng' : 'Correct'}
                              </span>
                            )}
                            {!isCorrect && isUserChoice && (
                              <span className="shrink-0 rounded-md bg-rose-600 px-2 py-0.5 text-[10.5px] font-bold text-white">
                                {isVi ? 'Bạn chọn' : 'Your pick'}
                              </span>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    {(currentReviewResolution.explanationVi ||
                      currentReviewResolution.explanationEn) && (
                      <div className="space-y-1 rounded-2xl border border-indigo-200/75 bg-indigo-50/45 p-4 text-xs text-text-secondary dark:border-indigo-800/50 dark:bg-indigo-950/25">
                        <strong className="flex items-center gap-1.5 text-indigo-700 dark:text-indigo-300">
                          <BookOpen size={13} />
                          <span>{isVi ? 'Giải thích' : 'Explanation'}</span>
                        </strong>
                        <p className="leading-relaxed">
                          {isVi
                            ? (currentReviewResolution.explanationVi || currentReviewResolution.explanationEn)
                            : (currentReviewResolution.explanationEn || currentReviewResolution.explanationVi)}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'skill_breakdown' &&
          result.skill_breakdown &&
          result.skill_breakdown.length > 0 && (
            <div className="rounded-3xl border border-border/80 bg-surface p-6 shadow-xs space-y-5">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-text-primary">
                  <BarChart2 size={16} className="text-primary" />
                  <span>{isVi ? 'Phân tích kỹ năng đọc hiểu bài này' : 'Reading Skill Breakdown'}</span>
                </h3>
                <p className="mt-1 text-xs text-text-secondary">
                  {isVi
                    ? 'Đo lường mức độ thành thạo theo từng dạng câu hỏi (Ý chính, Chi tiết, Từ vựng, Suy luận).'
                    : 'Measures mastery across question types (Main Idea, Details, Vocabulary, Inference).'}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {result.skill_breakdown.map((skill) => (
                  <SkillBreakdownBar key={skill.exercise_type} skill={skill} isVi={isVi} />
                ))}
              </div>

              {result.weakest_skill && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                  <AlertTriangle
                    size={16}
                    className="shrink-0 text-amber-600"
                  />
                  <span>
                    {isVi ? 'Kỹ năng cần cải thiện thêm:' : 'Skill to focus on next:'}{' '}
                    <strong>
                      {isVi
                        ? (result.weakest_skill_vi || formatReadingSkillLabel(result.weakest_skill, true))
                        : formatReadingSkillLabel(result.weakest_skill, false)}
                    </strong>
                  </span>
                </div>
              )}
            </div>
          )}
      </div>

      <section className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-4">
        <Button
          variant="outline"
          size="sm"
          onClick={handleFinish}
          className="rounded-xl cursor-pointer"
        >
          {isVi ? 'Về danh sách bài đọc' : 'Back to Passages'}
        </Button>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRetryAction}
            disabled={isRetrying}
            className="flex items-center gap-1.5 rounded-xl cursor-pointer"
          >
            {isRetrying ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}
            <span>
              {isRetrying
                ? (isVi ? 'Đang tạo bài...' : 'Starting...')
                : (isVi ? 'Luyện tập lại' : 'Practice Again')}
            </span>
          </Button>
          <Button
            size="sm"
            onClick={handleFinish}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-sm hover:brightness-105 cursor-pointer"
          >
            <span>{isVi ? 'Hoàn tất bài làm' : 'Finish'}</span>
            <ChevronRight size={15} />
          </Button>
        </div>
      </section>

      <DictionaryModal
        open={Boolean(lookupWord)}
        initialQuery={lookupWord}
        onOpenChange={(open) => {
          if (!open) setLookupWord('')
        }}
        userId={userId}
        onAction={(message) => {
          if (/không thể|thất bại|cần đăng nhập/i.test(message))
            toast.error(message)
          else toast.success(message)
        }}
      />
    </main>
  )
}
