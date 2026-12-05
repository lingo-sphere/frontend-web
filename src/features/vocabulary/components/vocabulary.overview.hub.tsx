// Khối tổng quan trang học từ vựng gồm Hero SRS, thẻ mục tiêu ngày, phân bố trạng thái ghi nhớ và sổ ôn từ sai.
'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookOpen,
  Brain,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  HelpCircle,
  Layers3,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react'
import { Button } from '@/components/button'

export interface VocabularyMasteryStats {
  newLearnedCount: number
  learningCount: number
  dueCount: number
  masteredCount: number
  totalWords: number
  totalLearned: number
  totalReviews: number
  reviewAccuracy: number | null
  wordsReviewedToday: number
  activeStudySeconds: number
}

export interface VocabularyWrongWordsSummary {
  total: number
  quotaUsed: number
  maxQuota: number
}

interface VocabularyOverviewHubProps {
  eyebrow: string
  isVietnamese: boolean
  masteryStats: VocabularyMasteryStats
  dailyGoal: number
  onChangeDailyGoal: (goal: number) => void
  completedToday: number
  savedCount: number
  wrongWordsSummary: VocabularyWrongWordsSummary
  onStartDueReview: () => void
  onStartLearning: () => void
  onOpenNotebook: () => void
  onViewWrongWords: () => void
  onStartWrongWordsReview: () => void
}

export function VocabularyOverviewHub({
  eyebrow,
  isVietnamese,
  masteryStats,
  dailyGoal,
  onChangeDailyGoal,
  completedToday,
  savedCount,
  wrongWordsSummary,
  onStartDueReview,
  onStartLearning,
  onOpenNotebook,
  onViewWrongWords,
  onStartWrongWordsReview,
}: VocabularyOverviewHubProps) {
  const [isEditingGoal, setIsEditingGoal] = useState(false)
  const goalPopoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isEditingGoal) return
    const handlePointerDown = (event: MouseEvent) => {
      if (
        goalPopoverRef.current &&
        !goalPopoverRef.current.contains(event.target as Node)
      ) {
        setIsEditingGoal(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsEditingGoal(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isEditingGoal])

  const isGoalReached = completedToday >= dailyGoal
  const overflowWords = Math.max(0, completedToday - dailyGoal)
  const goalPercent = Math.min(Math.round((completedToday / Math.max(dailyGoal, 1)) * 100), 100)

  const ringRadius = 40
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringDashoffset = ringCircumference - (goalPercent / 100) * ringCircumference

  const activeStudySeconds = masteryStats.activeStudySeconds || 0
  const activeStudyMinutes = Math.floor(activeStudySeconds / 60)
  const activeStudyDisplay =
    activeStudyMinutes > 0
      ? `${activeStudyMinutes} ${isVietnamese ? 'phút' : 'mins'}`
      : activeStudySeconds > 0
        ? `${activeStudySeconds}s`
        : isVietnamese
          ? '0 phút'
          : '0 min'

  const accuracyDisplay =
    masteryStats.totalReviews > 0
      ? masteryStats.reviewAccuracy === null
        ? '—'
        : `${masteryStats.reviewAccuracy}%`
      : '—'

  const totalStageCount =
    masteryStats.newLearnedCount +
    masteryStats.learningCount +
    masteryStats.masteredCount
  const denominator = Math.max(totalStageCount, 1)

  const srsStages = [
    {
      key: 'new',
      label: isVietnamese ? 'Mới học' : 'New',
      sub: isVietnamese ? 'Vừa nạp' : 'Initial',
      count: masteryStats.newLearnedCount,
      percent: totalStageCount > 0 ? Math.round((masteryStats.newLearnedCount / denominator) * 100) : 0,
      dotClass: 'bg-sky-500',
      barClass: 'bg-sky-500',
      textClass: 'text-sky-600 dark:text-sky-400',
      pillClass: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
    },
    {
      key: 'learning',
      label: isVietnamese ? 'Đang nhớ' : 'Learning',
      sub: isVietnamese ? 'Củng cố' : 'Interval 1-3',
      count: masteryStats.learningCount,
      percent: totalStageCount > 0 ? Math.round((masteryStats.learningCount / denominator) * 100) : 0,
      dotClass: 'bg-indigo-600 dark:bg-indigo-500',
      barClass: 'bg-indigo-600 dark:bg-indigo-500',
      textClass: 'text-indigo-600 dark:text-indigo-400',
      pillClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300',
    },
    {
      key: 'mastered',
      label: isVietnamese ? 'Thành thạo' : 'Mastered',
      sub: isVietnamese ? 'Dài hạn' : 'Long-term',
      count: masteryStats.masteredCount,
      percent: totalStageCount > 0 ? Math.round((masteryStats.masteredCount / denominator) * 100) : 0,
      dotClass: 'bg-emerald-500',
      barClass: 'bg-emerald-500',
      textClass: 'text-emerald-600 dark:text-emerald-400',
      pillClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
    },
  ]

  const primaryLearnLabel =
    completedToday > 0 && !isGoalReached
      ? isVietnamese
        ? `Tiếp tục học (còn ${dailyGoal - completedToday} từ)`
        : `Continue (${dailyGoal - completedToday} left)`
      : isGoalReached
        ? isVietnamese
          ? 'Học thêm từ mới'
          : 'Learn More Words'
        : isVietnamese
          ? 'Bắt đầu học ngay'
          : 'Start Learning'

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#19209e] via-[#2b35ce] to-[#4f46e5] p-5 text-white shadow-lg shadow-indigo-950/15 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-sky-400/20 blur-3xl"
        />

        <div className="relative z-10 flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
          <div className="flex items-start gap-4 sm:items-center">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 p-1.5 shadow-inner ring-1 ring-white/25 backdrop-blur-md sm:h-16 sm:w-16">
              <Image
                unoptimized
                width={56}
                height={56}
                src="/assets/capybara-mascot.png"
                alt="LingoSphere Mascot"
                className="h-full w-full object-contain"
              />
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-indigo-100 backdrop-blur-xs">
                  <Sparkles size={11} className="text-amber-300" />
                  <span>{eyebrow}</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-black/20 px-2.5 py-0.5 text-[10.5px] font-bold text-indigo-100">
                  <Layers3 size={11} />
                  <span>
                    {masteryStats.totalWords}{' '}
                    {isVietnamese ? 'từ trong kho' : 'words in vault'}
                  </span>
                </span>
              </div>

              <h1 className="text-xl font-black tracking-tight text-white sm:text-2xl">
                {isVietnamese ? 'Học từ vựng tiếng Anh' : 'Learn English Vocabulary'}
              </h1>
              <p className="text-xs text-indigo-100/90 sm:text-sm">
                {isVietnamese
                  ? 'Làm chủ từ vựng bền vững với hệ thống nhắc lại ngắt quãng Spaced Repetition (SRS)'
                  : "Master English vocabulary with LingoSphere's Spaced Repetition System"}
              </p>
            </div>
          </div>

          {masteryStats.dueCount > 0 ? (
            <div className="flex flex-col gap-3 rounded-2xl border border-white/20 bg-white/12 p-4 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between xl:min-w-[420px]">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500 text-white shadow-md shadow-rose-950/30">
                  <Calendar size={18} />
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-rose-300" />
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-100">
                      {isVietnamese ? 'Nhắc ôn SRS hôm nay' : 'SRS Review Due'}
                    </span>
                  </div>
                  <p className="text-sm font-extrabold text-white">
                    {isVietnamese
                      ? `${masteryStats.dueCount} từ vựng đến hạn ôn tập`
                      : `${masteryStats.dueCount} words due for review`}
                  </p>
                  <p className="text-[11px] text-indigo-100/85">
                    {isVietnamese
                      ? 'Ôn đúng lịch giúp chuyển từ vựng vào trí nhớ dài hạn'
                      : 'Review on schedule to lock words into long-term memory'}
                  </p>
                </div>
              </div>

              <Button
                size="sm"
                className="shrink-0 gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-rose-600 shadow-md transition hover:bg-rose-50 cursor-pointer"
                onClick={onStartDueReview}
              >
                <RotateCcw size={14} />
                <span>
                  {isVietnamese
                    ? `Ôn tập ngay (${masteryStats.dueCount})`
                    : `Review (${masteryStats.dueCount})`}
                </span>
                <ArrowRight size={14} />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border border-white/20 bg-white/12 px-4 py-3 backdrop-blur-md">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-200">
                <CheckCircle2 size={18} />
              </div>
              <div>
                <p className="text-xs font-extrabold text-white">
                  {isVietnamese ? 'Đã hoàn thành lịch ôn SRS' : 'All SRS reviews caught up'}
                </p>
                <p className="text-[11px] text-indigo-100/85">
                  {isVietnamese
                    ? 'Không có từ nào quá hạn ôn hôm nay'
                    : 'No overdue vocabulary items today'}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-3xl border border-border/80 bg-surface p-5 shadow-xs sm:p-6 lg:col-span-6">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Target size={20} />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-text-primary">
                    {isVietnamese ? 'Mục tiêu học hôm nay' : "Today's Learning Goal"}
                  </h2>
                  <p className="text-xs text-text-tertiary">
                    {isVietnamese ? 'Kế hoạch rèn luyện hàng ngày' : 'Daily spaced practice plan'}
                  </p>
                </div>
              </div>

              <div ref={goalPopoverRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsEditingGoal((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-3 py-1.5 text-xs font-bold text-text-secondary transition hover:border-primary/40 hover:text-primary cursor-pointer"
                >
                  <Sliders size={13} className="text-primary" />
                  <span>
                    {isVietnamese ? `Mục tiêu: ${dailyGoal} từ` : `Goal: ${dailyGoal} words`}
                  </span>
                </button>

                {isEditingGoal && (
                  <div className="absolute right-0 top-10 z-20 w-60 rounded-2xl border border-border bg-surface p-3.5 shadow-xl">
                    <div className="mb-2.5 flex items-center justify-between">
                      <span className="text-xs font-bold text-text-primary">
                        {isVietnamese ? 'Chọn mục tiêu / ngày' : 'Select Daily Goal'}
                      </span>
                      <span className="text-[10px] font-semibold text-text-tertiary">
                        {isVietnamese ? 'Tối đa 20 từ' : 'Max 20 words'}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[5, 10, 15, 20].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => {
                            onChangeDailyGoal(num)
                            setIsEditingGoal(false)
                          }}
                          className={`rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
                            dailyGoal === num
                              ? 'bg-primary text-white shadow-sm ring-2 ring-primary/30'
                              : 'bg-surface-subtle text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                          }`}
                        >
                          {num}
                        </button>
                      ))}
                    </div>
                    <p className="mt-2.5 text-[11px] text-text-tertiary">
                      {isVietnamese
                        ? 'Bạn có thể học vượt chỉ tiêu bất kỳ lúc nào.'
                        : 'You can exceed your daily goal anytime.'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row">
              <div className="relative flex h-[108px] w-[108px] shrink-0 items-center justify-center rounded-2xl border border-border/75 bg-surface-subtle/60 p-2">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                  <circle
                    cx="50"
                    cy="50"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-border/70"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={ringRadius}
                    fill="none"
                    stroke={isGoalReached ? '#10b981' : '#4f46e5'}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringDashoffset}
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-lg font-black leading-none text-text-primary tabular-nums">
                    {completedToday}/{dailyGoal}
                  </span>
                  <span className="mt-1 text-[10px] font-bold text-text-tertiary">
                    {goalPercent}%
                  </span>
                </div>
              </div>

              <div className="grid w-full flex-1 grid-cols-3 gap-2.5">
                <div className="flex flex-col justify-between rounded-2xl border border-border/75 bg-surface-subtle/50 p-3">
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-text-secondary">
                    <BookOpen size={12} className="shrink-0 text-primary" />
                    <span>{isVietnamese ? 'Hôm nay' : 'Today'}</span>
                  </span>
                  <span className="my-1 text-xl font-black text-primary tabular-nums">
                    {completedToday}
                  </span>
                  <span className="text-[10.5px] font-medium text-text-tertiary">
                    {masteryStats.newLearnedCount} {isVietnamese ? 'mới' : 'new'} ·{' '}
                    {Math.max(0, completedToday - masteryStats.newLearnedCount)}{' '}
                    {isVietnamese ? 'ôn' : 'rev'}
                  </span>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-border/75 bg-surface-subtle/50 p-3">
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-text-secondary">
                    <Check size={12} className="shrink-0 text-emerald-500" />
                    <span>{isVietnamese ? 'Chính xác' : 'Accuracy'}</span>
                  </span>
                  <span className="my-1 text-xl font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
                    {accuracyDisplay}
                  </span>
                  <span className="text-[10.5px] font-medium text-text-tertiary">
                    {isVietnamese ? 'Chất lượng nhớ' : 'Retention rate'}
                  </span>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-border/75 bg-surface-subtle/50 p-3">
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-text-secondary">
                    <Clock size={12} className="shrink-0 text-amber-500" />
                    <span>{isVietnamese ? 'Thời gian' : 'Time'}</span>
                    <span
                      title={
                        isVietnamese
                          ? 'Tổng thời gian bạn thực sự tương tác và ôn luyện trong các phiên Flashcard hôm nay'
                          : 'Actual active study time spent reviewing flashcards today'
                      }
                      className="cursor-help text-text-tertiary hover:text-text-primary"
                    >
                      <HelpCircle size={11} />
                    </span>
                  </span>
                  <span className="my-1 text-xl font-black text-text-primary tabular-nums">
                    {activeStudyDisplay}
                  </span>
                  <span className="text-[10.5px] font-medium text-text-tertiary">
                    {isVietnamese ? 'Thực tế' : 'Active'}
                  </span>
                </div>
              </div>
            </div>

            {isGoalReached && (
              <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2 text-xs font-bold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/35 dark:text-emerald-300">
                <Trophy size={15} className="shrink-0" />
                <span>
                  {isVietnamese
                    ? overflowWords > 0
                      ? `Xuất sắc! Bạn đã hoàn thành mục tiêu và vượt thêm +${overflowWords} từ hôm nay.`
                      : 'Xuất sắc! Bạn đã đạt mục tiêu hôm nay và có thể học tiếp không giới hạn.'
                    : 'Awesome! You achieved today’s goal and can keep going!'}
                </span>
              </div>
            )}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 border-t border-border/70 pt-4 sm:grid-cols-2">
            <Button
              className="gap-2 rounded-xl bg-gradient-to-r from-[#2b35ce] to-[#4f46e5] font-bold text-white shadow-md shadow-indigo-600/20 hover:from-[#1e25b8] hover:to-[#4338ca] cursor-pointer"
              onClick={onStartLearning}
            >
              <Play size={14} fill="currentColor" />
              <span>{primaryLearnLabel}</span>
            </Button>
            <Button
              variant="outline"
              className="gap-2 rounded-xl border-border bg-surface font-semibold text-text-primary hover:bg-surface-hover cursor-pointer"
              onClick={onOpenNotebook}
            >
              <Bookmark size={14} className="text-primary" />
              <span>
                {isVietnamese ? `Sổ tay đã lưu (${savedCount})` : `Notebook (${savedCount})`}
              </span>
            </Button>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-border/80 bg-surface p-5 shadow-xs sm:p-6 lg:col-span-6">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <Brain size={20} />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-text-primary">
                    {isVietnamese ? 'Kho từ vựng & Trạng thái SRS' : 'Vocabulary Vault & Retention'}
                  </h2>
                  <p className="text-xs text-text-tertiary">
                    {isVietnamese ? 'Phân bố độ bền trí nhớ theo 3 giai đoạn' : 'Memory retention across 3 stages'}
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-xl border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-extrabold text-primary tabular-nums">
                <Layers3 size={13} />
                <span>
                  {masteryStats.totalWords} {isVietnamese ? 'từ' : 'words'}
                </span>
              </span>
            </div>

            <div className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-text-secondary">
                    {isVietnamese ? 'Tỷ lệ phân bố trí nhớ' : 'Retention breakdown'}
                  </span>
                  <span className="font-semibold text-text-tertiary">
                    {isVietnamese ? '3 giai đoạn ghi nhớ' : '3 Memory Stages'}
                  </span>
                </div>

                <div className="flex h-3.5 w-full overflow-hidden rounded-full border border-border/60 bg-surface-subtle p-0.5 gap-0.5">
                  {totalStageCount > 0 ? (
                    srsStages.map((stage) =>
                      stage.count > 0 ? (
                        <div
                          key={stage.key}
                          style={{ width: `${(stage.count / denominator) * 100}%` }}
                          className={`h-full rounded-full transition-all duration-700 ${stage.barClass}`}
                          title={`${stage.label}: ${stage.count} (${stage.percent}%)`}
                        />
                      ) : null
                    )
                  ) : (
                    <div className="h-full w-full rounded-full bg-border/40" />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {srsStages.map((stage) => (
                  <div
                    key={stage.key}
                    className="flex flex-col justify-between rounded-2xl border border-border/75 bg-surface-subtle/45 p-3.5 transition hover:border-primary/35 hover:bg-surface-subtle/80"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className={`h-2.5 w-2.5 rounded-full ${stage.dotClass}`} />
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${stage.pillClass}`}
                      >
                        {stage.percent}%
                      </span>
                    </div>

                    <div className="my-2.5">
                      <span className={`block text-2xl font-black leading-none tabular-nums ${stage.textClass}`}>
                        {stage.count}
                      </span>
                      <span className="mt-1.5 block text-xs font-bold text-text-primary">
                        {stage.label}
                      </span>
                      <span className="block text-[10.5px] text-text-tertiary">
                        {stage.sub}
                      </span>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-border/60">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${stage.barClass}`}
                        style={{ width: `${stage.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/70 bg-surface-subtle/60 px-4 py-3 text-xs text-text-secondary">
            <span className="flex items-center gap-1.5 font-medium">
              <RotateCcw size={14} className="text-primary" />
              <span>
                {isVietnamese ? 'Tổng lượt ôn tập tích lũy:' : 'Total reviews completed:'}
              </span>
              <strong className="font-extrabold text-text-primary tabular-nums">
                {masteryStats.totalReviews}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-text-tertiary border border-border/60">
              {isVietnamese ? 'SRS chu kỳ tự động' : 'Auto-spaced cycle'}
            </span>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden rounded-3xl border border-border/80 border-l-4 border-l-amber-500 bg-surface p-5 shadow-xs sm:px-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/12 text-amber-600 dark:text-amber-400">
              <AlertTriangle size={20} />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  <Sparkles size={12} />
                  <span>
                    {isVietnamese
                      ? 'Củng cố kiến thức & Phục hồi lỗi sai'
                      : 'Retention Recovery Vault'}
                  </span>
                </span>
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300 tabular-nums">
                  {wrongWordsSummary.total} / {wrongWordsSummary.maxQuota}{' '}
                  {isVietnamese ? 'từ đang lưu' : 'words'}
                </span>
              </div>

              <h3 className="text-base font-extrabold text-text-primary">
                {isVietnamese
                  ? `Sổ ôn lại từ sai (${wrongWordsSummary.total} từ cần củng cố)`
                  : `Wrong Words Collection (${wrongWordsSummary.total} words to review)`}
              </h3>
              <p className="max-w-3xl text-xs leading-relaxed text-text-secondary sm:text-[13px]">
                {wrongWordsSummary.total > 0
                  ? isVietnamese
                    ? 'Hệ thống tự động gom các từ bạn từng trả lời sai hoặc gặp lỗi chính tả. Luyện tập đúng liên tiếp 2 lần để phục hồi hoàn toàn từ vựng.'
                    : 'Words you missed or misspelled are stored here. Get 2 consecutive correct answers in review sessions to graduate them.'
                  : isVietnamese
                    ? 'Bạn đang làm rất tốt! Chưa có từ sai nào cần củng cố. Khi gặp từ khó, hệ thống sẽ tự động lưu vào đây.'
                    : 'Great job! You have no wrong words needing review. New mistakes will automatically be collected here.'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5 self-end md:self-center">
            <Button
              variant="outline"
              className="gap-2 rounded-xl border-border bg-surface px-4 text-xs font-bold text-text-primary hover:bg-surface-hover cursor-pointer"
              onClick={onViewWrongWords}
            >
              <BookOpen size={14} className="text-amber-600 dark:text-amber-400" />
              <span>{isVietnamese ? 'Xem danh sách từ sai' : 'View Collection'}</span>
            </Button>

            {wrongWordsSummary.total > 0 && (
              <Button
                className="gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 text-xs font-extrabold text-white shadow-md shadow-amber-500/20 hover:from-amber-600 hover:to-orange-600 cursor-pointer"
                onClick={onStartWrongWordsReview}
              >
                <Play size={14} fill="currentColor" />
                <span>{isVietnamese ? 'Bắt đầu ôn từ sai' : 'Start Review'}</span>
                <ArrowRight size={14} />
              </Button>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
