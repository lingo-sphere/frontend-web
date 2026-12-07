// Dải thống kê tiến độ học tập với cùng dữ liệu và thang điểm hiện có.
'use client'

import { Trophy, BookOpen, Flame, Award } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import type { ProgressMetrics } from '@/features/progress/hooks/use.progress.data'
import { ProgressMetricCard } from '@/features/progress/components/progress.metric.card'

interface ProgressMetricsHeaderProps {
  metrics: ProgressMetrics
}

export function ProgressMetricsHeader({ metrics }: ProgressMetricsHeaderProps) {
  const { isVietnamese: isVi } = useLanguage()
  const scorePct = Math.min(100, Math.max(0, Math.round(metrics.scoreProgressPercent || 0)))
  const coursePct = Math.min(100, Math.max(0, Math.round(metrics.avgProgress || 0)))

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <ProgressMetricCard
        title={isVi ? 'Mục tiêu TOEIC' : 'TOEIC Target'}
        icon={Trophy}
        color="amber"
        value={metrics.currentScore > 0 ? metrics.currentScore : '--'}
        secondary={
          metrics.targetScore > 0 ? (
            <span className="font-semibold text-amber-600 dark:text-amber-400">
              / {metrics.targetScore}
            </span>
          ) : undefined
        }
        badge={metrics.targetScore > 0 ? `${scorePct}%` : isVi ? 'Chưa đặt' : 'Unset'}
      >
        <div className="h-1.5 overflow-hidden rounded-full bg-amber-500/15">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-[width] duration-500"
            style={{ width: `${metrics.targetScore > 0 ? scorePct : 0}%` }}
          />
        </div>
      </ProgressMetricCard>
      <ProgressMetricCard
        title={isVi ? 'Khóa học' : 'Courses'}
        icon={BookOpen}
        color="blue"
        value={`${coursePct}%`}
        secondary={`${metrics.completedCourses}/${metrics.totalCourses} ${isVi ? 'khóa' : 'done'}`}
        badge={`${metrics.totalLessons} ${isVi ? 'bài' : 'lessons'}`}
      >
        <div className="h-1.5 overflow-hidden rounded-full bg-blue-500/15">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-500 transition-[width] duration-500"
            style={{ width: `${coursePct}%` }}
          />
        </div>
      </ProgressMetricCard>
      <ProgressMetricCard
        title={isVi ? 'Chuỗi ngày học' : 'Study Streak'}
        icon={Flame}
        color="orange"
        value={<span className="text-orange-600 dark:text-orange-400">{metrics.streak}</span>}
        secondary={isVi ? 'ngày liên tiếp' : 'days'}
      >
        <p>
          {metrics.streak > 0
            ? isVi
              ? 'Đang duy trì nhịp học đều đặn'
              : 'Consistent daily learning streak'
            : isVi
            ? 'Hoàn thành 1 bài hôm nay để mở chuỗi'
            : 'Complete 1 session today to start'}
        </p>
      </ProgressMetricCard>
      <ProgressMetricCard
        title={isVi ? 'Bài kiểm tra' : 'Assessments'}
        icon={Award}
        color="violet"
        value={metrics.totalAttemptsCount}
        secondary={isVi ? 'lượt thi' : 'attempts'}
        badge={
          <span
            className={
              metrics.totalAttemptsCount === 0
                ? 'text-text-tertiary'
                : metrics.passRate >= 70
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-amber-600 dark:text-amber-400'
            }
          >
            {metrics.totalAttemptsCount > 0 ? `${metrics.passRate}%` : '--'}
          </span>
        }
      >
        <p>{isVi ? 'Tỷ lệ đạt chuẩn' : 'Pass rate'}</p>
      </ProgressMetricCard>
    </div>
  )
}
