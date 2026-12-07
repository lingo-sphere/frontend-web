// Trang Bảng xếp hạng học tập hiển thị đồng thời 2 bảng: Chuỗi ngày học và Thời gian học tháng.
'use client'

import { Clock, Flame, RefreshCw } from 'lucide-react'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useLanguage } from '@/hooks/use.language'
import { useNavigate } from '@/lib/navigation'
import {
  useMonthlyStudyTimeLeaderboardQuery,
  useTopStreakLeaderboardQuery,
} from '@/features/user/hooks/use.leaderboard.query'
import {
  formatStudyMinutes,
  getCurrentMonthLabel,
  LeaderboardBoardCard,
} from '@/features/user/components/leaderboard.board.card'

export default function LeaderboardAppPage() {
  const { isVietnamese } = useLanguage()
  const isVi = isVietnamese
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const currentUserId = user?.user_id

  const streakQuery = useTopStreakLeaderboardQuery(50)
  const studyTimeQuery = useMonthlyStudyTimeLeaderboardQuery(50)

  const monthLabel = getCurrentMonthLabel(isVi, studyTimeQuery.leaders[0]?.month_key)
  const isRefreshing = streakQuery.isFetching || studyTimeQuery.isFetching

  const myStreakRank = currentUserId
    ? streakQuery.leaders.findIndex((entry) => entry.user_id === currentUserId) + 1
    : 0
  const myStreakEntry = myStreakRank > 0 ? streakQuery.leaders[myStreakRank - 1] : null

  const myStudyRank = currentUserId
    ? studyTimeQuery.leaders.findIndex((entry) => entry.user_id === currentUserId) + 1
    : 0
  const myStudyEntry = myStudyRank > 0 ? studyTimeQuery.leaders[myStudyRank - 1] : null

  const handleRefresh = () => {
    void Promise.all([streakQuery.refetch(), studyTimeQuery.refetch()])
  }

  return (
    <main className="w-full space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      {/* Header gọn đồng bộ toàn hệ thống */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">
          {isVi ? 'Bảng xếp hạng' : 'Leaderboard'}
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          {myStreakEntry && (
            <div className="inline-flex items-center gap-1.5 rounded-2xl border border-amber-300/70 bg-amber-50/75 px-3 py-1.5 text-xs font-bold text-amber-800 dark:border-amber-500/35 dark:bg-amber-950/30 dark:text-amber-200 tabular-nums">
              <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
              <span>
                {isVi ? `Chuỗi: #${myStreakRank}` : `Streak: #${myStreakRank}`} (
                {myStreakEntry.current_streak ?? 0}
                {isVi ? ' ngày' : 'd'})
              </span>
            </div>
          )}

          {myStudyEntry && (
            <div className="inline-flex items-center gap-1.5 rounded-2xl border border-sky-300/70 bg-sky-50/75 px-3 py-1.5 text-xs font-bold text-sky-800 dark:border-sky-500/35 dark:bg-sky-950/30 dark:text-sky-200 tabular-nums">
              <Clock className="h-3.5 w-3.5 text-sky-600 dark:text-sky-300" />
              <span>
                {isVi ? `Tháng: #${myStudyRank}` : `Month: #${myStudyRank}`} (
                {formatStudyMinutes(myStudyEntry.study_minutes ?? 0, isVi)})
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            aria-label={isVi ? 'Làm mới bảng xếp hạng' : 'Refresh leaderboard'}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-bold text-text-secondary shadow-2xs transition-colors hover:border-border-hover hover:bg-surface-hover hover:text-text-primary disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isVi ? 'Làm mới' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* 2 Bảng xếp hạng đặt cạnh nhau */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2 items-start">
        <LeaderboardBoardCard
          type="streak"
          leaders={streakQuery.leaders}
          currentUserId={currentUserId}
          isLoading={streakQuery.isPending}
          isError={streakQuery.isError}
          onRetry={() => void streakQuery.refetch()}
          isVietnamese={isVi}
          onStartLearning={() => navigate('/practice')}
        />

        <LeaderboardBoardCard
          type="study_time"
          leaders={studyTimeQuery.leaders}
          currentUserId={currentUserId}
          isLoading={studyTimeQuery.isPending}
          isError={studyTimeQuery.isError}
          onRetry={() => void studyTimeQuery.refetch()}
          isVietnamese={isVi}
          monthLabel={monthLabel}
          onStartLearning={() => navigate('/practice')}
        />
      </div>
    </main>
  )
}
