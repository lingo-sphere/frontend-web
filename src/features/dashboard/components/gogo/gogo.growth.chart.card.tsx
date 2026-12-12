// Component thẻ biểu đồ tăng trưởng điểm số học tập theo khóa 2KN và 4KN hỗ trợ đa ngôn ngữ.
'use client'

import { useState, type ReactNode } from 'react'
import {
  Activity,
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Target,
  TrendingUp,
} from 'lucide-react'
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

  const ready = !isLoading && !isError
  const latestDelta =
    ready && currentData.length >= 2
      ? Math.round((currentData[currentData.length - 1].value - currentData[currentData.length - 2].value) * 10) / 10
      : null

  const tabs: Array<{ key: '2KN' | '4KN'; label: string }> = [
    { key: '2KN', label: isVi ? 'Khóa 2KN' : '2-Skill' },
    { key: '4KN', label: isVi ? 'Khóa 4KN' : '4-Skill' },
  ]

  return (
    <div className="relative flex flex-col overflow-hidden rounded-3xl border border-border bg-surface p-5 shadow-xs sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-blue-100/50 blur-3xl dark:bg-blue-900/20"
      />

      <div className="relative mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/25">
            <TrendingUp className="size-5" />
          </span>
          <div>
            <h3 className="text-base font-bold leading-tight text-text-primary">
              {isVi ? 'Biểu đồ phát triển năng lực' : 'Competency Growth Chart'}
            </h3>
            <p className="mt-0.5 text-xs text-text-secondary">
              {isVi
                ? 'Điểm nội bộ 0–100 qua từng lượt kiểm tra đầu và cuối chương'
                : 'Internal scores (0–100) across pre- and post-chapter attempts'}
            </p>
          </div>
        </div>

        <div className="relative grid grid-cols-2 rounded-2xl border border-border bg-surface-subtle p-1">
          <span
            aria-hidden="true"
            className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-xl bg-surface shadow-sm ring-1 ring-border/60 transition-transform duration-300 ease-out"
            style={{ transform: activeTab === '4KN' ? 'translateX(100%)' : 'translateX(0)' }}
          />
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              aria-pressed={activeTab === tab.key}
              className={`relative z-10 cursor-pointer px-4 py-1.5 text-xs font-bold transition-colors ${
                activeTab === tab.key ? 'text-primary' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative mb-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile
          icon={<Activity className="size-4" />}
          tone="slate"
          label={isVi ? 'Điểm gần nhất' : 'Latest score'}
          value={ready && currentStats.latestScore !== null ? `${currentStats.latestScore}%` : '—'}
          extra={
            latestDelta !== null && latestDelta !== 0 ? (
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                  latestDelta > 0
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                }`}
              >
                {latestDelta > 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                {Math.abs(latestDelta)}
              </span>
            ) : null
          }
        />
        <StatTile
          icon={<BarChart3 className="size-4" />}
          tone="blue"
          label={isVi ? 'TB các lượt thi' : 'Attempt average'}
          value={ready && currentStats.avgScore !== null ? `${currentStats.avgScore}%` : '—'}
        />
        <StatTile
          icon={<Target className="size-4" />}
          tone="amber"
          label={isVi ? 'Ngưỡng điểm tổng' : 'Score threshold'}
          value={
            !ready || !currentStats.totalTests
              ? '—'
              : currentStats.benchmark !== null
                ? `${currentStats.benchmark}%`
                : isVi
                  ? 'Theo từng bài'
                  : 'Per test'
          }
        />
        <StatTile
          icon={
            ready && currentStats.passed === false ? (
              <AlertCircle className="size-4" />
            ) : (
              <CheckCircle2 className="size-4" />
            )
          }
          tone={ready && currentStats.passed ? 'emerald' : ready && currentStats.passed === false ? 'rose' : 'slate'}
          label={isVi ? 'Lượt gần nhất' : 'Latest result'}
          value={
            ready && currentStats.passed
              ? isVi
                ? 'Đạt chuẩn'
                : 'Passed'
              : ready && currentStats.passed === false
                ? isVi
                  ? 'Cần học thêm'
                  : 'Needs study'
                : isError
                  ? isVi
                    ? 'Lỗi tải'
                    : 'Load error'
                  : isLoading
                    ? isVi
                      ? 'Đang tải'
                      : 'Loading'
                    : isVi
                      ? 'Chưa có dữ liệu'
                      : 'No data yet'
          }
          small
        />
      </div>

      <div className="relative min-h-[260px] w-full">
        {isLoading || isError ? (
          <div
            role="status"
            className="flex min-h-[260px] items-center justify-center rounded-2xl border border-dashed border-border px-5 text-center text-sm text-text-secondary"
          >
            {isError
              ? isVi
                ? 'Chưa tải được lịch sử bài thi. Vui lòng thử lại.'
                : 'Could not load test history. Please try again.'
              : isVi
                ? 'Đang tải lịch sử bài thi…'
                : 'Loading test history…'}
          </div>
        ) : (
          <GrowthAreaChart
            key={activeTab}
            data={currentData}
            height={280}
            minVal={0}
            maxVal={100}
            yAxisTicks={[0, 25, 50, 75, 100]}
            targetValue={currentStats.benchmark ?? undefined}
            targetLabel={isVi ? 'Ngưỡng điểm tổng' : 'Score threshold'}
            colorTheme={activeTab === '2KN' ? 'teal' : 'emerald'}
            valueSuffix="%"
            emptyMessage={
              isVi
                ? `Chưa có dữ liệu bài kiểm tra chương Khóa ${activeTab === '2KN' ? '2' : '4'} Kỹ Năng`
                : `No chapter test data for ${activeTab === '2KN' ? '2' : '4'}-Skill Courses`
            }
          />
        )}
      </div>
    </div>
  )
}

const TILE_TONES = {
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  blue: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300',
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300',
} as const

const TILE_VALUE = {
  slate: 'text-text-primary',
  blue: 'text-blue-600 dark:text-blue-400',
  amber: 'text-text-primary',
  emerald: 'text-emerald-600 dark:text-emerald-400',
  rose: 'text-rose-600 dark:text-rose-400',
} as const

function StatTile({
  icon,
  tone,
  label,
  value,
  extra,
  small = false,
}: {
  icon: ReactNode
  tone: keyof typeof TILE_TONES
  label: string
  value: string
  extra?: ReactNode
  small?: boolean
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border/80 bg-surface-subtle/50 p-3 transition-colors hover:bg-surface-subtle">
      <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${TILE_TONES[tone]}`}>{icon}</span>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-medium text-text-secondary">{label}</p>
        <div className="flex items-center gap-1.5">
          <span
            className={`truncate font-extrabold tabular-nums ${small ? 'text-sm' : 'text-lg leading-tight'} ${TILE_VALUE[tone]}`}
          >
            {value}
          </span>
          {extra}
        </div>
      </div>
    </div>
  )
}
