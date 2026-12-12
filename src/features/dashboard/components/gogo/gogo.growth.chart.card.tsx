// Component thẻ biểu đồ tăng trưởng điểm số học tập theo khóa 2KN và 4KN hỗ trợ đa ngôn ngữ.
'use client'

import { useState } from 'react'
import { TrendingUp, CheckCircle2, AlertCircle } from 'lucide-react'
import { GrowthAreaChart } from '@/components/growth.area.chart'
import { useLanguage } from '@/hooks/use.language'
import type { GrowthChartDataPoint } from '@/components/growth.area.chart'

export interface GrowthCardStats {
  latestScore: number | null
  avgScore: number | null
  passed: boolean | null
}

interface GogoGrowthChartCardProps {
  data2K: GrowthChartDataPoint[]
  stats2K: GrowthCardStats
  data4K: GrowthChartDataPoint[]
  stats4K: GrowthCardStats
}

export function GogoGrowthChartCard({
  data2K,
  stats2K,
  data4K,
  stats4K,
}: GogoGrowthChartCardProps) {
  const { isVietnamese: isVi } = useLanguage()
  const [activeTab, setActiveTab] = useState<'2KN' | '4KN'>('2KN')

  const currentStats = activeTab === '2KN' ? stats2K : stats4K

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
              ? 'Theo dõi sự bứt phá điểm số qua các bài kiểm tra chương của khóa học'
              : 'Track score progression across course chapter assessments'}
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
            {currentStats.latestScore !== null ? `${currentStats.latestScore}%` : '---'}
          </div>
        </div>

        <div className="space-y-0.5">
          <span className="text-[11px] font-medium text-text-secondary">
            {isVi ? 'Trung bình' : 'Average'}
          </span>
          <div className="text-base font-extrabold text-blue-600 dark:text-blue-400">
            {currentStats.avgScore !== null ? `${currentStats.avgScore}%` : '---'}
          </div>
        </div>

        <div className="space-y-0.5">
          <span className="text-[11px] font-medium text-text-secondary">
            {isVi ? 'Chuẩn đạt' : 'Benchmark'}
          </span>
          <div className="text-base font-extrabold text-text-primary">
            {isVi ? '70% Bài thi' : '70% Chapter Exam'}
          </div>
        </div>

        <div className="space-y-0.5">
          <span className="text-[11px] font-medium text-text-secondary">
            {isVi ? 'Đánh giá chung' : 'Overall Status'}
          </span>
          <div className="flex items-center gap-1.5">
            {currentStats.passed ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isVi ? 'Đạt chuẩn' : 'Passed'}</span>
              </span>
            ) : currentStats.passed === false ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{isVi ? 'Cần học thêm' : 'Needs More Study'}</span>
              </span>
            ) : (
              <span className="text-xs font-medium text-text-tertiary">
                {isVi ? 'Chưa có dữ liệu' : 'No Data Yet'}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="min-h-[260px] w-full">
        {activeTab === '2KN' ? (
          <GrowthAreaChart
            data={data2K}
            height={260}
            minVal={0}
            maxVal={100}
            targetValue={70}
            targetLabel={isVi ? 'Chuẩn đạt (70%)' : 'Benchmark (70%)'}
            colorTheme="teal"
            valueSuffix="%"
            emptyMessage={
              isVi
                ? 'Chưa có dữ liệu bài kiểm tra chương Khóa 2 Kỹ Năng'
                : 'No chapter test data for 2-Skill Course'
            }
          />
        ) : (
          <GrowthAreaChart
            data={data4K}
            height={260}
            minVal={0}
            maxVal={100}
            targetValue={70}
            targetLabel={isVi ? 'Chuẩn đạt (70%)' : 'Benchmark (70%)'}
            colorTheme="emerald"
            valueSuffix="%"
            emptyMessage={
              isVi
                ? 'Chưa có dữ liệu bài kiểm tra chương Khóa 4 Kỹ Năng'
                : 'No chapter test data for 4-Skill Course'
            }
          />
        )}
      </div>
    </div>
  )
}
