// Thẻ theo dõi mục tiêu TOEIC và tiến độ khóa học phân tách độc lập giữa hệ 2 kỹ năng (L&R) và 4 kỹ năng (L&R + S&W).
'use client'

import { useState } from 'react'
import { ArrowRight, BookOpen, Check, Flag, GraduationCap, Rocket, Target } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'

export type GoalSkillMode = '2SKILLS' | '4SKILLS'

export interface SkillGoalSummary {
  targetLrScore: number
  targetSwScore?: number
  currentLrScore: number
  currentSwScore?: number
  baselineLrScore: number
  baselineSwScore?: number
  courseProgressPercent: number
  completedCourses: number
  totalCourses: number
  toeicAttemptsCount: number
}

interface GogoConfigurationCardProps {
  twoSkills: SkillGoalSummary
  fourSkills: SkillGoalSummary
  defaultMode?: GoalSkillMode
  onPractice?: () => void
  onCourses?: () => void
}

const percentage = (value: number) =>
  Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : 0

export function GogoConfigurationCard({
  twoSkills,
  fourSkills,
  defaultMode = '2SKILLS',
  onPractice,
  onCourses,
}: GogoConfigurationCardProps) {
  const { isVietnamese: isVi } = useLanguage()
  const [manualMode, setManualMode] = useState<GoalSkillMode | null>(null)
  const mode = manualMode ?? defaultMode
  const is4Skills = mode === '4SKILLS'
  const active = is4Skills ? fourSkills : twoSkills

  const targetLr = Number.isFinite(active.targetLrScore) ? Math.max(0, active.targetLrScore) : 0
  const targetSw = Number.isFinite(active.targetSwScore ?? 0)
    ? Math.max(0, active.targetSwScore ?? 0)
    : 0
  const currentLr = Number.isFinite(active.currentLrScore) ? Math.max(0, active.currentLrScore) : 0
  const currentSw = Number.isFinite(active.currentSwScore ?? 0)
    ? Math.max(0, active.currentSwScore ?? 0)
    : 0
  const baselineLr = Number.isFinite(active.baselineLrScore)
    ? Math.max(0, active.baselineLrScore)
    : 0
  const baselineSw = Number.isFinite(active.baselineSwScore ?? 0)
    ? Math.max(0, active.baselineSwScore ?? 0)
    : 0

  const hasLrScore = currentLr > 0
  const hasSwScore = currentSw > 0
  const hasAnyScore = is4Skills ? hasLrScore || hasSwScore : hasLrScore

  const hasLrTarget = targetLr > 0
  const hasSwTarget = is4Skills && targetSw > 0
  const hasAnyTarget = hasLrTarget || hasSwTarget

  const lrProgress = hasLrTarget && hasLrScore ? percentage((currentLr / targetLr) * 100) : 0
  const swProgress = hasSwTarget && hasSwScore ? percentage((currentSw / targetSw) * 100) : 0

  const remainingLr = hasLrTarget && hasLrScore ? Math.max(0, targetLr - currentLr) : null
  const remainingSw = hasSwTarget && hasSwScore ? Math.max(0, targetSw - currentSw) : null

  const reached = is4Skills
    ? hasAnyTarget &&
      (!hasLrTarget || remainingLr === 0) &&
      (!hasSwTarget || remainingSw === 0)
    : remainingLr === 0

  const courseProgress = percentage(active.courseProgressPercent)

  const renderGoalHint = () => {
    if (!hasAnyTarget) {
      return isVi
        ? `Chưa có mục tiêu điểm ${is4Skills ? '4 kỹ năng' : '2 kỹ năng'} trong hồ sơ của bạn.`
        : `Your profile does not have a ${is4Skills ? '4-skill' : '2-skill'} target score yet.`
    }
    if (!hasAnyScore) {
      return isVi
        ? `Làm bài thi thử ${is4Skills ? '4 kỹ năng' : '2 kỹ năng'} để biết bạn đang ở đâu.`
        : `Take a ${is4Skills ? '4-skill' : '2-skill'} practice exam to see where you stand.`
    }
    if (reached) {
      return isVi
        ? 'Điểm ước tính đã đạt mục tiêu. Hãy tiếp tục luyện tập để giữ phong độ.'
        : 'Your estimate meets your goal. Keep practicing to stay on track.'
    }
    if (!is4Skills) {
      return isVi
        ? `Còn ${remainingLr ?? 0} điểm ước tính để chạm mục tiêu.`
        : `${remainingLr ?? 0} estimated points to reach your goal.`
    }
    const gaps: string[] = []
    if (hasLrTarget) {
      if (!hasLrScore) {
        gaps.push(isVi ? 'chưa có điểm L&R' : 'no L&R score yet')
      } else if ((remainingLr ?? 0) > 0) {
        gaps.push(isVi ? `${remainingLr} điểm L&R` : `${remainingLr} L&R pts`)
      }
    }
    if (hasSwTarget) {
      if (!hasSwScore) {
        gaps.push(isVi ? 'chưa có điểm S&W' : 'no S&W score yet')
      } else if ((remainingSw ?? 0) > 0) {
        gaps.push(isVi ? `${remainingSw} điểm S&W` : `${remainingSw} S&W pts`)
      }
    }
    if (gaps.length === 0) {
      return isVi
        ? 'Điểm ước tính đã đạt mục tiêu. Hãy tiếp tục luyện tập để giữ phong độ.'
        : 'Your estimate meets your goal. Keep practicing to stay on track.'
    }
    return isVi
      ? `Còn ${gaps.join(' và ')} để chạm mục tiêu.`
      : `${gaps.join(' and ')} to reach your goal.`
  }

  return (
    <section className="min-w-0 overflow-hidden rounded-3xl border border-border bg-surface shadow-xs">
      <header className="space-y-3 border-b border-border/70 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Target size={20} />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-text-primary">
              {isVi ? 'Mục tiêu khóa học & đề thi' : 'Course & exam goals'}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">
              {isVi
                ? 'Theo dõi đích đến và từng bước tiến của bạn.'
                : 'Keep your goal and your next steps in view.'}
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label={isVi ? 'Hệ kỹ năng mục tiêu' : 'Goal skill track'}
          className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface-subtle p-1"
        >
          {(['2SKILLS', '4SKILLS'] as const).map((value) => {
            const selected = mode === value
            return (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setManualMode(value)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary cursor-pointer ${
                  selected
                    ? 'bg-surface text-primary shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {value === '2SKILLS'
                  ? isVi
                    ? '2 kỹ năng (L&R)'
                    : '2 Skills (L&R)'
                  : isVi
                    ? '4 kỹ năng (L&R + S&W)'
                    : '4 Skills (L&R + S&W)'}
              </button>
            )
          })}
        </div>
      </header>

      <div className="space-y-5 p-5 sm:p-6">
        <div className="relative overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/[0.08] to-violet-500/[0.03] p-4 sm:p-5">
          <Flag
            size={86}
            aria-hidden="true"
            className="pointer-events-none absolute -right-3 -top-3 rotate-12 text-primary/[0.06]"
          />
          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-semibold text-text-secondary">
                {is4Skills
                  ? isVi
                    ? 'Mục tiêu TOEIC 4 Kỹ Năng (ETS)'
                    : 'TOEIC 4-Skill Goal (ETS)'
                  : isVi
                    ? 'Mục tiêu TOEIC · L&R /990'
                    : 'TOEIC goal · L&R /990'}
              </p>
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/15 bg-surface/80 px-2 py-1 text-[10px] font-semibold text-primary">
                {reached ? <Check size={11} /> : <Flag size={11} />}
                {reached
                  ? isVi
                    ? 'Đã chạm mục tiêu'
                    : 'Goal reached'
                  : isVi
                    ? 'Đích đến của bạn'
                    : 'Your destination'}
              </span>
            </div>

            {is4Skills ? (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-primary/15 bg-surface/75 px-3 py-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-primary/80">
                    L&R /990
                  </p>
                  <p className="mt-1 flex items-baseline gap-1 text-primary">
                    <span className="text-2xl font-extrabold tracking-tight tabular-nums">
                      {hasLrTarget ? targetLr : '—'}
                    </span>
                    <span className="text-[11px] font-medium text-text-secondary">
                      {isVi ? 'điểm' : 'pts'}
                    </span>
                  </p>
                </div>
                <div className="rounded-xl border border-violet-500/20 bg-surface/75 px-3 py-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-violet-600 dark:text-violet-400">
                    S&W /400
                  </p>
                  <p className="mt-1 flex items-baseline gap-1 text-violet-600 dark:text-violet-400">
                    <span className="text-2xl font-extrabold tracking-tight tabular-nums">
                      {hasSwTarget ? targetSw : '—'}
                    </span>
                    <span className="text-[11px] font-medium text-text-secondary">
                      {isVi ? 'điểm' : 'pts'}
                    </span>
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-3 flex items-baseline gap-2 text-primary">
                <span className="text-4xl font-extrabold tracking-tight tabular-nums">
                  {hasLrTarget ? targetLr : '—'}
                </span>
                <span className="text-xs font-medium text-text-secondary">
                  {isVi ? 'điểm' : 'points'}
                </span>
              </p>
            )}

            <p className="mt-2.5 text-xs leading-relaxed text-text-secondary">
              {renderGoalHint()}
            </p>
          </div>
        </div>

        {is4Skills ? (
          <div className="space-y-4">
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-text-primary">
                  {isVi ? 'Ước tính Nghe & Đọc (L&R)' : 'Listening & Reading (L&R)'}
                </h4>
                <span className="text-[11px] font-semibold tabular-nums text-primary">
                  {hasLrScore ? currentLr : '—'}
                  <span className="font-normal text-text-tertiary"> /990</span>
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={isVi ? 'Tiến độ đến mục tiêu L&R' : 'Progress toward L&R goal'}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={lrProgress}
                className="h-2.5 overflow-hidden rounded-full bg-primary/[0.08]"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-500 transition-[width] duration-500"
                  style={{ width: `${lrProgress}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-start justify-between gap-3 text-[10px] text-text-tertiary">
                <span>
                  {isVi ? 'Khởi điểm L&R' : 'Starting L&R'}:{' '}
                  <span className="font-semibold text-text-secondary">
                    {baselineLr > 0 ? baselineLr : '—'}
                  </span>
                </span>
                <span className="text-right">
                  {hasLrScore && hasLrTarget
                    ? isVi
                      ? `${lrProgress}% mục tiêu L&R`
                      : `${lrProgress}% of L&R goal`
                    : isVi
                      ? 'Chưa đủ dữ liệu tính tiến độ'
                      : 'Not enough data'}
                </span>
              </div>
            </div>

            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-text-primary">
                  {isVi ? 'Ước tính Nói & Viết (S&W)' : 'Speaking & Writing (S&W)'}
                </h4>
                <span className="text-[11px] font-semibold tabular-nums text-violet-600 dark:text-violet-400">
                  {hasSwScore ? currentSw : '—'}
                  <span className="font-normal text-text-tertiary"> /400</span>
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={isVi ? 'Tiến độ đến mục tiêu S&W' : 'Progress toward S&W goal'}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={swProgress}
                className="h-2.5 overflow-hidden rounded-full bg-violet-500/[0.10]"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-500 transition-[width] duration-500"
                  style={{ width: `${swProgress}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-start justify-between gap-3 text-[10px] text-text-tertiary">
                <span>
                  {isVi ? 'Khởi điểm S&W' : 'Starting S&W'}:{' '}
                  <span className="font-semibold text-text-secondary">
                    {baselineSw > 0 ? baselineSw : '—'}
                  </span>
                </span>
                <span className="text-right">
                  {hasSwScore && hasSwTarget
                    ? isVi
                      ? `${swProgress}% mục tiêu S&W`
                      : `${swProgress}% of S&W goal`
                    : isVi
                      ? 'Chưa đủ dữ liệu tính tiến độ'
                      : 'Not enough data'}
                </span>
              </div>
            </div>

            <p className="text-[10px] leading-relaxed text-text-tertiary">
              {isVi
                ? 'Ước tính tham khảo theo chuẩn ETS (L&R tách riêng S&W), không phải điểm thi chính thức.'
                : 'Reference ETS estimate (L&R and S&W tracked separately), not an official test score.'}
            </p>
          </div>
        ) : (
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-text-primary">
                {isVi ? 'Ước tính TOEIC hiện tại' : 'Current TOEIC estimate'}
              </h4>
              <span className="text-[11px] font-semibold tabular-nums text-primary">
                {hasLrScore ? currentLr : '—'}
                <span className="font-normal text-text-tertiary"> /990</span>
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={isVi ? 'Tiến độ đến mục tiêu TOEIC' : 'Progress toward TOEIC goal'}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={lrProgress}
              className="h-2.5 overflow-hidden rounded-full bg-primary/[0.08]"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-500 transition-[width] duration-500"
                style={{ width: `${lrProgress}%` }}
              />
            </div>
            <div className="mt-2 flex items-start justify-between gap-3 text-[10px] text-text-tertiary">
              <span>
                {isVi ? 'Khởi điểm' : 'Starting score'}:{' '}
                <span className="font-semibold text-text-secondary">
                  {baselineLr > 0 ? baselineLr : '—'}
                </span>
              </span>
              <span className="text-right">
                {hasLrScore && hasLrTarget
                  ? isVi
                    ? `${lrProgress}% mục tiêu điểm`
                    : `${lrProgress}% of target score`
                  : isVi
                    ? 'Chưa đủ dữ liệu tính tiến độ'
                    : 'Not enough data to show progress'}
              </span>
            </div>
            <p className="mt-3 text-[10px] leading-relaxed text-text-tertiary">
              {isVi
                ? 'Ước tính tham khảo, không phải điểm thi chính thức.'
                : 'Reference estimate, not an official test score.'}
            </p>
          </div>
        )}

        <div className="rounded-2xl border border-border p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BookOpen size={16} className="text-blue-600 dark:text-blue-300" />
              <h4 className="text-xs font-bold text-text-primary">
                {is4Skills
                  ? isVi
                    ? 'Tiến độ khóa học 4 kỹ năng'
                    : '4-skill course progress'
                  : isVi
                    ? 'Tiến độ khóa học 2 kỹ năng'
                    : '2-skill course progress'}
              </h4>
            </div>
            <span className="text-sm font-bold tabular-nums text-blue-600 dark:text-blue-300">
              {courseProgress}%
            </span>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-text-secondary">
            {active.totalCourses > 0
              ? isVi
                ? `Tiến độ trung bình các khóa ${is4Skills ? '4 kỹ năng' : '2 kỹ năng'} đã đăng ký.`
                : `Average progress across your enrolled ${is4Skills ? '4-skill' : '2-skill'} courses.`
              : isVi
                ? `Bạn chưa đăng ký khóa học ${is4Skills ? '4 kỹ năng' : '2 kỹ năng'} nào.`
                : `You have not enrolled in any ${is4Skills ? '4-skill' : '2-skill'} courses yet.`}
          </p>
          <div
            role="progressbar"
            aria-label={isVi ? 'Tiến độ khóa học trung bình' : 'Average course progress'}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={courseProgress}
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-blue-500/10"
          >
            <div
              className="h-full rounded-full bg-blue-500 transition-[width] duration-500"
              style={{ width: `${courseProgress}%` }}
            />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border/70 pt-3">
            <div>
              <p className="text-lg font-bold tabular-nums text-text-primary">
                {active.completedCourses}
                <span className="text-xs font-medium text-text-tertiary">
                  {' '}
                  / {active.totalCourses}
                </span>
              </p>
              <p className="mt-0.5 text-[10px] text-text-secondary">
                {isVi ? 'Khóa học đã hoàn thành' : 'Courses completed'}
              </p>
            </div>
            <div className="border-l border-border/70 pl-3">
              <p className="text-lg font-bold tabular-nums text-text-primary">
                {active.toeicAttemptsCount}
              </p>
              <p className="mt-0.5 text-[10px] text-text-secondary">
                {is4Skills
                  ? isVi
                    ? 'Lượt thi thử 4 kỹ năng'
                    : '4-skill TOEIC attempts'
                  : isVi
                    ? 'Lượt thi thử 2 kỹ năng'
                    : '2-skill TOEIC attempts'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl bg-surface-subtle/70 p-4">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-surface text-primary">
            <Rocket size={16} />
          </span>
          <div>
            <h4 className="text-xs font-bold text-text-primary">
              {isVi ? 'Bước tiếp theo' : 'Your next step'}
            </h4>
            <p className="mt-1 text-[11px] leading-relaxed text-text-secondary">
              {!hasAnyScore
                ? isVi
                  ? `Thi thử ${is4Skills ? '4 kỹ năng' : '2 kỹ năng'} để có điểm ước tính làm mốc theo dõi tiến bộ.`
                  : `Take a ${is4Skills ? '4-skill' : '2-skill'} practice exam to establish your estimated starting score.`
                : active.totalCourses > active.completedCourses
                  ? isVi
                    ? 'Tiếp tục bài học còn lại, sau đó thi thử để cập nhật điểm ước tính.'
                    : 'Continue your remaining lessons, then take a practice exam to update your estimate.'
                  : isVi
                    ? 'Làm thêm đề thi thử để theo dõi mức điểm ước tính qua từng lần luyện tập.'
                    : 'Take another practice exam to track your estimated score over time.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
          {onPractice && (
            <button
              type="button"
              onClick={onPractice}
              className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Rocket size={14} />
              {isVi ? 'Thi thử TOEIC' : 'Practice TOEIC'}
            </button>
          )}
          {onCourses && (
            <button
              type="button"
              onClick={onCourses}
              className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border px-3 py-2.5 text-xs font-semibold text-text-secondary transition-colors hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <GraduationCap size={15} />
              {isVi ? 'Xem khóa học' : 'View courses'}
              <ArrowRight size={13} />
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
