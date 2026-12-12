// Component thẻ biểu đồ tăng trưởng điểm số học tập theo khóa 2KN và 4KN hỗ trợ đa ngôn ngữ.
'use client'

import { useState } from 'react'
import { TrendingUp, CheckCircle2, AlertCircle } from 'lucide-react'
import { GrowthAreaChart } from '@/components/growth.area.chart'
import { useLanguage } from '@/hooks/use.language'
import type { GrowthChartDataPoint } from '@/components/growth.area.chart'
import type { ChapterChartSummary } from '@/features/progress/utils/course.chapter.analytics'

export type GrowthCardStats = ChapterChartSummary

interface GogoGrowthChartCardProps {
  data2K: GrowthChartDataPoint[]
  stats2K: GrowthCardStats
  data4K: GrowthChartDataPoint[]
  stats4K: GrowthCardStats
  isLoading?: boolean
  isError?: boolean
}

export function GogoGrowthChartCard({
  data2K,
  stats2K,
  data4K,
  stats4K,
  isLoading = false,
  isError = false,
}: GogoGrowthChartCardProps) {
  const { isVietnamese: isVi } = useLanguage()
  const [activeTab, setActiveTab] = useState<'2KN' | '4KN'>('2KN')

  const currentStats = activeTab === '2KN' ? stats2K : stats4K
  const currentData = activeTab === '2KN' ? data2K : data4K

  return (
    <div className="rounded-3xl bg-surface border border-border p-5 sm:p-6 shadow-xs flex flex-col justify-between">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400">
              <TrendingUp className="w-4 h-4" />
            </span>
            <h3 className="text-base font-bold text-text-primary">
              {isVi ? 'Biểu Đồ Phát Triển Năng Lực Học Tập' : 'Competency Growth Chart'}
            </h3>
          </div>
          <p className="text-xs text-text-secondary">
            {isVi
              ? 'Điểm nội bộ 0–100 theo từng lượt kiểm tra đầu và cuối chương'
              : 'Internal scores (0–100) across pre- and post-chapter attempts'}
          </p>
        </div>

        <div className="flex items-center p-1 rounded-2xl bg-surface-subtle border border-border">
          <button
            type="button"
            onClick={() => setActiveTab('2KN')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === '2KN'
                ? 'bg-surface text-primary shadow-xs'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {isVi ? 'Khóa 2KN' : '2-Skill Course'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('4KN')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === '4KN'
                ? 'bg-surface text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {isVi ? 'Khóa 4KN' : '4-Skill Course'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5 p-3 rounded-2xl bg-surface-subtle/60 border border-border/80">
        <div className="space-y-0.5">
          <span className="text-[11px] font-medium text-text-secondary">
            {isVi ? 'Điểm gần nhất' : 'Latest Score'}
          </span>
          <div className="text-base font-extrabold text-text-primary">
            {!isLoading && !isError && currentStats.latestScore !== null ? `${currentStats.latestScore}%` : '---'}
          </div>
        </div>

        <div className="space-y-0.5">
          <span className="text-[11px] font-medium text-text-secondary">
            {isVi ? 'TB các lượt thi' : 'Attempt Average'}
          </span>
          <div className="text-base font-extrabold text-blue-600 dark:text-blue-400">
            {!isLoading && !isError && currentStats.avgScore !== null ? `${currentStats.avgScore}%` : '---'}
          </div>
        </div>

        <div className="space-y-0.5">
          <span className="text-[11px] font-medium text-text-secondary">
            {isVi ? 'Ngưỡng điểm tổng' : 'Score threshold'}
          </span>
          <div className="text-base font-extrabold text-text-primary">
            {isLoading || isError || !currentStats.totalTests ? '---' : currentStats.benchmark !== null ? `${currentStats.benchmark}%` : (isVi ? 'Theo từng bài' : 'Per test')}
          </div>
        </div>

        <div className="space-y-0.5">
          <span className="text-[11px] font-medium text-text-secondary">
            {isVi ? 'Lượt gần nhất' : 'Latest result'}
          </span>
          <div className="flex items-center gap-1.5">
            {!isLoading && !isError && currentStats.passed ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isVi ? 'Đạt chuẩn' : 'Passed'}</span>
              </span>
            ) : !isLoading && !isError && currentStats.passed === false ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{isVi ? 'Cần học thêm' : 'Needs More Study'}</span>
              </span>
            ) : (
              <span className="text-xs font-medium text-text-tertiary">
                {isError ? (isVi ? 'Lỗi tải dữ liệu' : 'Load error') : isLoading ? (isVi ? 'Đang tải' : 'Loading') : (isVi ? 'Chưa có dữ liệu' : 'No Data Yet')}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="min-h-[260px] w-full">
        {isLoading || isError ? (
          <div role="status" className="flex min-h-[260px] items-center justify-center rounded-2xl border border-dashed border-border px-5 text-center text-sm text-text-secondary">
            {isError
              ? (isVi ? 'Chưa tải được lịch sử bài thi. Vui lòng thử lại.' : 'Could not load test history. Please try again.')
              : (isVi ? 'Đang tải lịch sử bài thi…' : 'Loading test history…')}
          </div>
        ) : (
          <GrowthAreaChart
            data={currentData}
            height={260}
            minVal={0}
            maxVal={100}
            targetValue={currentStats.benchmark ?? undefined}
            targetLabel={isVi ? 'Ngưỡng điểm tổng' : 'Score threshold'}
            colorTheme={activeTab === '2KN' ? 'teal' : 'emerald'}
            valueSuffix="%"
            emptyMessage={isVi ? `Chưa có dữ liệu bài kiểm tra chương Khóa ${activeTab === '2KN' ? '2' : '4'} Kỹ Năng` : `No chapter test data for ${activeTab === '2KN' ? '2' : '4'}-Skill Courses`}
          />
        )}
      </div>
    </div>
  )
}
