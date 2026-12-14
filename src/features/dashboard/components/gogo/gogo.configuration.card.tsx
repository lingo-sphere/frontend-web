'use client'

import { ArrowRight, BookOpen, Check, Flag, GraduationCap, Rocket, Target } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'

interface GogoConfigurationCardProps {
  targetScore?: number
  currentScore?: number
  baselineScore?: number
  courseProgressPercent?: number
  completedCourses?: number
  totalCourses?: number
  toeicAttemptsCount?: number
  onPractice?: () => void
  onCourses?: () => void
}

const percentage = (value: number) => Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : 0

export function GogoConfigurationCard({
  targetScore = 0,
  currentScore = 0,
  baselineScore = 0,
  courseProgressPercent = 0,
  completedCourses = 0,
  totalCourses = 0,
  toeicAttemptsCount = 0,
  onPractice,
  onCourses,
}: GogoConfigurationCardProps) {
  const { isVietnamese: isVi } = useLanguage()
  const hasScore = Number.isFinite(currentScore) && currentScore > 0
  const hasTarget = Number.isFinite(targetScore) && targetScore > 0
  const goalProgress = hasTarget && hasScore ? percentage(currentScore / targetScore * 100) : 0
  const courseProgress = percentage(courseProgressPercent)
  const remaining = hasScore && hasTarget ? Math.max(0, targetScore - currentScore) : null
  const reached = remaining === 0

  return (
    <section className="min-w-0 overflow-hidden rounded-3xl border border-border bg-surface shadow-xs">
      <header className="flex items-start gap-3 border-b border-border/70 p-5 sm:p-6">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Target size={20} /></span>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-text-primary">{isVi ? 'Mục tiêu khóa học & đề thi' : 'Course & exam goals'}</h3>
          <p className="mt-1 text-xs leading-relaxed text-text-secondary">{isVi ? 'Theo dõi đích đến và từng bước tiến của bạn.' : 'Keep your goal and your next steps in view.'}</p>
        </div>
      </header>

      <div className="space-y-5 p-5 sm:p-6">
        <div className="relative overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/[0.08] to-violet-500/[0.03] p-4 sm:p-5">
          <Flag size={86} aria-hidden="true" className="pointer-events-none absolute -right-3 -top-3 rotate-12 text-primary/[0.06]" />
          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-semibold text-text-secondary">{isVi ? 'Mục tiêu TOEIC · L&R /990' : 'TOEIC goal · L&R /990'}</p>
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/15 bg-surface/80 px-2 py-1 text-[10px] font-semibold text-primary">
                {reached ? <Check size={11} /> : <Flag size={11} />}
                {reached ? (isVi ? 'Đã chạm mục tiêu' : 'Goal reached') : (isVi ? 'Đích đến của bạn' : 'Your destination')}
              </span>
            </div>
            <p className="mt-3 flex items-baseline gap-2 text-primary"><span className="text-4xl font-extrabold tracking-tight tabular-nums">{hasTarget ? targetScore : '—'}</span><span className="text-xs font-medium text-text-secondary">{isVi ? 'điểm' : 'points'}</span></p>
            <p className="mt-2 text-xs leading-relaxed text-text-secondary">
              {!hasTarget ? (isVi ? 'Chưa có mục tiêu điểm trong hồ sơ của bạn.' : 'Your profile does not have a target score yet.')
                : remaining === null ? (isVi ? 'Làm một bài thi thử để biết bạn đang ở đâu.' : 'Take a practice exam to see where you stand.')
                : reached ? (isVi ? 'Điểm ước tính đã đạt mục tiêu. Hãy tiếp tục luyện tập để giữ phong độ.' : 'Your estimate meets your goal. Keep practicing to stay on track.')
                : (isVi ? `Còn ${remaining} điểm ước tính để chạm mục tiêu.` : `${remaining} estimated points to reach your goal.`)}
            </p>
          </div>
        </div>

        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-bold text-text-primary">{isVi ? 'Ước tính TOEIC hiện tại' : 'Current TOEIC estimate'}</h4>
            <span className="text-[11px] font-semibold tabular-nums text-primary">{hasScore ? currentScore : '—'}<span className="font-normal text-text-tertiary"> /990</span></span>
          </div>
          <div role="progressbar" aria-label={isVi ? 'Tiến độ đến mục tiêu TOEIC' : 'Progress toward TOEIC goal'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={goalProgress}
            className="h-2.5 overflow-hidden rounded-full bg-primary/[0.08]">
            <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-500 transition-[width] duration-500" style={{ width: `${goalProgress}%` }} />
          </div>
          <div className="mt-2 flex items-start justify-between gap-3 text-[10px] text-text-tertiary">
            <span>{isVi ? 'Khởi điểm' : 'Starting score'}: <span className="font-semibold text-text-secondary">{baselineScore > 0 ? baselineScore : '—'}</span></span>
            <span className="text-right">{hasScore && hasTarget ? (isVi ? `${goalProgress}% mục tiêu điểm` : `${goalProgress}% of target score`) : (isVi ? 'Chưa đủ dữ liệu tính tiến độ' : 'Not enough data to show progress')}</span>
          </div>
          <p className="mt-3 text-[10px] leading-relaxed text-text-tertiary">{isVi ? 'Ước tính tham khảo, không phải điểm thi chính thức.' : 'Reference estimate, not an official test score.'}</p>
        </div>

        <div className="rounded-2xl border border-border p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2"><BookOpen size={16} className="text-blue-600 dark:text-blue-300" /><h4 className="text-xs font-bold text-text-primary">{isVi ? 'Tiến độ khóa học' : 'Course progress'}</h4></div>
            <span className="text-sm font-bold tabular-nums text-blue-600 dark:text-blue-300">{courseProgress}%</span>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-text-secondary">{totalCourses > 0
            ? (isVi ? 'Tiến độ trung bình các khóa học đã đăng ký.' : 'Average progress across your enrolled courses.')
            : (isVi ? 'Đăng ký khóa học để bắt đầu hành trình của bạn.' : 'Enroll in a course to start your learning journey.')}</p>
          <div role="progressbar" aria-label={isVi ? 'Tiến độ khóa học trung bình' : 'Average course progress'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={courseProgress}
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-blue-500/10"><div className="h-full rounded-full bg-blue-500 transition-[width] duration-500" style={{ width: `${courseProgress}%` }} /></div>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border/70 pt-3">
            <div><p className="text-lg font-bold tabular-nums text-text-primary">{completedCourses}<span className="text-xs font-medium text-text-tertiary"> / {totalCourses}</span></p><p className="mt-0.5 text-[10px] text-text-secondary">{isVi ? 'Khóa học đã hoàn thành' : 'Courses completed'}</p></div>
            <div className="border-l border-border/70 pl-3"><p className="text-lg font-bold tabular-nums text-text-primary">{toeicAttemptsCount}</p><p className="mt-0.5 text-[10px] text-text-secondary">{isVi ? 'Lượt thi thử TOEIC' : 'TOEIC practice attempts'}</p></div>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl bg-surface-subtle/70 p-4">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-surface text-primary"><Rocket size={16} /></span>
          <div><h4 className="text-xs font-bold text-text-primary">{isVi ? 'Bước tiếp theo' : 'Your next step'}</h4><p className="mt-1 text-[11px] leading-relaxed text-text-secondary">{!hasScore
            ? (isVi ? 'Thi thử để có điểm ước tính làm mốc theo dõi tiến bộ.' : 'Take a practice exam to establish your estimated starting score.')
            : totalCourses > completedCourses ? (isVi ? 'Tiếp tục bài học còn lại, sau đó thi thử để cập nhật điểm ước tính.' : 'Continue your remaining lessons, then take a practice exam to update your estimate.')
            : (isVi ? 'Làm thêm đề thi thử để theo dõi mức điểm ước tính qua từng lần luyện tập.' : 'Take another practice exam to track your estimated score over time.')}</p></div>
        </div>

        <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
          {onPractice && <button type="button" onClick={onPractice} className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"><Rocket size={14} />{isVi ? 'Thi thử TOEIC' : 'Practice TOEIC'}</button>}
          {onCourses && <button type="button" onClick={onCourses} className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border px-3 py-2.5 text-xs font-semibold text-text-secondary transition-colors hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"><GraduationCap size={15} />{isVi ? 'Xem khóa học' : 'View courses'}<ArrowRight size={13} /></button>}
        </div>
      </div>
    </section>
  )
}
