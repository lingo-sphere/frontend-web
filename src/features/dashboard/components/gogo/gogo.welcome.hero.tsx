// Component tiêu đề trang và bộ lọc thời gian theo phong cách thiết kế Cuba Dashboard hỗ trợ đa ngôn ngữ.
'use client'

import { AppSelect } from '@/components/select'
import { useLanguage } from '@/hooks/use.language'
import type { User } from '@/types/api.types'

interface GogoWelcomeHeroProps {
  user?: User | null
  targetScore?: number
  currentStreak?: number
  selectedPeriod?: string
  onPeriodChange?: (period: string) => void
  onPractice?: () => void
  onVocab?: () => void
}

export function GogoWelcomeHero({
  selectedPeriod = 'today',
  onPeriodChange,
}: GogoWelcomeHeroProps) {
  const { isVietnamese } = useLanguage()
  const isVi = isVietnamese

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">
        {isVi ? 'Bảng Phân Tích Năng Lực Học Tập' : 'Learning Competency Analytics'}
      </h1>

      <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
        <AppSelect
          value={selectedPeriod}
          onChange={(val) => onPeriodChange?.(val)}
          options={[
            { value: 'today', label: isVi ? 'Hôm nay' : 'Today' },
            { value: '7d', label: isVi ? 'Tuần này (7 ngày)' : 'This week (7 days)' },
            { value: '30d', label: isVi ? 'Tháng này (30 ngày)' : 'This month (30 days)' },
            { value: '90d', label: isVi ? '90 ngày qua' : 'Last 90 days' },
            { value: 'all', label: isVi ? 'Toàn thời gian' : 'All time' },
          ]}
          size="sm"
          ariaLabel={isVi ? 'Chọn khoảng thời gian phân tích' : 'Select analysis period'}
          triggerClassName="rounded-2xl border-border bg-surface px-3.5 py-1.5 shadow-2xs font-semibold"
        />
      </div>
    </div>
  )
}
