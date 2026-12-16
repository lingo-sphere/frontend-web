// Trang chi tiết kết quả bài kiểm tra và phân tích lời giải từng câu hỏi của học viên.
'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  ChevronDown,
  FilterX,
  Headphones,
  Loader2,
  Mic,
  PenTool,
  RotateCcw,
  Sparkles,
  Trophy,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/button'
import { ToeicEstimateCard } from '@/components/toeic.estimate'
import { CustomAudioPlayer } from '@/components/custom.audio.player'
import { useLanguage } from '@/hooks/use.language'
import { useNavigate } from '@/lib/navigation'
import { SkillEvaluationFeedback } from '@/features/practice/components/skill.evaluation.feedback'
import { AttemptDetailHero } from '@/features/toeic/components/attempt.detail.hero'
import { AttemptSummaryCard } from '@/features/toeic/components/attempt.summary.card'
import { AttemptSkillFeedbackSection } from '@/features/toeic/components/attempt.skill.feedback.section'
import {
  AttemptAnswerFilterBar,
  AttemptQuestionNavigator,
  type AnswerCounts,
  type QuestionNavItem,
} from '@/features/toeic/components/attempt.question.navigator'
import {
  CourseQuestionCard,
  ToeicQuestionCard,
} from '@/features/toeic/components/attempt.question.item'
import { useExamAttemptDetail } from '@/features/toeic/hooks/use.exam.attempt.detail'
import { CourseAttemptExtras } from '@/features/courses/components/course.attempt.extras'

interface CourseSkillVisual {
  labelVi: string
  labelEn: string
  subVi: string
  subEn: string
  icon: LucideIcon
  cardClass: string
  orbClass: string
  stripClass: string
  iconBoxClass: string
  scoreTextClass: string
  badgeClass: string
  trackClass: string
  barClass: string
}

const COURSE_SKILL_VISUALS: Record<string, CourseSkillVisual> = {
  LISTENING: {
    labelVi: 'Kỹ năng Nghe (Listening)',
    labelEn: 'Listening',
    subVi: 'Thang điểm nội bộ 100',
    subEn: 'Internal 100-point scale',
    icon: Headphones,
    cardClass:
      'border-indigo-200/80 bg-gradient-to-br from-indigo-50/70 via-card to-card hover:border-indigo-300 dark:border-indigo-800/50 dark:from-indigo-950/30',
    orbClass: 'bg-indigo-400/15',
    stripClass: 'bg-indigo-500',
    iconBoxClass:
      'border-indigo-200/70 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400',
    scoreTextClass: 'text-indigo-700 dark:text-indigo-300',
    badgeClass:
      'border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/70 dark:text-indigo-300',
    trackClass: 'bg-indigo-100/90 dark:bg-indigo-950/70',
    barClass: 'from-[#232DC4] to-[#6366f1]',
  },
  READING: {
    labelVi: 'Kỹ năng Đọc (Reading)',
    labelEn: 'Reading',
    subVi: 'Thang điểm nội bộ 100',
    subEn: 'Internal 100-point scale',
    icon: BookOpen,
    cardClass:
      'border-sky-200/80 bg-gradient-to-br from-sky-50/70 via-card to-card hover:border-sky-300 dark:border-sky-800/50 dark:from-sky-950/30',
    orbClass: 'bg-sky-400/15',
    stripClass: 'bg-sky-500',
    iconBoxClass:
      'border-sky-200/70 bg-sky-50 text-sky-600 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-400',
    scoreTextClass: 'text-sky-700 dark:text-sky-300',
    badgeClass:
      'border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/70 dark:text-sky-300',
    trackClass: 'bg-sky-100/90 dark:bg-sky-950/70',
    barClass: 'from-sky-500 to-blue-600',
  },
  SPEAKING: {
    labelVi: 'Kỹ năng Nói (Speaking)',
    labelEn: 'Speaking',
    subVi: 'Đánh giá phát âm & phản xạ AI',
    subEn: 'AI pronunciation & fluency check',
    icon: Mic,
    cardClass:
      'border-amber-200/80 bg-gradient-to-br from-amber-50/70 via-card to-card hover:border-amber-300 dark:border-amber-800/50 dark:from-amber-950/30',
    orbClass: 'bg-amber-400/15',
    stripClass: 'bg-amber-500',
    iconBoxClass:
      'border-amber-200/70 bg-amber-50 text-amber-600 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-400',
    scoreTextClass: 'text-amber-700 dark:text-amber-300',
    badgeClass:
      'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/70 dark:text-amber-300',
    trackClass: 'bg-amber-100/90 dark:bg-amber-950/70',
    barClass: 'from-amber-500 to-orange-500',
  },
  WRITING: {
    labelVi: 'Kỹ năng Viết (Writing)',
    labelEn: 'Writing',
    subVi: 'Đánh giá ngữ pháp & diễn đạt',
    subEn: 'Grammar & expression scoring',
    icon: PenTool,
    cardClass:
      'border-purple-200/80 bg-gradient-to-br from-purple-50/70 via-card to-card hover:border-purple-300 dark:border-purple-800/50 dark:from-purple-950/30',
    orbClass: 'bg-purple-400/15',
    stripClass: 'bg-purple-500',
    iconBoxClass:
      'border-purple-200/70 bg-purple-50 text-purple-600 dark:border-purple-800/60 dark:bg-purple-950/60 dark:text-purple-400',
    scoreTextClass: 'text-purple-700 dark:text-purple-300',
    badgeClass:
      'border-purple-200/80 bg-purple-50 text-purple-700 dark:border-purple-800/60 dark:bg-purple-950/70 dark:text-purple-300',
    trackClass: 'bg-purple-100/90 dark:bg-purple-950/70',
    barClass: 'from-purple-500 to-fuchsia-600',
  },
}

function getCourseSkillVisual(skill: string): CourseSkillVisual {
  const normalized = skill.trim().toUpperCase()
  return COURSE_SKILL_VISUALS[normalized] ?? COURSE_SKILL_VISUALS.LISTENING
}

function AttemptQuestionsSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="space-y-4 rounded-[24px] border border-border/80 bg-card p-5 animate-pulse"
        >
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <div className="h-7 w-16 rounded-lg bg-surface-subtle" />
              <div className="h-6 w-24 rounded-full bg-surface-subtle" />
            </div>
            <div className="h-6 w-20 rounded-md bg-surface-subtle" />
          </div>
          <div className="h-4 w-3/4 rounded bg-surface-subtle" />
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            <div className="h-12 rounded-xl bg-surface-subtle" />
            <div className="h-12 rounded-xl bg-surface-subtle" />
            <div className="h-12 rounded-xl bg-surface-subtle" />
            <div className="h-12 rounded-xl bg-surface-subtle" />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function ExamAttemptDetailPage() {
  const { isVietnamese: isVi } = useLanguage()
  const navigate = useNavigate()
  const {
    courseSkillScores,
    courseToeicEstimate,
    courseSkillSubmissions,
    isLoading,
    detailData,
    courseQuestions,
    filteredCourseQuestions,
    filterAnswerStatus,
    setFilterAnswerStatus,
    filteredToeicAnswers,
    title,
    scoreDisplay,
    totalQ,
    correctQ,
    isPassed,
    isPending,
    submittedAt,
    durationSeconds,
    formatDuration,
    formatDateTime,
    isCourseTest,
    isProfilePlacement,
    courseId,
    testType,
    moduleId,
  } = useExamAttemptDetail()

  const { navItems, answerCounts } = useMemo<{
    navItems: QuestionNavItem[]
    answerCounts: AnswerCounts
  }>(() => {
    if (isCourseTest && courseQuestions.length > 0) {
      let correct = 0
      let incorrect = 0
      let skipped = 0

      const items: QuestionNavItem[] = courseQuestions.map((q) => {
        const isAnswered =
          (q.selected_index !== undefined && q.selected_index >= 0) ||
          Boolean(q.selected_option)
        if (q.is_correct === true) {
          correct += 1
          return { questionNumber: q.question_number, status: 'CORRECT' }
        }
        if (!isAnswered) {
          skipped += 1
          return { questionNumber: q.question_number, status: 'SKIPPED' }
        }
        incorrect += 1
        return { questionNumber: q.question_number, status: 'INCORRECT' }
      })

      return {
        navItems: items,
        answerCounts: {
          all: courseQuestions.length,
          correct,
          incorrect,
          skipped,
        },
      }
    }

    const answers = detailData?.answers ?? []
    let correct = 0
    let incorrect = 0
    let skipped = 0

    const items: QuestionNavItem[] = answers.map((ans) => {
      if (ans.is_correct) {
        correct += 1
        return { questionNumber: ans.question_number, status: 'CORRECT' }
      }
      if (ans.is_skipped || !ans.selected_option) {
        skipped += 1
        return { questionNumber: ans.question_number, status: 'SKIPPED' }
      }
      incorrect += 1
      return { questionNumber: ans.question_number, status: 'INCORRECT' }
    })

    return {
      navItems: items,
      answerCounts: {
        all: answers.length,
        correct,
        incorrect,
        skipped,
      },
    }
  }, [isCourseTest, courseQuestions, detailData?.answers])

  const handleRetry = () => {
    if (isCourseTest && courseId) {
      navigate(
        `/course/${courseId}/exam?type=${testType}${moduleId ? `&chapterId=${moduleId}` : ''}&retry=true`,
      )
      return
    }
    navigate(
      detailData?.attempt?.exam_id
        ? `/toeic/exam/${detailData.attempt.exam_id}`
        : '/toeic/exam/placement_2skills',
    )
  }

  const [activeQuestionNumber, setActiveQuestionNumber] = useState<number | null>(null)

  const handleJumpToQuestion = (questionNumber: number) => {
    setActiveQuestionNumber(questionNumber)
    const scrollTarget = () => {
      const target = document.getElementById(`question-${questionNumber}`)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }

    if (filterAnswerStatus !== 'ALL') {
      setFilterAnswerStatus('ALL')
      requestAnimationFrame(() => requestAnimationFrame(scrollTarget))
      return
    }

    scrollTarget()
  }

  const hasCourseQuestions = isCourseTest && courseQuestions.length > 0
  const hasToeicAnswers =
    !isCourseTest &&
    !isProfilePlacement &&
    Boolean(detailData?.answers && detailData.answers.length > 0)
  const hasReviewableQuestions = hasCourseQuestions || hasToeicAnswers

  const shownQuestionCount = hasCourseQuestions
    ? filteredCourseQuestions.length
    : filteredToeicAnswers.length

  useEffect(() => {
    if (!hasReviewableQuestions || navItems.length === 0) return
    const elements = navItems
      .map((item) => document.getElementById(`question-${item.questionNumber}`))
      .filter((el): el is HTMLElement => Boolean(el))
    if (elements.length === 0) return

    const visibleMap = new Map<number, number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const num = Number(entry.target.id.replace('question-', ''))
          if (!Number.isFinite(num)) continue
          if (entry.isIntersecting) {
            visibleMap.set(num, entry.boundingClientRect.top)
          } else {
            visibleMap.delete(num)
          }
        }
        if (visibleMap.size > 0) {
          const topVisible = Array.from(visibleMap.entries()).sort(
            (a, b) => Math.abs(a[1] - 96) - Math.abs(b[1] - 96),
          )[0]
          if (topVisible) {
            setActiveQuestionNumber(topVisible[0])
          }
        }
      },
      { rootMargin: '-96px 0px -55% 0px', threshold: 0 },
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [hasReviewableQuestions, navItems, filterAnswerStatus])

  return (
    <main className="w-full space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <AttemptDetailHero
        isPending={isPending}
        title={title}
        isCourseTest={isCourseTest}
        isProfilePlacement={isProfilePlacement}
        isPassed={isPassed}
        hasMistakes={totalQ > correctQ}
        onBack={() => navigate('/exam-history')}
        onReviewMistakes={() => navigate('/practice/mistakes')}
        onRetry={handleRetry}
      />

      <AttemptSummaryCard
        isPending={isPending}
        scoreDisplay={scoreDisplay}
        isPassed={isPassed}
        correctQ={correctQ}
        totalQ={totalQ}
        durationSeconds={durationSeconds}
        submittedAt={submittedAt}
        formatDuration={formatDuration}
        formatDateTime={formatDateTime}
        listeningScore={detailData?.attempt?.listening_scaled_score}
        readingScore={detailData?.attempt?.reading_scaled_score}
        speakingScore={detailData?.attempt?.speaking_scaled_score}
        writingScore={detailData?.attempt?.writing_scaled_score}
        teacherFeedback={detailData?.attempt?.teacher_feedback}
        isScoreManuallyEdited={detailData?.attempt?.is_score_manually_edited}
      />

      {!isCourseTest && !isProfilePlacement && detailData?.answers && detailData.answers.length > 0 && (
        <AttemptSkillFeedbackSection
          answers={detailData.answers}
          onJumpToQuestion={handleJumpToQuestion}
        />
      )}

      {isCourseTest && isPending && (
        <section
          role="status"
          className="flex flex-col gap-3 rounded-[24px] border border-amber-200/90 bg-amber-50/75 p-4 text-amber-900 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-5 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-200"
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300/80 bg-amber-100/80 text-amber-700 dark:border-amber-700/60 dark:bg-amber-900/50 dark:text-amber-300">
              <Loader2 size={17} className="animate-spin" />
            </div>
            <div className="space-y-0.5">
              <h2 className="text-sm font-extrabold">
                {isVi
                  ? 'AI đang chấm điểm phần Nói & Viết'
                  : 'AI is grading your Speaking & Writing'}
              </h2>
              <p className="text-xs leading-relaxed text-amber-800/90 dark:text-amber-200/85">
                {isVi
                  ? 'Bài làm của bạn đã được lưu đầy đủ cả 4 kỹ năng. Điểm số và nhận xét chi tiết sẽ tự động cập nhật ngay tại trang này khi hoàn tất.'
                  : 'All 4 skills of your test have been saved. Scores and detailed feedback will update automatically on this page as grading completes.'}
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-amber-300/80 bg-white/80 px-3 py-1 text-[11px] font-extrabold text-amber-800 sm:self-center dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-300">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
            {isVi ? 'Tự động cập nhật' : 'Auto-updating'}
          </span>
        </section>
      )}

      {isCourseTest && <ToeicEstimateCard estimate={courseToeicEstimate} />}

      {isCourseTest && (Object.keys(courseSkillScores).length > 0 || courseSkillSubmissions.length > 0) && (() => {
        const skillEntries = Object.entries(courseSkillScores)
        const skillGridClass =
          skillEntries.length === 1
            ? 'grid-cols-1'
            : skillEntries.length === 2
              ? 'grid-cols-1 sm:grid-cols-2'
              : skillEntries.length === 3
                ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
        const skillCounts = courseSkillSubmissions.reduce<Record<string, number>>((acc, item) => {
          const k = String(item.skill || '').toUpperCase()
          acc[k] = (acc[k] || 0) + 1
          return acc
        }, {})
        const skillRunningIdx: Record<string, number> = {}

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
                      ? 'Kết quả 4 kỹ năng — điểm nội bộ khóa học'
                      : '4-Skill Results — Course Internal Scores'}
                  </h2>
                  <p className="text-[11.5px] font-medium text-text-tertiary">
                    {isVi
                      ? 'Điểm chi tiết từng kỹ năng được tổng hợp từ bài kiểm tra khóa học'
                      : 'Detailed skill breakdown aggregated from this course assessment'}
                  </p>
                </div>
              </div>
              {skillEntries.length > 0 && (
                <span className="inline-flex items-center rounded-full border border-indigo-200/80 bg-indigo-50 px-3 py-1 text-[11px] font-extrabold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/70 dark:text-indigo-300">
                  {skillEntries.length} {isVi ? 'kỹ năng' : 'skills'}
                </span>
              )}
            </div>

            {skillEntries.length > 0 && (
            <div className={`grid gap-4 ${skillGridClass}`}>
              {skillEntries.map(([skill, rawScore]) => {
                const visual = getCourseSkillVisual(skill)
                const SkillIcon = visual.icon
                const numericScore = Number.isFinite(Number(rawScore)) ? Math.round(Number(rawScore)) : 0
                const clampedPct = Math.max(0, Math.min(100, numericScore))
                const statusLabel =
                  clampedPct >= 80
                    ? (isVi ? 'Xuất sắc' : 'Excellent')
                    : clampedPct >= 60
                      ? (isVi ? 'Đạt chuẩn' : 'Passed')
                      : (isVi ? 'Cần cải thiện' : 'Needs focus')
                const statusToneClass =
                  clampedPct >= 80
                    ? 'border-emerald-200/90 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : clampedPct >= 60
                      ? visual.badgeClass
                      : 'border-amber-200/90 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300'

                return (
                  <div
                    key={skill}
                    className={`group relative overflow-hidden rounded-2xl border p-5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${visual.cardClass}`}
                  >
                    <div className={`absolute bottom-0 left-0 top-0 w-1 ${visual.stripClass}`} />
                    <div className={`pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full blur-2xl ${visual.orbClass}`} />

                    <div className="relative flex items-start justify-between gap-2.5 pl-1">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105 ${visual.iconBoxClass}`}>
                          <SkillIcon size={18} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-text-primary">
                            {isVi ? visual.labelVi : visual.labelEn}
                          </p>
                          <p className="truncate text-[11px] font-medium text-text-tertiary">
                            {isVi ? visual.subVi : visual.subEn}
                          </p>
                        </div>
                      </div>
                      <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10.5px] font-extrabold ${statusToneClass}`}>
                        {statusLabel}
                      </span>
                    </div>

                    <div className="relative mt-4 flex items-baseline justify-between gap-2 pl-1">
                      <div className="flex items-baseline gap-1.5 tabular-nums">
                        <span className={`text-3xl font-black tracking-tight ${visual.scoreTextClass}`}>
                          {numericScore}
                        </span>
                        <span className="text-xs font-bold text-text-tertiary">
                          / 100 {isVi ? 'điểm' : 'pts'}
                        </span>
                      </div>
                      <span className={`rounded-lg border px-2 py-0.5 text-xs font-extrabold tabular-nums ${visual.badgeClass}`}>
                        {clampedPct}%
                      </span>
                    </div>

                    <div className={`relative mt-3 ml-1 h-2 overflow-hidden rounded-full ${visual.trackClass}`}>
                      <div
                        className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${visual.barClass}`}
                        style={{ width: `${Math.max(clampedPct > 0 ? 4 : 0, clampedPct)}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
            )}

            {courseSkillSubmissions.length > 0 && (
              <div className="space-y-2.5 pt-1">
                {courseSkillSubmissions.map((submission) => {
                  const visual = getCourseSkillVisual(submission.skill)
                  const SkillIcon = visual.icon
                  const skillKey = String(submission.skill || '').toUpperCase()
                  skillRunningIdx[skillKey] = (skillRunningIdx[skillKey] || 0) + 1
                  const taskNumber =
                    typeof submission.task_index === 'number'
                      ? submission.task_index + 1
                      : skillRunningIdx[skillKey]
                  const showTaskNumber = (skillCounts[skillKey] || 0) > 1
                  const upperStatus = String(submission.status || '').toUpperCase()
                  const isGraded = ['AI_GRADED', 'TEACHER_REVIEWED'].includes(upperStatus)
                  const displayScore = submission.final_score ?? submission.ai_score ?? 0

                  return (
                    <details
                      key={submission._id}
                      className="group overflow-hidden rounded-2xl border border-border/80 bg-surface-subtle/40 transition-colors hover:border-indigo-200/80 dark:hover:border-indigo-800/60"
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-xs font-extrabold text-text-primary sm:text-sm [&::-webkit-details-marker]:hidden">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${visual.iconBoxClass}`}>
                            <SkillIcon size={15} />
                          </span>
                          <span className="truncate">
                            {isVi ? 'Nhận xét chi tiết' : 'Detailed Feedback'} —{' '}
                            {isVi ? visual.labelVi : visual.labelEn}
                            {showTaskNumber ? ` · ${isVi ? `Câu ${taskNumber}` : `Task ${taskNumber}`}` : ''}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {isGraded ? (
                            <span className={`rounded-lg border px-2.5 py-0.5 text-xs font-black tabular-nums ${visual.badgeClass}`}>
                              {displayScore} / 100
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200/90 bg-amber-50 px-2.5 py-0.5 text-xs font-extrabold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
                              <Loader2 size={12} className="animate-spin" />
                              {isVi ? 'AI đang chấm...' : 'AI grading...'}
                            </span>
                          )}
                          <ChevronDown size={16} className="text-text-tertiary transition-transform duration-200 group-open:rotate-180" />
                        </div>
                      </summary>
                      <div className="border-t border-border/60 bg-card/70 px-4 py-4">
                        {submission.skill === 'SPEAKING' && (
                          <div className="mb-4">
                            {submission.audio_url ? (
                              <CustomAudioPlayer
                                src={submission.audio_url}
                                title={isVi ? 'Bản ghi âm của bạn' : 'Your recording'}
                                preload="none"
                              />
                            ) : !isGraded ? null : (
                              <p className="text-sm text-text-secondary">
                                {isVi
                                  ? 'Không có bản ghi âm cho câu trả lời này.'
                                  : 'No recording is available for this response.'}
                              </p>
                            )}
                          </div>
                        )}
                        {isGraded ? (
                          <SkillEvaluationFeedback
                            skill={submission.skill === 'SPEAKING' ? 'SPEAKING' : 'WRITING'}
                            evaluation={
                              submission.teacher_grading
                                ? { ...submission.ai_evaluation, ...submission.teacher_grading }
                                : submission.ai_evaluation
                            }
                          />
                        ) : (
                          <div className="flex items-center gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-3 text-xs font-semibold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
                            <Loader2 size={15} className="shrink-0 animate-spin" />
                            <span>
                              {isVi
                                ? 'Bài nộp đã được ghi nhận. AI đang đánh giá chi tiết và sẽ tự động hiển thị điểm cùng nhận xét tại đây.'
                                : 'Your submission has been recorded. AI is evaluating it now and will automatically display your score and feedback here.'}
                            </span>
                          </div>
                        )}
                      </div>
                    </details>
                  )
                })}
              </div>
            )}
          </section>
        )
      })()}

      {isCourseTest && courseId && !isLoading && !isPending && (
        <CourseAttemptExtras
          courseId={courseId}
          testType={testType}
          moduleId={moduleId}
          testTitle={title}
          isPassed={isPassed}
          totalQuestions={totalQ}
          questions={courseQuestions}
          skillScores={courseSkillScores}
        />
      )}

      {isLoading ? (
        <AttemptQuestionsSkeleton />
      ) : hasReviewableQuestions ? (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8 xl:col-span-9">
            <AttemptAnswerFilterBar
              activeFilter={filterAnswerStatus}
              counts={answerCounts}
              shownCount={shownQuestionCount}
              sectionTitle={
                hasCourseQuestions
                  ? (isVi ? 'Danh sách câu hỏi bài kiểm tra khóa học' : 'Course Test Question Breakdown')
                  : (isVi ? 'Phân tích chi tiết câu hỏi & Lời giải bài làm' : 'Question Analysis & Answer Explanations')
              }
              onChangeFilter={setFilterAnswerStatus}
            />

            {shownQuestionCount === 0 ? (
              <section className="flex flex-col items-center justify-center gap-3 rounded-[24px] border border-border/85 bg-card p-10 text-center shadow-2xs">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-text-tertiary">
                  <FilterX size={22} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-text-primary">
                    {isVi ? 'Không có câu hỏi nào trong mục lọc này' : 'No questions match this filter'}
                  </h3>
                  <p className="text-xs text-text-secondary">
                    {isVi
                      ? 'Chọn lại chế độ hiển thị Tất cả để xem đầy đủ lời giải chi tiết của bài làm.'
                      : 'Switch back to All to review every question and explanation in this attempt.'}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFilterAnswerStatus('ALL')}
                  className="rounded-xl text-xs font-bold cursor-pointer"
                >
                  {isVi
                    ? `Xem tất cả (${answerCounts.all} câu)`
                    : `Show All (${answerCounts.all} questions)`}
                </Button>
              </section>
            ) : hasCourseQuestions ? (
              <div className="space-y-4">
                {filteredCourseQuestions.map((q) => (
                  <CourseQuestionCard
                    key={q.question_number}
                    question={q}
                    courseTitle={title}
                    courseId={courseId}
                    testType={testType}
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredToeicAnswers.map((ans) => (
                  <ToeicQuestionCard
                    key={ans.question_number}
                    answer={ans}
                  />
                ))}
              </div>
            )}
          </div>

          <AttemptQuestionNavigator
            items={navItems}
            counts={answerCounts}
            activeQuestionNumber={activeQuestionNumber}
            className="lg:col-span-4 xl:col-span-3"
            onJumpToQuestion={handleJumpToQuestion}
          />
        </div>
      ) : isCourseTest ? (
        <section className="space-y-4 rounded-[28px] border border-border/85 bg-card p-8 text-center shadow-2xs">
          <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-br from-[#232DC4] to-[#4f46e5] text-white shadow-md shadow-indigo-600/20">
            <Trophy size={24} />
          </div>
          <div className="mx-auto max-w-md space-y-1">
            <h4 className="text-base font-black text-text-primary">
              {isVi ? 'Kết quả bài kiểm tra khóa học' : 'Course Test Result'}
            </h4>
            <p className="text-xs leading-relaxed text-text-secondary">
              {isVi ? (
                <>
                  Bạn đã hoàn thành bài kiểm tra với kết quả{' '}
                  <strong className="font-extrabold text-primary">
                    {scoreDisplay}
                  </strong>{' '}
                  (Đúng {correctQ}/{totalQ} câu hỏi).
                </>
              ) : (
                <>
                  You completed this test with a score of{' '}
                  <strong className="font-extrabold text-primary">
                    {scoreDisplay}
                  </strong>{' '}
                  ({correctQ}/{totalQ} correct).
                </>
              )}
            </p>
          </div>
          {courseId && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <Button
                onClick={handleRetry}
                className="rounded-xl bg-primary text-xs font-bold text-white hover:bg-primary-hover cursor-pointer"
              >
                <RotateCcw size={14} className="mr-1.5" />
                {isVi ? 'Làm lại bài kiểm tra' : 'Retake Test'}
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate(`/course/${courseId}`)}
                className="rounded-xl text-xs font-semibold cursor-pointer"
              >
                {isVi ? 'Vào khóa học' : 'Go to Course'}
              </Button>
            </div>
          )}
        </section>
      ) : isProfilePlacement ? (
        <section className="space-y-4 rounded-[28px] border border-border/85 bg-card p-8 text-center shadow-2xs">
          <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-500/20">
            <Sparkles size={24} />
          </div>
          <div className="mx-auto max-w-md space-y-1.5">
            <h4 className="text-base font-black text-text-primary">
              {isVi
                ? 'Đánh Giá Năng Lực Đầu Vào (Placement Test)'
                : 'Placement Test Assessment'}
            </h4>
            <p className="text-xs leading-relaxed text-text-secondary">
              {isVi ? (
                <>
                  Điểm xuất phát của bạn được ghi nhận là{' '}
                  <strong className="font-extrabold text-primary">
                    {scoreDisplay}
                  </strong>
                  . Hệ thống gợi ý các khóa học luyện thi TOEIC phù hợp tương ứng
                  với kết quả này.
                </>
              ) : (
                <>
                  Your baseline score has been recorded as{' '}
                  <strong className="font-extrabold text-primary">
                    {scoreDisplay}
                  </strong>
                  . We recommend TOEIC preparation courses tailored to this level.
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Button
              onClick={() => navigate('/courses')}
              className="rounded-xl bg-primary text-xs font-bold text-white hover:bg-primary-hover cursor-pointer"
            >
              {isVi ? 'Khám phá khóa học phù hợp' : 'Explore Recommended Courses'}
            </Button>
            <Button
              onClick={() => navigate('/toeic/exam/placement_2skills')}
              variant="outline"
              className="rounded-xl text-xs font-semibold cursor-pointer"
            >
              <RotateCcw size={14} className="mr-1.5" />
              {isVi ? 'Làm lại Test đầu vào' : 'Retake Placement Test'}
            </Button>
          </div>
        </section>
      ) : (
        <section className="space-y-2 rounded-[28px] border border-border/85 bg-card p-12 text-center text-xs text-text-secondary shadow-2xs">
          <AlertCircle size={28} className="mx-auto text-amber-500" />
          <h4 className="text-sm font-extrabold text-text-primary">
            {isVi ? 'Không có dữ liệu câu hỏi chi tiết' : 'No Detailed Question Data'}
          </h4>
          <p>
            {isVi
              ? 'Lần thi này chưa được lưu lại danh sách câu hỏi từng phần trong cơ sở dữ liệu.'
              : 'Question-by-question breakdown was not recorded for this attempt.'}
          </p>
        </section>
      )}
    </main>
  )
}
