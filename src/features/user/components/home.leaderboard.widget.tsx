// Huy hiệu Top 1 Chuỗi & Top 1 Thời gian học tháng kèm Modal Bảng Vàng 2 tab đồng bộ với Mobile.
'use client'

import { useEffect, useState } from 'react'
import { Clock, Crown, Flame, Trophy, X } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import { resolveMediaUrl } from '@/utils/media.utils'
import {
  useMonthlyStudyTimeLeaderboardQuery,
  useTopStreakLeaderboardQuery,
} from '@/features/user/hooks/use.leaderboard.query'

type LeaderboardTab = 'streak' | 'study_time'

interface HomeLeaderboardWidgetProps {
  currentUserId?: string
}

function getInitial(name?: string | null): string {
  const clean = (name || '').trim()
  return clean ? clean.charAt(0).toUpperCase() : 'L'
}

function formatStudyMinutes(totalMinutes: number, isVi: boolean): string {
  const mins = Math.max(0, Math.round(totalMinutes || 0))
  const hours = Math.floor(mins / 60)
  const rem = mins % 60
  if (hours <= 0) {
    return isVi ? `${mins} phút` : `${mins}m`
  }
  if (rem === 0) {
    return isVi ? `${hours} giờ` : `${hours}h`
  }
  return isVi ? `${hours}g ${rem}p` : `${hours}h ${rem}m`
}

function getCurrentMonthLabel(isVi: boolean, monthKey?: string): string {
  if (monthKey && /^\d{4}-\d{2}$/.test(monthKey)) {
    const [year, month] = monthKey.split('-')
    return isVi ? `Tháng ${Number(month)}/${year}` : `${month}/${year}`
  }
  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()
  return isVi ? `Tháng ${month}/${year}` : `${String(month).padStart(2, '0')}/${year}`
}

export function HomeLeaderboardWidget({ currentUserId }: HomeLeaderboardWidgetProps) {
  const { isVietnamese } = useLanguage()
  const isVi = isVietnamese

  const [modalOpen, setModalOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<LeaderboardTab>('streak')
  const [failedUris, setFailedUris] = useState<Record<string, boolean>>({})

  const { leaders: streakLeaders, champion: streakChampion } = useTopStreakLeaderboardQuery(50)
  const { leaders: studyTimeLeaders, champion: studyTimeChampion } =
    useMonthlyStudyTimeLeaderboardQuery(50)

  useEffect(() => {
    if (!modalOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setModalOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [modalOpen])

  if (!streakChampion && !studyTimeChampion) {
    return null
  }

  const streakAvatarUri = resolveMediaUrl(streakChampion?.avatar_url)
  const streakCount = streakChampion?.current_streak ?? streakChampion?.streak_days ?? 0
  const isMeStreakChampion = Boolean(
    currentUserId && streakChampion?.user_id === currentUserId,
  )

  const studyAvatarUri = resolveMediaUrl(studyTimeChampion?.avatar_url)
  const studyMinutes = studyTimeChampion?.study_minutes ?? 0
  const isMeStudyChampion = Boolean(
    currentUserId && studyTimeChampion?.user_id === currentUserId,
  )

  const topEntries = (activeTab === 'streak' ? streakLeaders : studyTimeLeaders).slice(0, 10)
  const monthLabel = getCurrentMonthLabel(isVi, studyTimeLeaders[0]?.month_key)

  const openModalOnTab = (tab: LeaderboardTab) => {
    setActiveTab(tab)
    setModalOpen(true)
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {streakChampion && (
          <button
            type="button"
            onClick={() => openModalOnTab('streak')}
            className="group inline-flex items-center gap-2 rounded-2xl border border-amber-300/80 bg-amber-50/75 px-2.5 py-1.5 text-left transition-all hover:border-amber-400 hover:bg-amber-50 hover:shadow-xs dark:border-amber-500/35 dark:bg-amber-950/25 dark:hover:border-amber-500/55 cursor-pointer"
            title={isVi ? 'Xem Bảng Vàng Chuỗi Ngày Học' : 'View Streak Leaderboard'}
          >
            <div className="relative h-7 w-7 shrink-0 rounded-full p-[1.5px] bg-gradient-to-tr from-amber-500 to-yellow-300">
              <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-amber-700 text-[11px] font-black text-amber-50">
                {streakAvatarUri && !failedUris[streakAvatarUri] ? (
                  <img
                    src={streakAvatarUri}
                    alt={streakChampion.full_name}
                    className="h-full w-full object-cover"
                    onError={() =>
                      setFailedUris((prev) => ({ ...prev, [streakAvatarUri]: true }))
                    }
                  />
                ) : (
                  <span>{getInitial(streakChampion.full_name)}</span>
                )}
              </div>
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-400 text-amber-950 shadow-2xs">
                <Crown size={8} className="fill-amber-950" />
              </span>
            </div>

            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  {isVi ? 'Top 1 chuỗi' : 'Top Streak'}
                </span>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-black text-amber-700 dark:text-amber-300">
                  <Flame size={9} className="fill-amber-500 text-amber-500" />
                  {streakCount}
                </span>
              </div>
              <p className="max-w-[104px] truncate text-[11px] font-bold text-text-primary">
                {isMeStreakChampion
                  ? isVi
                    ? 'Bạn dẫn đầu'
                    : 'You lead'
                  : streakChampion.full_name}
              </p>
            </div>
          </button>
        )}

        <button
          type="button"
          onClick={() => openModalOnTab('study_time')}
          className="group inline-flex items-center gap-2 rounded-2xl border border-sky-300/80 bg-sky-50/75 px-2.5 py-1.5 text-left transition-all hover:border-sky-400 hover:bg-sky-50 hover:shadow-xs dark:border-sky-500/35 dark:bg-sky-950/25 dark:hover:border-sky-500/55 cursor-pointer"
          title={isVi ? 'Xem Bảng Vàng Thời Gian Học Tháng' : 'View Monthly Study Time Leaderboard'}
        >
          <div className="relative h-7 w-7 shrink-0 rounded-full p-[1.5px] bg-gradient-to-tr from-sky-500 to-cyan-300">
            <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-sky-700 text-[11px] font-black text-sky-50">
              {studyTimeChampion && studyAvatarUri && !failedUris[studyAvatarUri] ? (
                <img
                  src={studyAvatarUri}
                  alt={studyTimeChampion.full_name}
                  className="h-full w-full object-cover"
                  onError={() =>
                    setFailedUris((prev) => ({ ...prev, [studyAvatarUri]: true }))
                  }
                />
              ) : studyTimeChampion ? (
                <span>{getInitial(studyTimeChampion.full_name)}</span>
              ) : (
                <Clock size={12} className="text-sky-100" />
              )}
            </div>
            <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-sky-400 text-sky-950 shadow-2xs">
              <Clock size={8} />
            </span>
          </div>

          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-sky-700 dark:text-sky-300">
                {isVi ? 'Top 1 tháng' : 'Top Month'}
              </span>
              <span className="inline-flex items-center rounded-full bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-black text-sky-700 dark:text-sky-300">
                {studyTimeChampion
                  ? formatStudyMinutes(studyMinutes, isVi)
                  : isVi
                    ? '0p'
                    : '0m'}
              </span>
            </div>
            <p className="max-w-[104px] truncate text-[11px] font-bold text-text-primary">
              {studyTimeChampion
                ? isMeStudyChampion
                  ? isVi
                    ? 'Bạn dẫn đầu'
                    : 'You lead'
                  : studyTimeChampion.full_name
                : isVi
                  ? 'Chưa có'
                  : 'No data'}
            </p>
          </div>
        </button>
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isVi ? 'Bảng Vàng Học Tập' : 'Learning Leaderboard'}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => setModalOpen(false)}
            aria-hidden="true"
          />

          <div className="relative z-10 flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between gap-3 border-b border-border/80 px-5 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/15 text-amber-500">
                  <Trophy size={20} />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-base font-black text-text-primary">
                    {activeTab === 'streak'
                      ? isVi
                        ? 'Bảng Vàng Chuỗi Ngày Học'
                        : 'Streak Champions'
                      : isVi
                        ? 'Bảng Vàng Thời Gian Học'
                        : 'Monthly Study Time'}
                  </h3>
                  <p className="truncate text-xs text-text-secondary">
                    {activeTab === 'streak'
                      ? isVi
                        ? 'Những học viên duy trì chuỗi dài nhất hệ thống'
                        : 'Learners with the longest active streaks'
                      : isVi
                        ? `${monthLabel} • Tự động làm mới đầu mỗi tháng`
                        : `${monthLabel} • Resets automatically every month`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={isVi ? 'Đóng' : 'Close'}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-surface-subtle text-text-secondary transition hover:bg-surface-hover hover:text-text-primary cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="px-5 pt-4">
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border/80 bg-surface-subtle p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('streak')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
                    activeTab === 'streak'
                      ? 'bg-orange-500/15 text-orange-600 ring-1 ring-orange-400/40 dark:text-orange-300'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <Flame
                    size={14}
                    className={activeTab === 'streak' ? 'fill-orange-500 text-orange-500' : ''}
                  />
                  <span>{isVi ? 'Chuỗi ngày học' : 'Streak'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('study_time')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
                    activeTab === 'study_time'
                      ? 'bg-sky-500/15 text-sky-600 ring-1 ring-sky-400/40 dark:text-sky-300'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <Clock size={14} />
                  <span>{isVi ? 'Thời gian học' : 'Study Time'}</span>
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto px-5 py-4">
              {topEntries.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface-subtle/50 px-4 py-10 text-center">
                  <Clock size={26} className="text-text-tertiary" />
                  <p className="mt-3 text-sm font-extrabold text-text-primary">
                    {isVi
                      ? 'Chưa có dữ liệu tháng này'
                      : 'No study time recorded this month'}
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-text-secondary">
                    {isVi
                      ? 'Hoàn thành bài học hoặc luyện tập hôm nay để lên bảng vàng tháng này!'
                      : 'Complete a lesson or practice session today to join this month’s board!'}
                  </p>
                </div>
              ) : (
                topEntries.map((entry, idx) => {
                  const uri = resolveMediaUrl(entry.avatar_url)
                  const streak = entry.current_streak ?? entry.streak_days ?? 0
                  const entryStudyMinutes = entry.study_minutes ?? 0
                  const isMe = Boolean(currentUserId && entry.user_id === currentUserId)
                  const isFirst = idx === 0
                  const rankRingClass =
                    idx === 0
                      ? 'border-amber-400'
                      : idx === 1
                        ? 'border-slate-300'
                        : idx === 2
                          ? 'border-orange-400'
                          : 'border-border'

                  return (
                    <div
                      key={`${activeTab}-${entry.user_id || String(idx)}`}
                      className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition ${
                        isFirst
                          ? 'border-amber-400/50 bg-amber-50/70 dark:bg-amber-950/20'
                          : isMe
                            ? 'border-primary/45 bg-primary/5'
                            : 'border-border/80 bg-surface-subtle/40'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex w-7 shrink-0 items-center justify-center">
                          {isFirst ? (
                            <Crown size={18} className="fill-amber-400 text-amber-500" />
                          ) : (
                            <span
                              className={`text-xs font-black tabular-nums ${
                                idx === 1
                                  ? 'text-slate-500 dark:text-slate-300'
                                  : idx === 2
                                    ? 'text-orange-500'
                                    : 'text-text-tertiary'
                              }`}
                            >
                              #{idx + 1}
                            </span>
                          )}
                        </div>

                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-surface-subtle text-sm font-black text-text-primary ${rankRingClass}`}
                        >
                          {uri && !failedUris[uri] ? (
                            <img
                              src={uri}
                              alt={entry.full_name}
                              className="h-full w-full object-cover"
                              onError={() =>
                                setFailedUris((prev) => ({ ...prev, [uri]: true }))
                              }
                            />
                          ) : (
                            <span>{getInitial(entry.full_name)}</span>
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-extrabold text-text-primary">
                              {entry.full_name}
                            </span>
                            {isMe && (
                              <span className="shrink-0 rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-black text-primary">
                                {isVi ? 'Bạn' : 'You'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {activeTab === 'streak' ? (
                        <div
                          className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-black tabular-nums ${
                            isFirst
                              ? 'border-amber-400/50 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'border-orange-300/60 bg-orange-500/10 text-orange-600 dark:border-orange-500/30 dark:text-orange-300'
                          }`}
                        >
                          <Flame size={13} className="fill-orange-500 text-orange-500" />
                          <span>
                            {streak} {isVi ? 'ngày' : 'd'}
                          </span>
                        </div>
                      ) : (
                        <div
                          className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-black tabular-nums ${
                            isFirst
                              ? 'border-amber-400/50 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'border-sky-300/60 bg-sky-500/10 text-sky-700 dark:border-sky-500/30 dark:text-sky-300'
                          }`}
                        >
                          <Clock size={13} />
                          <span>{formatStudyMinutes(entryStudyMinutes, isVi)}</span>
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
