// Thẻ bảng xếp hạng học viên (Chuỗi ngày học / Thời gian học tháng) kèm bục Top 3 và danh sách xếp hạng chi tiết.
'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp, Clock, Crown, Flame, Medal, RotateCcw, Trophy } from 'lucide-react'
import { resolveMediaUrl } from '@/utils/media.utils'
import { Button } from '@/components/button'
import type { LeaderboardEntry } from '@/features/user/services/user.service'

export type LeaderboardBoardType = 'streak' | 'study_time'

interface LeaderboardBoardCardProps {
  type: LeaderboardBoardType
  leaders: LeaderboardEntry[]
  currentUserId?: string
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  isVietnamese: boolean
  monthLabel?: string
  onStartLearning?: () => void
}

function getInitial(name?: string | null): string {
  const clean = (name || '').trim()
  return clean ? clean.charAt(0).toUpperCase() : 'L'
}

export function formatStudyMinutes(totalMinutes: number, isVi: boolean): string {
  const mins = Math.max(0, Math.round(totalMinutes || 0))
  const hours = Math.floor(mins / 60)
  const rem = mins % 60
  if (hours <= 0) return isVi ? `${mins} phút` : `${mins}m`
  if (rem === 0) return isVi ? `${hours} giờ` : `${hours}h`
  return isVi ? `${hours}g ${rem}p` : `${hours}h ${rem}m`
}

export function getCurrentMonthLabel(isVi: boolean, monthKey?: string): string {
  if (monthKey && /^\d{4}-\d{2}$/.test(monthKey)) {
    const [year, month] = monthKey.split('-')
    return isVi ? `Tháng ${Number(month)}/${year}` : `${month}/${year}`
  }
  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()
  return isVi ? `Tháng ${month}/${year}` : `${String(month).padStart(2, '0')}/${year}`
}

function AvatarCircle({
  uri,
  name,
  sizeClass,
  ringClass,
  fallbackBgClass,
  failedUris,
  onFail,
}: {
  uri?: string | null
  name?: string | null
  sizeClass: string
  ringClass: string
  fallbackBgClass: string
  failedUris: Record<string, boolean>
  onFail: (url: string) => void
}) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 font-black ${sizeClass} ${ringClass} ${fallbackBgClass}`}
    >
      {uri && !failedUris[uri] ? (
        <img
          src={uri}
          alt={name || 'Learner'}
          className="h-full w-full object-cover"
          onError={() => onFail(uri)}
        />
      ) : (
        <span>{getInitial(name)}</span>
      )}
    </div>
  )
}

export function LeaderboardBoardCard({
  type,
  leaders,
  currentUserId,
  isLoading,
  isError,
  onRetry,
  isVietnamese: isVi,
  monthLabel,
  onStartLearning,
}: LeaderboardBoardCardProps) {
  const [expanded, setExpanded] = useState(false)
  const [failedUris, setFailedUris] = useState<Record<string, boolean>>({})

  const isStreak = type === 'streak'
  const visibleLimit = expanded ? 50 : 10
  const topThree = leaders.slice(0, 3)
  const restLeaders = leaders.slice(3, visibleLimit)
  const hasMore = leaders.length > 10

  const myIndex = currentUserId
    ? leaders.findIndex((item) => item.user_id === currentUserId)
    : -1
  const myEntry = myIndex >= 0 ? leaders[myIndex] : null
  const showPinnedMe = Boolean(myEntry && myIndex >= visibleLimit)

  const markUriFailed = (url: string) => {
    setFailedUris((prev) => (prev[url] ? prev : { ...prev, [url]: true }))
  }

  const formatMetric = (entry: LeaderboardEntry) => {
    if (isStreak) {
      const days = entry.current_streak ?? entry.streak_days ?? 0
      return `${days} ${isVi ? 'ngày' : 'd'}`
    }
    return formatStudyMinutes(entry.study_minutes ?? 0, isVi)
  }

  const podiumOrder: Array<{ entry: LeaderboardEntry; rank: 1 | 2 | 3 }> = []
  if (topThree[1]) podiumOrder.push({ entry: topThree[1], rank: 2 })
  if (topThree[0]) podiumOrder.push({ entry: topThree[0], rank: 1 })
  if (topThree[2]) podiumOrder.push({ entry: topThree[2], rank: 3 })

  return (
    <section
      aria-label={
        isStreak
          ? isVi
            ? 'Bảng xếp hạng chuỗi ngày học'
            : 'Streak Leaderboard'
          : isVi
            ? 'Bảng xếp hạng thời gian học tháng'
            : 'Monthly Study Time Leaderboard'
      }
      className="flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-xs"
    >
      {/* Header */}
      <div
        className={`flex items-start justify-between gap-3 border-b border-border/80 px-5 py-4 sm:px-6 ${
          isStreak
            ? 'bg-gradient-to-r from-amber-500/[0.08] via-orange-500/[0.04] to-transparent dark:from-amber-500/[0.12] dark:via-orange-500/[0.05]'
            : 'bg-gradient-to-r from-sky-500/[0.08] via-blue-500/[0.04] to-transparent dark:from-sky-500/[0.12] dark:via-blue-500/[0.05]'
        }`}
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border shadow-2xs ${
              isStreak
                ? 'border-amber-400/40 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                : 'border-sky-400/40 bg-sky-500/15 text-sky-600 dark:text-sky-300'
            }`}
          >
            {isStreak ? (
              <Flame className="h-5 w-5 fill-current" />
            ) : (
              <Clock className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold tracking-tight text-text-primary sm:text-lg">
              {isStreak
                ? isVi
                  ? 'Chuỗi ngày học'
                  : 'Study Streak'
                : isVi
                  ? 'Thời gian học tháng'
                  : 'Monthly Study Time'}
            </h2>
            <p className="mt-0.5 truncate text-xs text-text-secondary">
              {isStreak
                ? isVi
                  ? 'Những học viên duy trì chuỗi ngày học bền bỉ nhất'
                  : 'Learners maintaining the longest active streaks'
                : isVi
                  ? `${monthLabel || getCurrentMonthLabel(true)} · Tự động làm mới đầu mỗi tháng`
                  : `${monthLabel || getCurrentMonthLabel(false)} · Resets automatically each month`}
            </p>
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold tabular-nums ${
            isStreak
              ? 'border-amber-300/70 bg-amber-50 text-amber-700 dark:border-amber-500/35 dark:bg-amber-950/40 dark:text-amber-300'
              : 'border-sky-300/70 bg-sky-50 text-sky-700 dark:border-sky-500/35 dark:bg-sky-950/40 dark:text-sky-300'
          }`}
        >
          {isStreak
            ? isVi
              ? `Top ${Math.min(leaders.length || 50, 50)}`
              : `Top ${Math.min(leaders.length || 50, 50)}`
            : monthLabel || getCurrentMonthLabel(isVi)}
        </span>
      </div>

      {/* Body */}
      <div className="flex-1 p-5 sm:p-6">
        {isLoading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="h-36 animate-pulse rounded-2xl border border-border/60 bg-surface-subtle/70"
                />
              ))}
            </div>
            <div className="space-y-2.5">
              {[0, 1, 2, 3, 4].map((row) => (
                <div
                  key={row}
                  className="h-14 animate-pulse rounded-2xl border border-border/60 bg-surface-subtle/60"
                />
              ))}
            </div>
          </div>
        ) : isError ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface-subtle/50 px-4 py-10 text-center"
          >
            <p className="text-sm font-bold text-text-primary">
              {isVi ? 'Không thể tải bảng xếp hạng' : 'Could not load leaderboard'}
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              {isVi
                ? 'Vui lòng thử tải lại sau ít giây.'
                : 'Please try refreshing in a moment.'}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="mt-4 gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {isVi ? 'Thử lại' : 'Retry'}
            </Button>
          </div>
        ) : leaders.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface-subtle/40 px-5 py-12 text-center">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                isStreak
                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-300'
                  : 'bg-sky-500/10 text-sky-600 dark:text-sky-300'
              }`}
            >
              {isStreak ? <Trophy className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
            </div>
            <p className="mt-3 text-sm font-extrabold text-text-primary">
              {isStreak
                ? isVi
                  ? 'Chưa có dữ liệu chuỗi ngày học'
                  : 'No streak rankings yet'
                : isVi
                  ? 'Chưa có dữ liệu thời gian học tháng này'
                  : 'No study time recorded this month'}
            </p>
            <p className="mt-1 max-w-xs text-xs text-text-secondary">
              {isVi
                ? 'Hoàn thành một bài học hoặc bài luyện tập hôm nay để ghi tên lên bảng xếp hạng!'
                : 'Complete a lesson or practice session today to appear on the leaderboard!'}
            </p>
            {onStartLearning && (
              <Button size="sm" onClick={onStartLearning} className="mt-4">
                {isVi ? 'Bắt đầu luyện tập' : 'Start practicing'}
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {/* Top 3 Podium */}
            {podiumOrder.length > 0 && (
              <div
                className={`grid gap-3 items-end ${
                  podiumOrder.length === 1
                    ? 'grid-cols-1 max-w-[220px] mx-auto'
                    : podiumOrder.length === 2
                      ? 'grid-cols-2'
                      : 'grid-cols-3'
                }`}
              >
                {podiumOrder.map(({ entry, rank }) => {
                  const uri = resolveMediaUrl(entry.avatar_url)
                  const isMe = Boolean(currentUserId && entry.user_id === currentUserId)
                  const isFirst = rank === 1
                  const isSecond = rank === 2

                  const cardToneClass = isFirst
                    ? 'border-amber-300/90 bg-gradient-to-b from-amber-50/90 via-amber-50/40 to-surface dark:border-amber-500/45 dark:from-amber-950/35 dark:via-amber-950/15 dark:to-surface pt-5 pb-4'
                    : isSecond
                      ? 'border-slate-300/80 bg-gradient-to-b from-slate-100/80 to-surface dark:border-slate-600/60 dark:from-slate-800/50 dark:to-surface py-3.5'
                      : 'border-orange-300/70 bg-gradient-to-b from-orange-50/70 to-surface dark:border-orange-500/35 dark:from-orange-950/25 dark:to-surface py-3.5'

                  const ringClass = isFirst
                    ? 'border-amber-400 shadow-sm shadow-amber-400/25'
                    : isSecond
                      ? 'border-slate-400/90'
                      : 'border-orange-400/90'

                  const badgeClass = isFirst
                    ? 'bg-amber-400 text-amber-950'
                    : isSecond
                      ? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-100'
                      : 'bg-orange-200 text-orange-900 dark:bg-orange-900/70 dark:text-orange-200'

                  return (
                    <div
                      key={`${type}-podium-${entry.user_id || rank}`}
                      className={`relative flex flex-col items-center rounded-2xl border px-2.5 text-center transition-colors ${cardToneClass} ${
                        isMe ? 'ring-2 ring-primary/35' : ''
                      }`}
                    >
                      <div className="relative">
                        {isFirst && (
                          <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 text-amber-500">
                            <Crown className="h-4 w-4 fill-amber-400" />
                          </span>
                        )}
                        <AvatarCircle
                          uri={uri}
                          name={entry.full_name}
                          sizeClass={isFirst ? 'h-14 w-14 text-base' : 'h-11 w-11 text-sm'}
                          ringClass={ringClass}
                          fallbackBgClass={
                            isFirst
                              ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-100'
                              : 'bg-surface-subtle text-text-primary'
                          }
                          failedUris={failedUris}
                          onFail={markUriFailed}
                        />
                        <span
                          className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-black tabular-nums shadow-2xs ${badgeClass}`}
                        >
                          {rank}
                        </span>
                      </div>

                      <div className="mt-3 flex w-full items-center justify-center gap-1">
                        <p className="truncate text-xs font-extrabold text-text-primary sm:text-[13px]">
                          {entry.full_name}
                        </p>
                        {isMe && (
                          <span className="shrink-0 rounded bg-primary/15 px-1 py-0.5 text-[9px] font-black text-primary">
                            {isVi ? 'Bạn' : 'You'}
                          </span>
                        )}
                      </div>

                      <div
                        className={`mt-2 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-black tabular-nums ${
                          isStreak
                            ? 'border-orange-300/60 bg-orange-500/10 text-orange-700 dark:border-orange-500/35 dark:text-orange-300'
                            : 'border-sky-300/60 bg-sky-500/10 text-sky-700 dark:border-sky-500/35 dark:text-sky-300'
                        }`}
                      >
                        {isStreak ? (
                          <Flame className="h-3 w-3 fill-orange-500 text-orange-500" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        <span>{formatMetric(entry)}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Remaining Ranked Rows (#4+) */}
            {restLeaders.length > 0 && (
              <div className="space-y-2">
                {restLeaders.map((entry, idx) => {
                  const rank = idx + 4
                  const uri = resolveMediaUrl(entry.avatar_url)
                  const isMe = Boolean(currentUserId && entry.user_id === currentUserId)
                  const longest = entry.longest_streak ?? 0
                  const current = entry.current_streak ?? entry.streak_days ?? 0

                  return (
                    <div
                      key={`${type}-row-${entry.user_id || rank}`}
                      className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition-colors ${
                        isMe
                          ? 'border-primary/45 bg-primary/[0.06]'
                          : 'border-border/75 bg-surface-subtle/35 hover:border-border hover:bg-surface-subtle/70'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="w-7 shrink-0 text-center text-xs font-black tabular-nums text-text-tertiary">
                          #{rank}
                        </span>

                        <AvatarCircle
                          uri={uri}
                          name={entry.full_name}
                          sizeClass="h-9 w-9 text-xs"
                          ringClass={isMe ? 'border-primary/60' : 'border-border'}
                          fallbackBgClass="bg-surface text-text-primary"
                          failedUris={failedUris}
                          onFail={markUriFailed}
                        />

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[13px] font-bold text-text-primary">
                              {entry.full_name}
                            </span>
                            {isMe && (
                              <span className="shrink-0 rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-black text-primary">
                                {isVi ? 'Bạn' : 'You'}
                              </span>
                            )}
                          </div>
                          {isStreak && longest > current && (
                            <p className="text-[11px] text-text-tertiary tabular-nums">
                              {isVi ? `Kỷ lục: ${longest} ngày` : `Best: ${longest}d`}
                            </p>
                          )}
                        </div>
                      </div>

                      <div
                        className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-extrabold tabular-nums ${
                          isStreak
                            ? 'border-orange-300/50 bg-orange-500/10 text-orange-700 dark:border-orange-500/30 dark:text-orange-300'
                            : 'border-sky-300/50 bg-sky-500/10 text-sky-700 dark:border-sky-500/30 dark:text-sky-300'
                        }`}
                      >
                        {isStreak ? (
                          <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
                        ) : (
                          <Clock className="h-3.5 w-3.5" />
                        )}
                        <span>{formatMetric(entry)}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Pinned Current User Row when outside visible slice */}
            {showPinnedMe && myEntry && (
              <div className="border-t border-dashed border-border pt-3">
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary/45 bg-primary/[0.06] px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex w-7 shrink-0 items-center justify-center text-xs font-black tabular-nums text-primary">
                      #{myIndex + 1}
                    </span>
                    <AvatarCircle
                      uri={resolveMediaUrl(myEntry.avatar_url)}
                      name={myEntry.full_name}
                      sizeClass="h-9 w-9 text-xs"
                      ringClass="border-primary/60"
                      fallbackBgClass="bg-surface text-text-primary"
                      failedUris={failedUris}
                      onFail={markUriFailed}
                    />
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-[13px] font-bold text-text-primary">
                        {myEntry.full_name}
                      </span>
                      <span className="shrink-0 rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-black text-primary">
                        {isVi ? 'Bạn' : 'You'}
                      </span>
                    </div>
                  </div>
                  <div
                    className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-extrabold tabular-nums ${
                      isStreak
                        ? 'border-orange-300/50 bg-orange-500/10 text-orange-700 dark:border-orange-500/30 dark:text-orange-300'
                        : 'border-sky-300/50 bg-sky-500/10 text-sky-700 dark:border-sky-500/30 dark:text-sky-300'
                    }`}
                  >
                    <Medal className="h-3.5 w-3.5" />
                    <span>{formatMetric(myEntry)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Show More / Less */}
            {hasMore && (
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-border/80 bg-surface-subtle/50 py-2 text-xs font-bold text-text-secondary transition-colors hover:border-border hover:bg-surface-hover hover:text-text-primary cursor-pointer"
              >
                {expanded ? (
                  <>
                    <ChevronUp className="h-4 w-4" />
                    <span>{isVi ? 'Thu gọn Top 10' : 'Show Top 10'}</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4" />
                    <span>
                      {isVi
                        ? `Xem thêm (Top ${leaders.length})`
                        : `Show all (Top ${leaders.length})`}
                    </span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
