// Component hiển thị dải chỉ số KPI tổng quan gọn gàng tại trang Tiến độ học tập.
'use client'

import { Trophy, BookOpen, Flame, Award } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import type { ProgressMetrics } from '@/features/progress/hooks/use.progress.data'

interface ProgressMetricsHeaderProps {
  metrics: ProgressMetrics
}

export function ProgressMetricsHeader({ metrics }: ProgressMetricsHeaderProps) {
  const { isVietnamese: isVi } = useLanguage()

  const scorePct = Math.min(100, Math.max(0, Math.round(metrics.scoreProgressPercent || 0)))
  const coursePct = Math.min(100, Math.max(0, Math.round(metrics.avgProgress || 0)))

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
      {/* 1. Điểm số mục tiêu */}
      <div className="group relative overflow-hidden rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_6px_18px_-10px_rgba(15,23,42,0.08)] dark:shadow-none transition-colors hover:border-amber-400/50">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
              {isVi ? 'Mục tiêu TOEIC' : 'TOEIC Target'}
            </span>
            <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-2xl font-black tracking-tight text-text-primary">
                {metrics.currentScore > 0 ? metrics.currentScore : '--'}
              </span>
              {metrics.targetScore > 0 && (
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                  / {metrics.targetScore}
                </span>
              )}
            </div>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 ring-1 ring-amber-500/20 dark:bg-amber-500/15 dark:text-amber-400">
            <Trophy size={18} strokeWidth={2} />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2.5">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-amber-500/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-[width] duration-500"
              style={{ width: `${metrics.targetScore > 0 ? scorePct : 0}%` }}
            />
          </div>
          <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 tabular-nums shrink-0">
            {metrics.targetScore > 0 ? `${scorePct}%` : (isVi ? 'Chưa đặt' : 'Unset')}
          </span>
        </div>
      </div>

      {/* 2. Tiến độ khóa học */}
      <div className="group relative overflow-hidden rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_6px_18px_-10px_rgba(15,23,42,0.08)] dark:shadow-none transition-colors hover:border-blue-400/50">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
              {isVi ? 'Khóa học' : 'Courses'}
            </span>
            <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-2xl font-black tracking-tight text-text-primary">
                {coursePct}%
              </span>
              <span className="text-xs font-semibold text-text-secondary">
                {metrics.completedCourses}/{metrics.totalCourses} {isVi ? 'khóa' : 'done'}
              </span>
            </div>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/12 text-blue-600 ring-1 ring-blue-500/20 dark:bg-blue-500/15 dark:text-blue-400">
            <BookOpen size={18} strokeWidth={2} />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2.5">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-blue-500/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-500 transition-[width] duration-500"
              style={{ width: `${coursePct}%` }}
            />
          </div>
          <span className="text-[11px] font-semibold text-text-secondary tabular-nums shrink-0">
            {metrics.totalLessons} {isVi ? 'bài' : 'lessons'}
          </span>
        </div>
      </div>

      {/* 3. Chuỗi ngày học (Streak) */}
      <div className="group relative overflow-hidden rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_6px_18px_-10px_rgba(15,23,42,0.08)] dark:shadow-none transition-colors hover:border-orange-400/50">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
              {isVi ? 'Chuỗi ngày học' : 'Study Streak'}
            </span>
            <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-2xl font-black tracking-tight text-orange-600 dark:text-orange-400">
                {metrics.streak}
              </span>
              <span className="text-xs font-semibold text-text-secondary">
                {isVi ? 'ngày liên tiếp' : 'days'}
              </span>
            </div>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500/12 text-orange-600 ring-1 ring-orange-500/20 dark:bg-orange-500/15 dark:text-orange-400">
            <Flame size={18} strokeWidth={2} />
          </div>
        </div>
        <p className="mt-3 text-[11px] font-medium text-text-secondary truncate">
          {metrics.streak > 0
            ? isVi
              ? 'Đang duy trì nhịp học đều đặn'
              : 'Consistent daily learning streak'
            : isVi
              ? 'Hoàn thành 1 bài hôm nay để mở chuỗi'
              : 'Complete 1 session today to start'}
        </p>
      </div>

      {/* 4. Khảo thí & Tỷ lệ đạt */}
      <div className="group relative overflow-hidden rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_6px_18px_-10px_rgba(15,23,42,0.08)] dark:shadow-none transition-colors hover:border-violet-400/50">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
              {isVi ? 'Bài kiểm tra' : 'Assessments'}
            </span>
            <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-2xl font-black tracking-tight text-text-primary">
                {metrics.totalAttemptsCount}
              </span>
              <span className="text-xs font-semibold text-text-secondary">
                {isVi ? 'lượt thi' : 'attempts'}
              </span>
            </div>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/12 text-violet-600 ring-1 ring-violet-500/20 dark:bg-violet-500/15 dark:text-violet-400">
            <Award size={18} strokeWidth={2} />
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between text-[11px] font-medium text-text-secondary">
          <span>{isVi ? 'Tỷ lệ đạt chuẩn' : 'Pass rate'}</span>
          <span
            className={`font-bold tabular-nums ${
              metrics.totalAttemptsCount === 0
                ? 'text-text-tertiary'
                : metrics.passRate >= 70
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
            }`}
          >
            {metrics.totalAttemptsCount > 0 ? `${metrics.passRate}%` : '--'}
          </span>
        </div>
      </div>
    </div>
  )
}
