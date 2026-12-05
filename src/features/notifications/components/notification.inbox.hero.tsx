// Khối đầu trang trung tâm thông báo với thống kê nhanh và thao tác đánh dấu đã đọc.
'use client'

import { BellRing, CheckCheck, CheckCircle2, SlidersHorizontal } from 'lucide-react'

interface NotificationInboxHeroProps {
  title: string
  markAllLabel: string
  totalCount: number
  unreadCount: number
  isVietnamese: boolean
  isAuthenticated: boolean
  isMarkingAll: boolean
  onMarkAllAsRead: () => void
  onOpenSettings: () => void
}

export function NotificationInboxHero({
  title,
  markAllLabel,
  totalCount,
  unreadCount,
  isVietnamese,
  isAuthenticated,
  isMarkingAll,
  onMarkAllAsRead,
  onOpenSettings,
}: NotificationInboxHeroProps) {
  const readCount = Math.max(0, totalCount - unreadCount)

  return (
    <section className="relative overflow-hidden rounded-[28px] border border-border/85 bg-card shadow-sm">
      <div className="h-1 w-full bg-gradient-to-r from-[#232DC4] via-[#4f46e5] to-[#0ea5e9]" />

      <div className="relative flex flex-col justify-between gap-5 bg-gradient-to-r from-indigo-50/75 via-card to-sky-50/55 px-5 py-5 sm:px-7 sm:py-6 xl:flex-row xl:items-center dark:from-indigo-950/35 dark:via-card dark:to-sky-950/25">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-indigo-400/15 blur-3xl" />

        <div className="relative flex items-start gap-4">
          <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#232DC4] via-[#4f46e5] to-[#6366f1] text-white shadow-md shadow-indigo-600/25">
            <BellRing size={24} strokeWidth={2.1} />
          </div>

          <div className="min-w-0 space-y-1">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
              {isVietnamese ? 'Trung tâm thông báo' : 'Notification Center'}
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-black tracking-tight text-text-primary sm:text-2xl">
                {title}
              </h1>
              {isAuthenticated && unreadCount > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/90 bg-indigo-50 px-2.5 py-0.5 text-xs font-extrabold text-indigo-700 tabular-nums dark:border-indigo-800/60 dark:bg-indigo-950/70 dark:text-indigo-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                  <span>
                    {unreadCount} {isVietnamese ? 'chưa đọc' : 'unread'}
                  </span>
                </span>
              )}
              {isAuthenticated && unreadCount === 0 && totalCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/90 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <CheckCircle2 size={12} />
                  <span>{isVietnamese ? 'Đã đọc tất cả' : 'All caught up'}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-text-secondary sm:text-[13px]">
              {isVietnamese
                ? 'Theo dõi kết quả chấm bài, nhắc nhở ôn tập và cập nhật mới nhất trên tài khoản của bạn'
                : 'Track grading feedback, study reminders, and account activity in one place'}
            </p>
          </div>
        </div>

        {isAuthenticated && (
          <div className="relative flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="grid grid-cols-3 divide-x divide-border/75 overflow-hidden rounded-2xl border border-border/80 bg-card/90 shadow-2xs backdrop-blur-sm">
              <div className="px-3.5 py-2 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-text-tertiary">
                  {isVietnamese ? 'Tổng số' : 'Total'}
                </p>
                <p className="text-base font-black text-text-primary tabular-nums">
                  {totalCount}
                </p>
              </div>
              <div className="px-3.5 py-2 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {isVietnamese ? 'Chưa đọc' : 'Unread'}
                </p>
                <p className="text-base font-black text-indigo-700 tabular-nums dark:text-indigo-300">
                  {unreadCount}
                </p>
              </div>
              <div className="px-3.5 py-2 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  {isVietnamese ? 'Đã đọc' : 'Read'}
                </p>
                <p className="text-base font-black text-emerald-700 tabular-nums dark:text-emerald-300">
                  {readCount}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  disabled={isMarkingAll}
                  onClick={onMarkAllAsRead}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4f46e5] px-4 text-xs font-extrabold text-white shadow-md shadow-indigo-600/20 transition hover:brightness-105 disabled:opacity-60 cursor-pointer"
                >
                  <CheckCheck size={15} strokeWidth={2.3} />
                  <span>{markAllLabel}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border/90 bg-card px-3.5 text-xs font-bold text-text-secondary shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300 cursor-pointer"
                title={isVietnamese ? 'Cài đặt thông báo' : 'Notification settings'}
              >
                <SlidersHorizontal size={14} />
                <span>{isVietnamese ? 'Cài đặt' : 'Settings'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
