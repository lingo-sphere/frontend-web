// Component trực quan hóa nhật ký luyện tập ngày của học viên với biểu đồ vòng tròn mục tiêu và các thanh đo chỉ số hỗ trợ đa ngôn ngữ.
'use client'

import { Calendar, ArrowRight, CheckCircle2, Clock, CheckSquare, Target, Flame } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import type { TimeGrowth } from '@/features/progress/services/progress.service'

type DailySkillPracticedItem = NonNullable<
  TimeGrowth['daily_breakdown_7d'][number]['skills_practiced']
>[number] & {
  graded_submissions?: number
  dictation_words?: number
}

interface DailyAssessmentAttemptLike {
  _id?: string
  id?: string
  attempt_id?: string
  status?: string | null
  submitted_at?: string | null
  created_at?: string | null
  total_time_seconds?: number | null
  duration_seconds?: number | null
  total_questions?: number | null
  correct_questions?: number | null
  correct_count?: number | null
}

const VN_OFFSET_MS = 7 * 60 * 60 * 1000

function toVietnamDateIso(dateInput?: string | Date | null): string | null {
  if (!dateInput) return null
  const ms = dateInput instanceof Date ? dateInput.getTime() : Date.parse(dateInput)
  if (!Number.isFinite(ms)) return null
  return new Date(ms + VN_OFFSET_MS).toISOString().slice(0, 10)
}

function formatDurationCompact(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds))
  const hours = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  if (hours > 0) return `${hours}h ${mins}m`
  return `${mins}m ${secs}s`
}

interface GogoDailyPracticeCardProps {
  dailyBreakdown?: TimeGrowth['daily_breakdown_7d']
  toeicAttempts?: DailyAssessmentAttemptLike[]
  courseTestAttempts?: DailyAssessmentAttemptLike[]
  onViewAll?: () => void
}

function DailyGoalRadial({
  percent,
  size = 96,
  strokeWidth = 8,
  isVi = true,
}: {
  percent: number
  size?: number
  strokeWidth?: number
  isVi?: boolean
}) {
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const clamped = Math.min(100, Math.max(0, percent))
  const strokeDashoffset = circumference - (clamped / 100) * circumference

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-border/40"
        />
        {clamped > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="url(#dailyGoalGrad)"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            style={{ strokeDashoffset }}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
        )}
        <defs>
          <linearGradient id="dailyGoalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-base font-black text-text-primary tracking-tight">
          {clamped}%
        </span>
        <span className="text-[9px] font-bold text-text-tertiary uppercase tracking-wider">
          {isVi ? 'Mục tiêu' : 'Goal'}
        </span>
      </div>
    </div>
  )
}

export function GogoDailyPracticeCard({
  dailyBreakdown = [],
  toeicAttempts = [],
  courseTestAttempts = [],
  onViewAll,
}: GogoDailyPracticeCardProps) {
  const { isVietnamese } = useLanguage()
  const isVi = isVietnamese

  const todayStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
  const todayData = dailyBreakdown.find((d) => d.date === todayStr)

  const filterTodayAttempts = (list: DailyAssessmentAttemptLike[]) => {
    const seen = new Set<string>()
    return list.filter((item) => {
      if (!item || String(item.status || '').toUpperCase() === 'IN_PROGRESS') return false
      if (toVietnamDateIso(item.submitted_at || item.created_at) !== todayStr) return false
      const id = String(item._id || item.attempt_id || item.id || '')
      if (id && seen.has(id)) return false
      if (id) seen.add(id)
      return true
    })
  }
  const todayToeic = filterTodayAttempts(toeicAttempts)
  const todayCourseTests = filterTodayAttempts(courseTestAttempts)
  const todayAssessments = [...todayToeic, ...todayCourseTests]

  const practiceSeconds = todayData?.time_spent_seconds ?? 0
  const extraSeconds = todayAssessments.reduce(
    (sum, item) => sum + Math.max(0, Number(item.total_time_seconds ?? item.duration_seconds) || 0),
    0,
  )
  const totalSeconds = practiceSeconds + extraSeconds
  const timeSpent =
    extraSeconds > 0
      ? formatDurationCompact(totalSeconds)
      : todayData?.time_spent_formatted || '0m'
  const timeMinutes = totalSeconds ? Math.round(totalSeconds / 60) : 0
  const exercises = (todayData?.exercises_count ?? 0) + todayAssessments.length
  const practiceAttempts = todayData?.questions_attempted ?? todayData?.attempts ?? 0
  const practiceCorrect =
    todayData?.questions_correct ??
    todayData?.correct ??
    (todayData?.accuracy !== undefined && practiceAttempts > 0
      ? Math.round((todayData.accuracy / 100) * practiceAttempts)
      : 0)
  const assessmentQuestions = todayAssessments.reduce(
    (sum, item) => sum + Math.max(0, Number(item.total_questions) || 0),
    0,
  )
  const assessmentCorrect = todayAssessments.reduce(
    (sum, item) => sum + Math.max(0, Number(item.correct_questions ?? item.correct_count) || 0),
    0,
  )
  const attempts = practiceAttempts + assessmentQuestions
  const totalPracticeCount = attempts > 0 ? attempts : exercises
  const hasPracticed =
    attempts > 0 ||
    exercises > 0 ||
    totalSeconds > 0 ||
    Boolean(todayData?.has_activity) ||
    Boolean(todayData?.skills_practiced?.length)

  const skillsPracticed = (todayData?.skills_practiced ?? []) as DailySkillPracticedItem[]

  const hasScoredAccuracy =
    attempts > 0 ||
    (todayData?.accuracy !== undefined &&
      todayData?.accuracy !== null &&
      (todayData.accuracy > 0 ||
        skillsPracticed.some(
          (s) =>
            (s.questions_attempted ?? 0) > 0 ||
            (s.graded_submissions ?? 0) > 0 ||
            (s.dictation_words ?? 0) > 0 ||
            (s.overall_score ?? 0) > 0 ||
            (s.avg_overall_score ?? 0) > 0 ||
            (s.accuracy ?? 0) > 0,
        )))
  const accuracy = !hasScoredAccuracy
    ? null
    : attempts > 0
      ? Math.round(((practiceCorrect + assessmentCorrect) / attempts) * 100)
      : Math.round(todayData!.accuracy)

  const TARGET_MINUTES = 30
  const TARGET_EXERCISES = 3

  const timePct = Math.min(100, Math.round((timeMinutes / TARGET_MINUTES) * 100))
  const exercisePct = Math.min(100, Math.round((exercises / TARGET_EXERCISES) * 100))
  const accuracyPct = accuracy !== null ? accuracy : 0

  const overallDailyGoal = !hasPracticed
    ? 0
    : accuracy !== null
      ? Math.round((timePct * 0.4) + (exercisePct * 0.4) + (accuracyPct * 0.2))
      : Math.round((timePct * 0.5) + (exercisePct * 0.5))

  const todayDateFormatted = new Intl.DateTimeFormat(isVi ? 'vi-VN' : 'en-US', {
    timeZone: 'Asia/Ho_Chi_Minh',
    weekday: 'long',
    day: 'numeric',
    month: 'numeric',
  }).format(new Date())

  return (
    <div className="space-y-3 h-full flex flex-col">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-text-secondary uppercase tracking-wider">
          {isVi ? 'Nhật ký luyện tập hôm nay' : "Today's Practice Log"}
        </h2>
      </div>

      <div className="rounded-3xl bg-surface border border-border p-5 sm:p-6 shadow-xs flex-1 flex flex-col justify-between space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5 stroke-[1.8]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold text-text-primary capitalize">
                  {todayDateFormatted}
                </span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                    hasPracticed
                      ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
                      : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                  }`}
                >
                  {hasPracticed ? (isVi ? 'Đã rèn luyện' : 'Practiced') : (isVi ? 'Chưa luyện tập' : 'Not practiced')}
                </span>
              </div>
              <p className="text-[11px] text-text-tertiary mt-0.5">
                {hasPracticed
                  ? (isVi ? 'Tuyệt vời! Bạn đã duy trì nhịp độ học tập hàng ngày.' : 'Great job! You maintained your daily study momentum.')
                  : (isVi ? 'Hãy làm ít nhất 1 bài tập hoặc ôn từ vựng để giữ chuỗi phong độ.' : 'Complete at least 1 exercise or review vocabulary to keep your streak.')}
              </p>
            </div>
          </div>

          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="text-xs font-bold text-primary hover:underline flex items-center gap-1 self-start sm:self-auto cursor-pointer"
            >
              <span>{isVi ? 'Xem danh sách bài ngày này' : 'View sessions for this day'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-col md:flex-row items-center gap-6 p-4 rounded-2xl bg-surface-subtle/50 border border-border/70">
          <div className="flex flex-col items-center justify-center gap-2 shrink-0 pr-0 md:pr-4 md:border-r md:border-border/60">
            <DailyGoalRadial percent={overallDailyGoal} isVi={isVi} />
            <span className="text-[11px] font-bold text-text-secondary">
              {isVi ? 'Hoàn thành chỉ tiêu ngày' : 'Daily Goal Progress'}
            </span>
          </div>

          <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 p-3 rounded-xl bg-surface border border-border/60">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-text-secondary font-semibold">
                  <Clock className="w-3.5 h-3.5 text-blue-500" />
                  <span>{isVi ? 'Thời gian học' : 'Study Time'}</span>
                </div>
                <span className="font-extrabold text-text-primary">
                  {timeSpent} <span className="text-[10px] text-text-tertiary font-normal">/ {TARGET_MINUTES}m</span>
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden border border-border/40">
                <div
                  className="h-full rounded-full bg-blue-500 transition-all duration-700"
                  style={{ width: `${timePct}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5 p-3 rounded-xl bg-surface border border-border/60">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-text-secondary font-semibold">
                  <CheckSquare className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{isVi ? 'Bài hoàn thành' : 'Completed'}</span>
                </div>
                <span className="font-extrabold text-text-primary">
                  {exercises} <span className="text-[10px] text-text-tertiary font-normal">/ {TARGET_EXERCISES} {isVi ? 'bài' : 'lessons'}</span>
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden border border-border/40">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all duration-700"
                  style={{ width: `${exercisePct}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5 p-3 rounded-xl bg-surface border border-border/60">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-text-secondary font-semibold">
                  <Target className="w-3.5 h-3.5 text-blue-500" />
                  <span>{isVi ? 'Độ chính xác' : 'Accuracy'}</span>
                </div>
                <span className="font-extrabold text-text-primary">
                  {accuracy !== null ? `${accuracy}%` : '--'}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden border border-border/40">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    accuracyPct >= 80 ? 'bg-indigo-500' : accuracyPct >= 50 ? 'bg-blue-500' : accuracyPct > 0 ? 'bg-amber-500' : 'bg-transparent'
                  }`}
                  style={{ width: `${accuracyPct}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5 p-3 rounded-xl bg-surface border border-border/60">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-text-secondary font-semibold">
                  <Flame className="w-3.5 h-3.5 text-orange-500" />
                  <span>{isVi ? 'Lượt làm & Ôn lỗi' : 'Attempts & Mistakes'}</span>
                </div>
                <span className="font-extrabold text-text-primary">
                  {totalPracticeCount} <span className="text-[10px] text-text-tertiary font-normal">{isVi ? 'lượt' : 'attempts'}</span>
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden border border-border/40">
                <div
                  className="h-full rounded-full bg-orange-500 transition-all duration-700"
                  style={{ width: `${Math.min(100, totalPracticeCount * 5)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {todayData?.skills_practiced && todayData.skills_practiced.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap pt-1 text-xs">
            <span className="text-text-tertiary text-[11px] font-medium">
              {isVi ? 'Kỹ năng đã luyện:' : 'Skills practiced:'}
            </span>
            {todayData.skills_practiced.map((s, idx) => (
              <span
                key={`${s.skill}-${idx}`}
                className="px-2.5 py-1 rounded-xl bg-surface-subtle border border-border text-[11px] font-semibold text-text-secondary flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3 h-3 text-indigo-500" />
                <span>{s.skill_name || s.skill}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
