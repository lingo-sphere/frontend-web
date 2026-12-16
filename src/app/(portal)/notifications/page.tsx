// Trang trung tâm thông báo với thanh lọc danh mục, tìm kiếm và danh sách phân nhóm theo thời gian.
'use client'

import { useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Bell, RotateCcw, X } from 'lucide-react'
import { Button } from '@/components/button'
import { EmptyState } from '@/components/empty.state'
import { Pagination } from '@/components/pagination'
import { TabPanelContent } from '@/components/motion/tab.transition'
import { useNavigate } from '@/lib/navigation'
import {
  useMarkAllNotificationsAsReadMutation,
  useMarkNotificationAsReadMutation,
  useMyNotifications,
} from '@/features/notifications/hooks/use.notifications.query'
import { NotificationInboxHero } from '@/features/notifications/components/notification.inbox.hero'
import {
  NotificationFilterSidebar,
  type CategoryCountSummary,
} from '@/features/notifications/components/notification.filter.sidebar'
import { NotificationFeedItem } from '@/features/notifications/components/notification.feed.item'
import {
  NOTIFICATION_FILTER_CATEGORIES,
  groupNotificationsByDate,
  type NotificationFilterCategory,
} from '@/features/notifications/utils/notification-presentation'
import { refreshReviewedResult, resolveNotificationUrl } from '@/features/notifications/utils/resolve-notification-url'
import type { Notification } from '@/features/notifications/types/notification'
import { useAuthStore } from '@/features/auth/store/auth.store'

const NOTIFICATIONS_PER_PAGE = 10

function NotificationFeedSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="flex items-start gap-4 rounded-2xl border border-border/80 bg-card p-5 animate-pulse"
        >
          <div className="h-11 w-11 shrink-0 rounded-2xl bg-surface-subtle" />
          <div className="flex-1 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex gap-2">
                <div className="h-4 w-20 rounded-md bg-surface-subtle" />
                <div className="h-4 w-16 rounded-md bg-surface-subtle" />
              </div>
              <div className="h-3.5 w-14 rounded bg-surface-subtle" />
            </div>
            <div className="h-4 w-2/3 rounded bg-surface-subtle" />
            <div className="h-3.5 w-full rounded bg-surface-subtle" />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function NotificationsAppPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isVietnamese = i18n.language === 'vi'
  const { isAuthenticated } = useAuthStore()

  const [activeTab, setActiveTab] = useState<NotificationFilterCategory>('ALL')
  const [showRead, setShowRead] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const feedRef = useRef<HTMLDivElement>(null)

  const { data: notifications = [], isLoading } = useMyNotifications(undefined, isAuthenticated)
  const { mutate: markAsReadMutate } = useMarkNotificationAsReadMutation()
  const { mutate: markAllAsReadMutate, isPending: isMarkingAll } =
    useMarkAllNotificationsAsReadMutation()

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.is_read).length,
    [notifications]
  )

  const categoryCounts = useMemo<Record<string, CategoryCountSummary>>(() => {
    const counts: Record<string, CategoryCountSummary> = {
      ALL: { total: notifications.length, unread: unreadCount },
    }
    for (const item of notifications) {
      const key = item.notification_category
      const existing = counts[key] ?? { total: 0, unread: 0 }
      counts[key] = {
        total: existing.total + 1,
        unread: existing.unread + (item.is_read ? 0 : 1),
      }
    }
    return counts
  }, [notifications, unreadCount])

  const filteredNotifications = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase()

    const filtered = notifications.filter((item) => {
      if (activeTab !== 'ALL' && item.notification_category !== activeTab) {
        return false
      }
      if (!showRead && item.is_read) {
        return false
      }
      if (normalizedQuery) {
        const title = `${item.title} ${item.title_vi ?? ''}`.toLowerCase()
        const content = `${item.content} ${item.content_vi ?? ''}`.toLowerCase()
        return title.includes(normalizedQuery) || content.includes(normalizedQuery)
      }
      return true
    })

    return filtered.sort((a, b) => {
      if (a.is_pinned && !b.is_pinned) return -1
      if (!a.is_pinned && b.is_pinned) return 1
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })
  }, [notifications, activeTab, showRead, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filteredNotifications.length / NOTIFICATIONS_PER_PAGE))
  const safePage = Math.min(currentPage, totalPages)
  const pageStart = (safePage - 1) * NOTIFICATIONS_PER_PAGE
  const groupedNotifications = useMemo(
    () =>
      groupNotificationsByDate(
        filteredNotifications.slice(pageStart, pageStart + NOTIFICATIONS_PER_PAGE),
        isVietnamese
      ),
    [filteredNotifications, pageStart, isVietnamese]
  )

  const handleSelectTab = (tab: NotificationFilterCategory) => {
    setActiveTab(tab)
    setCurrentPage(1)
  }
  const handleChangeShowRead = (value: boolean) => {
    setShowRead(value)
    setCurrentPage(1)
  }
  const handleChangeSearch = (value: string) => {
    setSearchQuery(value)
    setCurrentPage(1)
  }
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    feedRef.current?.scrollIntoView({ block: 'start', behavior: 'auto' })
  }

  const activeCategoryMeta = NOTIFICATION_FILTER_CATEGORIES.find(
    (category) => category.key === activeTab
  )
  const hasActiveFilters = activeTab !== 'ALL' || !showRead || searchQuery.trim().length > 0

  const handleResetFilters = () => {
    setActiveTab('ALL')
    setShowRead(true)
    setSearchQuery('')
    setCurrentPage(1)
  }

  const handleNotificationOpen = (notification: Notification) => {
    refreshReviewedResult(queryClient, notification)
    if (!notification.is_read && notification._id) {
      markAsReadMutate(notification._id)
    }
    const targetUrl = resolveNotificationUrl(notification)
    if (targetUrl) {
      navigate(targetUrl)
    }
  }

  return (
    <main className="w-full space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <NotificationInboxHero
        title={t('notifications.title')}
        markAllLabel={t('notifications.markAllRead')}
        totalCount={notifications.length}
        unreadCount={unreadCount}
        isVietnamese={isVietnamese}
        isAuthenticated={isAuthenticated}
        isMarkingAll={isMarkingAll}
        onMarkAllAsRead={() => markAllAsReadMutate()}
        onOpenSettings={() => navigate('/settings')}
      />

      {!isAuthenticated ? (
        <section className="rounded-[28px] border border-border/85 bg-card p-6 shadow-2xs">
          <EmptyState
            icon={Bell}
            title={isVietnamese ? 'Đăng nhập để xem thông báo' : 'Log in to view notifications'}
            description={
              isVietnamese
                ? 'Đăng nhập vào tài khoản để nhận thông báo về khóa học, bài thi và cập nhật hệ thống.'
                : 'Log in to receive updates on courses, exams, and system announcements.'
            }
            action={
              <Button
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('lingosphere:open-auth-modal'))
                  }
                }}
                className="rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white hover:bg-primary-hover cursor-pointer"
              >
                {isVietnamese ? 'Đăng nhập ngay' : 'Log In Now'}
              </Button>
            }
            className="py-12"
          />
        </section>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <NotificationFilterSidebar
              activeTab={activeTab}
              showRead={showRead}
              searchQuery={searchQuery}
              totalCount={notifications.length}
              unreadCount={unreadCount}
              categoryCounts={categoryCounts}
              isVietnamese={isVietnamese}
              onSelectTab={handleSelectTab}
              onChangeShowRead={handleChangeShowRead}
              onChangeSearch={handleChangeSearch}
              onResetFilters={handleResetFilters}
            />
          </div>

          <div ref={feedRef} className="scroll-mt-24 space-y-5 lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-border/80 bg-card/85 px-4 py-3 shadow-2xs">
              <p aria-live="polite" className="text-xs font-semibold text-text-secondary">
                {isVietnamese ? 'Đang hiển thị' : 'Showing'}{' '}
                <strong className="font-extrabold text-text-primary tabular-nums">
                  {filteredNotifications.length ? pageStart + 1 : 0}–
                  {Math.min(pageStart + NOTIFICATIONS_PER_PAGE, filteredNotifications.length)}
                </strong>{' '}
                / {filteredNotifications.length} {isVietnamese ? 'thông báo' : 'notifications'}
              </p>

              {hasActiveFilters && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeTab !== 'ALL' && activeCategoryMeta && (
                    <button
                      type="button"
                      onClick={() => handleSelectTab('ALL')}
                      className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
                    >
                      <span>
                        {isVietnamese ? activeCategoryMeta.labelVi : activeCategoryMeta.labelEn}
                      </span>
                      <X size={11} />
                    </button>
                  )}

                  {!showRead && (
                    <button
                      type="button"
                      onClick={() => handleChangeShowRead(true)}
                      className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
                    >
                      <span>{isVietnamese ? 'Chỉ chưa đọc' : 'Unread only'}</span>
                      <X size={11} />
                    </button>
                  )}

                  {searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => handleChangeSearch('')}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-bold text-text-secondary transition hover:bg-surface-hover cursor-pointer"
                    >
                      <span>&ldquo;{searchQuery.trim()}&rdquo;</span>
                      <X size={11} />
                    </button>
                  )}
                </div>
              )}
            </div>

            {isLoading ? (
              <NotificationFeedSkeleton />
            ) : (
              <TabPanelContent
                activeKey={`${activeTab}-${showRead ? 'all' : 'unread'}-${safePage}`}
              >
                {groupedNotifications.length > 0 ? (
                  <div className="space-y-6">
                    {groupedNotifications.map((group) => (
                      <section key={group.id} className="space-y-3">
                        <div className="flex items-center gap-3 px-1">
                          <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-text-tertiary">
                            {group.label}
                          </span>
                          <span className="rounded-full border border-border/80 bg-surface-subtle px-2 py-0.5 text-[10.5px] font-extrabold text-text-secondary tabular-nums">
                            {group.items.length}
                          </span>
                          <div className="h-px flex-1 bg-border/65" />
                        </div>

                        <div className="space-y-3">
                          {group.items.map((notification) => (
                            <NotificationFeedItem
                              key={notification._id}
                              notification={notification}
                              isVietnamese={isVietnamese}
                              onOpen={handleNotificationOpen}
                              onMarkAsRead={(id) => markAsReadMutate(id)}
                            />
                          ))}
                        </div>
                      </section>
                    ))}
                  </div>
                ) : (
                  <section className="rounded-[24px] border border-border/85 bg-card p-6 shadow-2xs">
                    <EmptyState
                      icon={Bell}
                      title={
                        hasActiveFilters
                          ? isVietnamese
                            ? 'Không tìm thấy thông báo phù hợp'
                            : 'No matching notifications'
                          : isVietnamese
                          ? 'Không có thông báo nào'
                          : 'No notifications'
                      }
                      description={
                        hasActiveFilters
                          ? isVietnamese
                            ? 'Thử đổi danh mục lọc hoặc xóa từ khóa tìm kiếm để xem lại toàn bộ thông báo.'
                            : 'Try changing the active filter or clearing your search query.'
                          : isVietnamese
                          ? 'Bạn đã xem hết tất cả thông báo mới'
                          : "You're all caught up!"
                      }
                      action={
                        hasActiveFilters ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleResetFilters}
                            className="inline-flex items-center gap-1.5 rounded-xl cursor-pointer"
                          >
                            <RotateCcw size={13} />
                            <span>{isVietnamese ? 'Xóa bộ lọc' : 'Reset filters'}</span>
                          </Button>
                        ) : undefined
                      }
                      className="py-12"
                    />
                  </section>
                )}
              </TabPanelContent>
            )}
            {!isLoading && (
              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                itemsPerPage={NOTIFICATIONS_PER_PAGE}
                totalItems={filteredNotifications.length}
                itemLabel={isVietnamese ? 'thông báo' : 'notifications'}
                ariaLabel={isVietnamese ? 'Phân trang thông báo' : 'Notification pagination'}
              />
            )}
          </div>
        </div>
      )}
    </main>
  )
}
