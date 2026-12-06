// Component tiêu đề trang và bộ lọc thời gian theo phong cách thiết kế Cuba Dashboard hỗ trợ đa ngôn ngữ.
'use client'

import { ChevronRight } from 'lucide-react'
import { AppSelect } from '@/components/select'
import { useLanguage } from '@/hooks/use.language'
import type { User } from '@/types/api.types'
import { HomeLeaderboardWidget } from '@/features/user/components/home.leaderboard.widget'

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
  user,
  selectedPeriod = 'today',
  onPeriodChange,
}: GogoWelcomeHeroProps) {
  const { isVietnamese } = useLanguage()
  const isVi = isVietnamese

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div>
        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-text-primary">
          {isVi ? 'Bảng Phân Tích Năng Lực Học Tập' : 'Learning Competency Analytics'}
        </h1>
        <p className="text-xs text-text-secondary mt-0.5 flex items-center gap-1.5">
          <span>{isVi ? 'Trang chủ' : 'Home'}</span>
          <ChevronRight className="w-3 h-3 text-text-tertiary" />
          <span className="font-semibold text-primary">
            {isVi ? 'Phân tích năng lực học tập' : 'Learning Competency Analytics'}
          </span>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
        <HomeLeaderboardWidget currentUserId={user?.user_id} />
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
