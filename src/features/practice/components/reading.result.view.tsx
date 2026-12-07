// Trang kết quả luyện đọc Reading bố cục toàn chiều rộng với thẻ điểm số, phân tích câu sai/AI và đối chiếu đoạn văn.
'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Award,
  BarChart2,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Crown,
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
import { ReadingPassageViewer } from '@/features/practice/components/reading.passage.viewer'
import { DictionaryModal } from '@/features/vocabulary/components/dictionary.modal'
import { UpgradeModal } from '@/features/upgrade/components/upgrade.modal'
import { toast } from '@/store/toast.store'
import { useLanguage } from '@/hooks/use.language'
import {
  formatReadingSkillLabel,
  formatReadingTypeLabel,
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
  aiExplanationError?: string | null
  aiErrorCode?: string | null
  aiQuotaResetsAt?: string | null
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

type ResultTabId = 'review' | 'skill_breakdown'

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

function formatMonthlyResetText(iso?: string | null, isVi = true): string {
  const target = (() => {
    if (iso) {
      const d = new Date(iso)
      if (!Number.isNaN(d.getTime())) return d
    }
    const vnNow = new Date(Date.now() + 7 * 3600 * 1000)
    const y = vnNow.getUTCFullYear()
    const m = vnNow.getUTCMonth()
    const nextY = m === 11 ? y + 1 : y
    const nextM = String((m === 11 ? 0 : m + 1) + 1).padStart(2, '0')
    return new Date(`${nextY}-${nextM}-01T00:00:00+07:00`)
  })()

  return target.toLocaleString(isVi ? 'vi-VN' : 'en-US', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function AIExplanationPanel({
  status,
  explanation,
  errorMessage,
  errorCode,
  quotaResetsAt,
  canRetryAi,
  onRetryAi,
  onOpenUpgrade,
  isVi,
}: {
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | null
  explanation: AIReadingExplanation | null
  errorMessage?: string | null
  errorCode?: string | null
  quotaResetsAt?: string | null
  canRetryAi?: boolean
  onRetryAi?: () => void
  onOpenUpgrade?: () => void
  isVi: boolean
}) {
  if (status === null) return null

  if (status === 'PENDING' || status === 'PROCESSING') {
    return (
      <div className="rounded-3xl border border-border/80 bg-surface p-5 shadow-xs space-y-2.5">
        <div className="flex items-center gap-3">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm font-extrabold text-text-primary">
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
    const isQuotaExceeded =
      errorCode === 'QUOTA_EXCEEDED' ||
      Boolean(
        errorMessage &&
          /hết.*lượt|quota|nâng cấp vip|status code 403|\b403\b/i.test(errorMessage),
      )

    if (isQuotaExceeded) {
      const resetText = formatMonthlyResetText(quotaResetsAt, isVi)
      const displayMsg =
        errorMessage && !/status code 403/i.test(errorMessage)
          ? errorMessage
          : isVi
            ? 'Bạn đã sử dụng hết lượt chấm bài & giải thích AI miễn phí trong tháng.'
            : 'You have used all free AI grading & explanation quota for this month.'

      return (
        <div className="rounded-3xl border border-amber-200/90 bg-gradient-to-br from-amber-50/80 via-surface to-indigo-50/40 p-5 shadow-xs dark:border-amber-800/60 dark:from-amber-950/35 dark:via-surface dark:to-indigo-950/20 space-y-3.5">
          <div className="flex items-start gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Crown size={16} />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-extrabold text-text-primary">
                {isVi ? 'Đã hết lượt AI gói Miễn phí' : 'Free AI Quota Reached'}
              </p>
              <p className="text-xs leading-relaxed text-text-secondary">
                {displayMsg}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-border/70 bg-surface/80 p-3.5 space-y-2 text-xs text-text-secondary">
            <div className="flex items-start gap-2">
              <CalendarClock size={14} className="mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
              <span>
                {isVi ? (
                  <>
                    <strong className="text-text-primary">1. Chờ đợt reset tiếp theo:</strong> Lượt AI miễn phí sẽ tự động làm mới vào{' '}
                    <strong className="text-text-primary">{resetText}</strong>.
                  </>
                ) : (
                  <>
                    <strong className="text-text-primary">1. Wait for next reset:</strong> Free AI quota resets automatically on{' '}
                    <strong className="text-text-primary">{resetText}</strong>.
                  </>
                )}
              </span>
            </div>
            <div className="flex items-start gap-2">
              <Sparkles size={14} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                {isVi ? (
                  <>
                    <strong className="text-text-primary">2. Đăng ký gói VIP:</strong> Mở khóa phân tích AI chi tiết không giới hạn cho mọi bài làm.
                  </>
                ) : (
                  <>
                    <strong className="text-text-primary">2. Upgrade to VIP:</strong> Unlock unlimited detailed AI analysis for all exercises.
                  </>
                )}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenUpgrade && (
              <Button
                type="button"
                size="sm"
                onClick={onOpenUpgrade}
                className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:brightness-105 text-xs font-bold gap-1.5 cursor-pointer shadow-xs"
              >
                <Crown size={14} />
                <span>{isVi ? 'Đăng ký gói VIP' : 'Upgrade to VIP'}</span>
              </Button>
            )}
            {canRetryAi && onRetryAi && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRetryAi}
                className="rounded-xl text-xs cursor-pointer"
              >
                {isVi ? 'Thử lại' : 'Retry'}
              </Button>
            )}
          </div>
        </div>
      )
    }

    return (
      <div className="rounded-3xl border border-rose-200 bg-rose-50/70 p-5 dark:border-rose-800/60 dark:bg-rose-950/30 space-y-3">
        <div className="flex items-start gap-2 text-sm font-bold text-rose-700 dark:text-rose-300">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>
            {errorMessage ||
              (isVi
                ? 'Không thể tải phân tích AI. Vui lòng thử lại sau.'
                : 'Could not load AI analysis. Please try again.')}
          </span>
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
    if (!explanation.summary && !explanation.overall_advice) return null
    return (
      <div className="overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-xs divide-y divide-border/70">
        {explanation.summary && (
          <div className="p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-primary">
              <Sparkles size={14} />
              <span>{isVi ? 'Tổng kết bài làm' : 'Performance Summary'}</span>
            </div>
            <p className="text-xs leading-relaxed text-text-secondary sm:text-[13px]">
              {explanation.summary}
            </p>
          </div>
        )}

        {explanation.overall_advice && (
          <div className="bg-surface-subtle/35 p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-text-primary">
              <Lightbulb size={14} className="text-primary" />
              <span>{isVi ? 'Gợi ý cải thiện' : 'Improvement Advice'}</span>
            </div>
            <p className="text-xs leading-relaxed text-text-secondary sm:text-[13px]">
              {explanation.overall_advice}
            </p>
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
  aiExplanationError,
  aiErrorCode,
  aiQuotaResetsAt,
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

  const [activeTab, setActiveTab] = useState<ResultTabId>('review')
  const [questionFilter, setQuestionFilter] = useState<'all' | 'wrong'>('all')
  const [lookupWord, setLookupWord] = useState('')
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false)
  const [selectedReviewQuestionIndex, setSelectedReviewQuestionIndex] =
    useState(0)
  const [playingKey, setPlayingKey] = useState<string | null>(null)
  const [expandedQuestionSet, setExpandedQuestionSet] = useState<Set<number>>(
    () => {
      const initial = new Set<number>()
      questions.forEach((q, idx) => {
        const res = resolveReviewQuestionResolution(q, idx, result)
        if (!res.isCorrect) initial.add(idx)
      })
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

  const toggleExpandQuestion = (idx: number) => {
    setExpandedQuestionSet((prev) => {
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

  const handleJumpToReviewQuestion = (idx: number) => {
    setSelectedReviewQuestionIndex(idx)
    if (typeof document !== 'undefined') {
      document
        .getElementById(`review-question-${idx}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }
  const reviewUserAnswers = useMemo(() => {
    const map: Record<string, string> = {}
    ;(result.answers || []).forEach((a) => {
      if (a.question_id) map[String(a.question_id)] = a.user_answer || ''
    })
    questions.forEach((q, idx) => {
      const qid = String(q._id || q.id || '')
      if (!qid || map[qid] !== undefined) return
      const res = resolveReviewQuestionResolution(q, idx, result)
      if (res.userAnswer) map[qid] = res.userAnswer
    })
    return map
  }, [result, questions])
  const hasAiPanel = aiExplanationStatus !== null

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
                      ? 'Bài đọc có nhiều cấu trúc hoặc từ vựng mới khiến bạn gặp trở ngại. Hãy đối chiếu đoạn văn và phân tích chi tiết ngay bên dưới.'
                      : 'This passage had challenging structures or vocabulary. Inspect the passage alongside the detailed breakdown below.')}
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
        {result.skill_breakdown && result.skill_breakdown.length > 0 && (
          <div
            role="tablist"
            aria-label={isVi ? 'Các mục xem kết quả bài đọc' : 'Reading result tabs'}
            className="inline-flex w-full flex-wrap items-center gap-1.5 rounded-2xl border border-border/80 bg-surface p-1.5 shadow-2xs sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'review'}
              onClick={() => setActiveTab('review')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-all sm:text-[13px] cursor-pointer ${
                activeTab === 'review'
                  ? 'bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-sm'
                  : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
              }`}
            >
              <BookOpen size={15} />
              <span>{isVi ? 'Đề bài & Phân tích' : 'Passage & Analysis'}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-black tabular-nums ${
                  activeTab === 'review'
                    ? 'bg-white/20 text-white'
                    : 'bg-surface-subtle text-text-secondary'
                }`}
              >
                {questions.length}
              </span>
            </button>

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
          </div>
        )}

        {activeTab === 'review' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-surface px-4 py-3 shadow-2xs">
              <div className="flex flex-wrap items-center gap-2">
                {wrongCount > 0 && wrongCount < questions.length ? (
                  <div className="inline-flex items-center gap-1 rounded-xl border border-border/80 bg-surface-subtle/50 p-0.5">
                    <button
                      type="button"
                      onClick={() => setQuestionFilter('all')}
                      className={`rounded-lg px-3 py-1 text-xs font-bold transition cursor-pointer ${
                        questionFilter === 'all'
                          ? 'bg-surface text-text-primary shadow-2xs'
                          : 'text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      {isVi ? `Tất cả (${questions.length})` : `All (${questions.length})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuestionFilter('wrong')}
                      className={`rounded-lg px-3 py-1 text-xs font-bold transition cursor-pointer ${
                        questionFilter === 'wrong'
                          ? 'bg-surface text-rose-600 shadow-2xs dark:text-rose-400'
                          : 'text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      {isVi ? `Chưa đúng (${wrongCount})` : `Incorrect (${wrongCount})`}
                    </button>
                  </div>
                ) : wrongCount === 0 ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 size={15} />
                    <span>
                      {isVi
                        ? `Xuất sắc! Đúng toàn bộ ${questions.length}/${questions.length} câu`
                        : `Perfect! ${questions.length}/${questions.length} correct`}
                    </span>
                  </span>
                ) : (
                  <span className="text-xs font-bold text-text-secondary">
                    {isVi
                      ? `Toàn bộ ${questions.length} câu hỏi & phân tích chi tiết`
                      : `All ${questions.length} questions & detailed analysis`}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {questions.map((question, idx) => {
                  const resolution = resolveReviewQuestionResolution(question, idx, result)
                  const isWrong = !resolution.isCorrect
                  const isCurrent = idx === selectedReviewQuestionIndex
                  return (
                    <button
                      key={question._id || idx}
                      type="button"
                      onClick={() => {
                        if (questionFilter === 'wrong' && !isWrong) {
                          setQuestionFilter('all')
                          setTimeout(() => handleJumpToReviewQuestion(idx), 0)
                        } else {
                          handleJumpToReviewQuestion(idx)
                        }
                      }}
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
              <div className="lg:col-span-6">
                <ReadingPassageViewer
                  passage={passage}
                  readingType={passage.reading_type || 'PART_7'}
                  questions={questions}
                  activeQuestionIndex={selectedReviewQuestionIndex}
                  userAnswers={reviewUserAnswers}
                  isSubmitted={true}
                  renderText={renderInteractiveText}
                  onSelectQuestion={handleJumpToReviewQuestion}
                />
              </div>

              <div className="space-y-4 lg:col-span-6">
                {hasAiPanel && wrongCount > 0 && (
                  <AIExplanationPanel
                    status={aiExplanationStatus}
                    explanation={aiExplanation}
                    errorMessage={aiExplanationError}
                    errorCode={aiErrorCode}
                    quotaResetsAt={aiQuotaResetsAt}
                    canRetryAi={canRetryAi}
                    onRetryAi={onRetryAi}
                    onOpenUpgrade={() => setUpgradeModalOpen(true)}
                    isVi={isVi}
                  />
                )}

                {questions.map((question, idx) => {
                  const qNum = Number(question.question_number || idx + 1)
                  const resolution = resolveReviewQuestionResolution(
                    question,
                    idx,
                    result,
                  )
                  if (questionFilter === 'wrong' && resolution.isCorrect) {
                    return null
                  }

                  const wrongEntry = wrongAnswers.find(
                    (w) => Number(w.question_number) === qNum,
                  )
                  const aiItem = aiExplanation?.explanations?.find(
                    (exp) => Number(exp.question_number) === qNum,
                  )
                  const aiPendingForItem =
                    !resolution.isCorrect &&
                    !aiItem &&
                    (aiExplanationStatus === 'PENDING' ||
                      aiExplanationStatus === 'PROCESSING')

                  const primaryWhyCorrect =
                    aiItem?.why_correct ||
                    wrongEntry?.why_correct ||
                    (isVi
                      ? resolution.explanationVi || resolution.explanationEn
                      : resolution.explanationEn || resolution.explanationVi)
                  const whyWrongText = aiItem?.why_wrong || wrongEntry?.why_wrong
                  const trapText =
                    aiItem?.trap_identified || wrongEntry?.trap_identified
                  const studyTopic =
                    aiItem?.recommended_topic || wrongEntry?.recommended_topic
                  const studyFocusText =
                    aiItem?.study_focus || wrongEntry?.study_focus

                  const hasExplanationDetail = Boolean(
                    aiPendingForItem ||
                      primaryWhyCorrect ||
                      whyWrongText ||
                      trapText ||
                      studyFocusText ||
                      studyTopic,
                  )
                  const isExpanded = expandedQuestionSet.has(idx)
                  const isSelected = idx === selectedReviewQuestionIndex
                  const qText = question.question_text_en || question.question_text_vi
                  const opts =
                    question.options || question.question_data?.options || []

                  return (
                    <article
                      id={`review-question-${idx}`}
                      key={question._id || question.id || idx}
                      onClick={() => setSelectedReviewQuestionIndex(idx)}
                      className={`overflow-hidden rounded-3xl border bg-surface shadow-xs transition-all ${
                        isSelected
                          ? 'border-primary/50 ring-2 ring-primary/15'
                          : 'border-border/80'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-surface-subtle/45 px-5 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg border border-border/80 bg-card px-2.5 py-0.5 text-xs font-extrabold text-text-primary">
                            {isVi ? 'Câu' : 'Q'} {qNum}
                          </span>
                          {question.exercise_type && (
                            <span className="inline-flex items-center gap-1 rounded-lg border border-border/80 bg-card px-2 py-0.5 text-[11px] font-bold text-text-secondary">
                              <Tag size={11} />
                              <span>
                                {formatReadingSkillLabel(question.exercise_type, isVi)}
                              </span>
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              resolution.isCorrect
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            }`}
                          >
                            {resolution.isCorrect ? (
                              <CheckCircle2 size={12} />
                            ) : (
                              <XCircle size={12} />
                            )}
                            <span>
                              {resolution.isCorrect
                                ? (isVi ? 'Đúng' : 'Correct')
                                : (isVi ? 'Chưa đúng' : 'Incorrect')}
                            </span>
                          </span>
                          {hasExplanationDetail && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                toggleExpandQuestion(idx)
                              }}
                              aria-label={
                                isExpanded
                                  ? (isVi ? 'Thu gọn giải thích' : 'Hide explanation')
                                  : (isVi ? 'Xem giải thích' : 'Show explanation')
                              }
                              className="rounded-lg p-1 text-text-secondary transition hover:bg-card hover:text-text-primary cursor-pointer"
                            >
                              {isExpanded ? (
                                <ChevronUp size={16} />
                              ) : (
                                <ChevronDown size={16} />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="space-y-3.5 p-5">
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="text-sm font-extrabold leading-snug text-text-primary sm:text-[15px]">
                            {qText}
                          </h4>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              speakText(qText, `rq_${idx}`)
                            }}
                            className="shrink-0 rounded-xl border border-border/80 bg-surface-subtle/60 p-2 text-text-secondary transition hover:border-primary/40 hover:text-primary cursor-pointer"
                            title={
                              isVi
                                ? 'Nghe phát âm câu hỏi'
                                : 'Listen to question pronunciation'
                            }
                          >
                            <Volume2
                              size={15}
                              className={
                                playingKey === `rq_${idx}`
                                  ? 'animate-pulse text-primary'
                                  : ''
                              }
                            />
                          </button>
                        </div>

                        {opts.length > 0 ? (
                          <div className="space-y-2">
                            {opts.map((opt) => {
                              const isCorrect = opt.key === resolution.correctAnswer
                              const isUserChoice = resolution.userAnswer === opt.key

                              return (
                                <div
                                  key={opt.key}
                                  className={`flex items-center justify-between gap-2 rounded-2xl border p-2.5 px-3 text-xs sm:text-[13px] ${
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
                        ) : (
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className="rounded-2xl border border-rose-200/80 bg-rose-50/55 px-3.5 py-2.5 dark:border-rose-900/50 dark:bg-rose-950/25">
                              <span className="block text-[10.5px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                                {isVi ? 'Đáp án của bạn' : 'Your Answer'}
                              </span>
                              <p className="mt-1 text-xs font-semibold text-rose-800 dark:text-rose-200">
                                {resolveOptionLabel(resolution.userAnswer, question, isVi)}
                              </p>
                            </div>
                            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/55 px-3.5 py-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/25">
                              <span className="block text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                {isVi ? 'Đáp án đúng' : 'Correct Answer'}
                              </span>
                              <p className="mt-1 text-xs font-extrabold text-emerald-800 dark:text-emerald-200">
                                {resolveOptionLabel(resolution.correctAnswer, question, isVi)}
                              </p>
                            </div>
                          </div>
                        )}

                        {hasExplanationDetail && !isExpanded && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              toggleExpandQuestion(idx)
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline cursor-pointer"
                          >
                            <BookOpen size={13} />
                            <span>
                              {isVi ? 'Xem giải thích chi tiết' : 'Show explanation'}
                            </span>
                          </button>
                        )}

                        {hasExplanationDetail && isExpanded && (
                          <div className="space-y-3 pt-1">
                            {aiPendingForItem && (
                              <div className="flex items-center gap-2 rounded-2xl border border-border/80 bg-surface-subtle/50 px-4 py-2.5 text-xs font-semibold text-text-secondary">
                                <Loader2 size={14} className="animate-spin shrink-0 text-primary" />
                                <span>
                                  {isVi
                                    ? 'AI đang phân tích chi tiết câu hỏi này...'
                                    : 'AI is generating detailed analysis for this question...'}
                                </span>
                              </div>
                            )}

                            {(primaryWhyCorrect ||
                              whyWrongText ||
                              trapText ||
                              studyFocusText ||
                              studyTopic) && (
                              <div className="overflow-hidden rounded-2xl border border-border/80 bg-surface-subtle/45 divide-y divide-border/70">
                                {primaryWhyCorrect && (
                                  <div className="space-y-1.5 p-4">
                                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-primary">
                                      <BookOpen size={14} />
                                      <span>
                                        {isVi ? 'Giải thích chi tiết' : 'Detailed Explanation'}
                                      </span>
                                    </div>
                                    <p className="text-xs leading-relaxed text-text-secondary sm:text-[13.5px]">
                                      {primaryWhyCorrect}
                                    </p>
                                  </div>
                                )}

                                {(whyWrongText || trapText) && (
                                  <div className="space-y-2 p-4">
                                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-text-primary">
                                      <AlertTriangle size={14} className="text-amber-600 dark:text-amber-400" />
                                      <span>
                                        {isVi ? 'Vì sao chọn nhầm & Bẫy đề thi' : 'Why Wrong & Exam Trap'}
                                      </span>
                                    </div>
                                    {whyWrongText && (
                                      <p className="text-xs leading-relaxed text-text-secondary sm:text-[13.5px]">
                                        <strong className="text-text-primary">
                                          {isVi ? 'Lựa chọn của bạn: ' : 'Your selection: '}
                                        </strong>
                                        {whyWrongText}
                                      </p>
                                    )}
                                    {trapText && (
                                      <p className="text-xs leading-relaxed text-text-secondary sm:text-[13.5px]">
                                        <strong className="text-text-primary">
                                          {isVi ? 'Bẫy đề bài: ' : 'Exam trap: '}
                                        </strong>
                                        {trapText}
                                      </p>
                                    )}
                                  </div>
                                )}

                                {(studyFocusText || studyTopic) && (
                                  <div className="space-y-2 p-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="flex items-center gap-1.5 text-xs font-extrabold text-text-primary">
                                        <Sparkles size={14} className="text-primary" />
                                        <span>
                                          {isVi ? 'Trọng tâm ôn luyện' : 'Study Focus'}
                                        </span>
                                      </span>
                                      {studyTopic && (
                                        <span className="rounded-lg border border-border/80 bg-card px-2.5 py-0.5 text-[11px] font-bold text-text-secondary">
                                          {studyTopic}
                                        </span>
                                      )}
                                    </div>
                                    {studyFocusText && (
                                      <p className="text-xs leading-relaxed text-text-secondary sm:text-[13.5px]">
                                        {studyFocusText}
                                      </p>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  )
                })}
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

      <UpgradeModal
        open={upgradeModalOpen}
        onOpenChange={setUpgradeModalOpen}
      />
    </main>
  )
}
