// Thanh điều hướng danh mục, tìm kiếm và bộ lọc trạng thái đọc cho trang thông báo.
'use client'

import { RotateCcw, Search, X } from 'lucide-react'
import { TabIndicator } from '@/components/motion/tab.transition'
import {
  NOTIFICATION_FILTER_CATEGORIES,
  type NotificationFilterCategory,
} from '@/features/notifications/utils/notification-presentation'

export interface CategoryCountSummary {
  total: number
  unread: number
}

interface NotificationFilterSidebarProps {
  activeTab: NotificationFilterCategory
  showRead: boolean
  searchQuery: string
  totalCount: number
  unreadCount: number
  categoryCounts: Record<string, CategoryCountSummary>
  isVietnamese: boolean
  onSelectTab: (tab: NotificationFilterCategory) => void
  onChangeShowRead: (showRead: boolean) => void
  onChangeSearch: (query: string) => void
  onResetFilters: () => void
}

export function NotificationFilterSidebar({
  activeTab,
  showRead,
  searchQuery,
  totalCount,
  unreadCount,
  categoryCounts,
  isVietnamese,
  onSelectTab,
  onChangeShowRead,
  onChangeSearch,
  onResetFilters,
}: NotificationFilterSidebarProps) {
  const hasActiveFilters =
    activeTab !== 'ALL' || !showRead || searchQuery.trim().length > 0

  return (
    <aside className="space-y-4 lg:sticky lg:top-24">
      <div className="space-y-4 rounded-[24px] border border-border/85 bg-card p-4 shadow-2xs">
        <div className="relative">
          <Search
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder={
              isVietnamese ? 'Tìm tiêu đề, nội dung...' : 'Search notifications...'
            }
            className="h-10 w-full rounded-xl border border-border/90 bg-surface-subtle/60 pl-9 pr-9 text-xs font-medium text-text-primary placeholder:text-text-tertiary transition focus:border-indigo-400 focus:bg-card focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onChangeSearch('')}
              aria-label={isVietnamese ? 'Xóa từ khóa tìm kiếm' : 'Clear search'}
              className="absolute right-2.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-text-tertiary transition hover:bg-surface-hover hover:text-text-primary cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div role="tablist" aria-label={isVietnamese ? 'Trạng thái đọc' : 'Read filter'} className="grid grid-cols-2 gap-1 rounded-xl border border-border/80 bg-surface-subtle/70 p-1">
          <button
            type="button"
            role="tab"
            aria-selected={showRead}
            onClick={() => onChangeShowRead(true)}
            className={`relative flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-extrabold transition-colors duration-150 cursor-pointer ${
              showRead
                ? 'text-indigo-700 dark:text-indigo-300'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {showRead && (
              <TabIndicator
                layoutId="notif-read-toggle"
                className="rounded-lg bg-card shadow-2xs ring-1 ring-border/70"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <span>{isVietnamese ? 'Tất cả' : 'All'}</span>
              <span className="rounded-md bg-surface-subtle px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-text-tertiary">
                {totalCount}
              </span>
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={!showRead}
            onClick={() => onChangeShowRead(false)}
            className={`relative flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-extrabold transition-colors duration-150 cursor-pointer ${
              !showRead
                ? 'text-indigo-700 dark:text-indigo-300'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {!showRead && (
              <TabIndicator
                layoutId="notif-read-toggle"
                className="rounded-lg bg-card shadow-2xs ring-1 ring-border/70"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <span>{isVietnamese ? 'Chưa đọc' : 'Unread'}</span>
              <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                {unreadCount}
              </span>
            </span>
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-text-tertiary">
              {isVietnamese ? 'Danh mục' : 'Categories'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 transition hover:text-indigo-700 dark:text-indigo-400 cursor-pointer"
              >
                <RotateCcw size={11} />
                <span>{isVietnamese ? 'Đặt lại' : 'Reset'}</span>
              </button>
            )}
          </div>

          <div role="tablist" aria-label={isVietnamese ? 'Lọc theo danh mục' : 'Filter by category'} className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {NOTIFICATION_FILTER_CATEGORIES.map((category) => {
              const CategoryIcon = category.icon
              const isActive = activeTab === category.key
              const stats = categoryCounts[category.key]
              const count = showRead ? (stats?.total ?? 0) : (stats?.unread ?? 0)

              return (
                <button
                  key={category.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectTab(category.key)}
                  className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'border-transparent text-white'
                      : 'border-border/80 bg-surface-subtle/60 text-text-secondary hover:border-indigo-300 hover:text-text-primary'
                  }`}
                >
                  {isActive && (
                    <TabIndicator
                      layoutId="notif-cat-mobile"
                      className="rounded-full bg-gradient-to-r from-[#232DC4] to-[#4f46e5] shadow-sm"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <CategoryIcon size={13} />
                    <span>{isVietnamese ? category.labelVi : category.labelEn}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-card text-text-tertiary'
                      }`}
                    >
                      {count}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>

          <nav className="hidden space-y-1 lg:block" role="tablist" aria-orientation="vertical" aria-label={isVietnamese ? 'Lọc theo danh mục' : 'Filter by category'}>
            {NOTIFICATION_FILTER_CATEGORIES.map((category) => {
              const CategoryIcon = category.icon
              const isActive = activeTab === category.key
              const stats = categoryCounts[category.key]
              const displayCount = showRead
                ? (stats?.total ?? 0)
                : (stats?.unread ?? 0)
              const hasUnread = (stats?.unread ?? 0) > 0

              return (
                <button
                  key={category.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectTab(category.key)}
                  className={`group relative flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'text-white'
                      : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
                  }`}
                >
                  {isActive && (
                    <TabIndicator
                      layoutId="notif-cat-desktop"
                      className="rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4f46e5] shadow-sm shadow-indigo-600/20"
                    />
                  )}
                  <span className="relative z-10 flex min-w-0 items-center gap-2.5">
                    <CategoryIcon
                      size={15}
                      className={
                        isActive
                          ? 'shrink-0 text-white'
                          : 'shrink-0 text-text-tertiary transition group-hover:text-indigo-600 dark:group-hover:text-indigo-400'
                      }
                    />
                    <span className="truncate">
                      {isVietnamese ? category.labelVi : category.labelEn}
                    </span>
                  </span>

                  <span className="relative z-10 flex shrink-0 items-center gap-1.5">
                    {hasUnread && !isActive && (
                      <span className={`h-1.5 w-1.5 rounded-full ${category.dotClass}`} />
                    )}
                    <span
                      className={`min-w-[22px] rounded-md px-1.5 py-0.5 text-center text-[10.5px] font-extrabold tabular-nums ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : displayCount > 0
                            ? 'bg-surface-subtle text-text-secondary'
                            : 'text-text-tertiary/70'
                      }`}
                    >
                      {displayCount}
                    </span>
                  </span>
                </button>
              )
            })}
          </nav>
        </div>
      </div>
    </aside>
  )
}
