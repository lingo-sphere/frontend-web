// Thẻ hiển thị từng mục thông báo theo bố cục ngang hiện đại kèm thao tác đánh dấu đã đọc nhanh.
'use client'

import { ArrowUpRight, Check, Clock, Pin } from 'lucide-react'
import { formatDateTime, formatRelativeTime } from '@/lib/format'
import {
  getNotificationVisualMeta,
  getPriorityMeta,
} from '@/features/notifications/utils/notification-presentation'
import { resolveNotificationUrl } from '@/features/notifications/utils/resolve-notification-url'
import type { Notification } from '@/features/notifications/types/notification'

interface NotificationFeedItemProps {
  notification: Notification
  isVietnamese: boolean
  onOpen: (notification: Notification) => void
  onMarkAsRead: (notificationId: string) => void
}

export function NotificationFeedItem({
  notification,
  isVietnamese,
  onOpen,
  onMarkAsRead,
}: NotificationFeedItemProps) {
  const visual = getNotificationVisualMeta(notification, isVietnamese)
  const priority = getPriorityMeta(notification.priority, isVietnamese)
  const VisualIcon = visual.icon
  const targetUrl = resolveNotificationUrl(notification)
  const isUnread = !notification.is_read

  const displayTitle =
    isVietnamese && notification.title_vi
      ? notification.title_vi
      : notification.title
  const displayContent =
    isVietnamese && notification.content_vi
      ? notification.content_vi
      : notification.content
  const actionLabel =
    isVietnamese && notification.action_label_vi
      ? notification.action_label_vi
      : notification.action_label
        ? notification.action_label
        : isVietnamese
          ? 'Xem chi tiết'
          : 'View details'

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onOpen(notification)
    }
  }

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onOpen(notification)}
      onKeyDown={handleKeyDown}
      className={`group relative flex items-start gap-3.5 overflow-hidden rounded-2xl border p-4 transition-all duration-200 sm:gap-4 sm:px-5 sm:py-4.5 cursor-pointer ${
        isUnread
          ? 'border-indigo-200/90 bg-gradient-to-r from-indigo-50/55 via-card to-card shadow-2xs hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-indigo-800/60 dark:from-indigo-950/35 dark:via-card dark:to-card'
          : 'border-border/80 bg-card/90 hover:border-border hover:bg-card hover:shadow-xs'
      }`}
    >
      {isUnread && (
        <span
          aria-hidden="true"
          className={`absolute bottom-3 left-0 top-3 w-1 rounded-r-full ${visual.accentBarClass}`}
        />
      )}

      <div
        className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${
          isUnread ? visual.iconBoxClass : `${visual.iconBoxClass} opacity-75`
        }`}
      >
        <VisualIcon size={19} strokeWidth={2.2} />
      </div>

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wide ${visual.categoryBadgeClass}`}
            >
              {visual.categoryLabel}
            </span>

            {notification.is_pinned && (
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-300/80 bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-700 dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-300">
                <Pin size={10} />
                <span>{isVietnamese ? 'Đã ghim' : 'Pinned'}</span>
              </span>
            )}

            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${priority.badgeClass}`}
            >
              {priority.label}
            </span>
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <time
              dateTime={notification.created_at}
              title={formatDateTime(notification.created_at, isVietnamese)}
              className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-text-tertiary tabular-nums"
            >
              <Clock size={12} />
              <span>
                {formatRelativeTime(notification.created_at, isVietnamese)}
              </span>
            </time>

            {isUnread && (
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full bg-indigo-600 ring-4 ring-indigo-500/15 dark:bg-indigo-400"
                title={isVietnamese ? 'Chưa đọc' : 'Unread'}
              />
            )}
          </div>
        </div>

        <h3
          className={`text-[15px] leading-snug tracking-tight transition-colors group-hover:text-indigo-700 dark:group-hover:text-indigo-300 ${
            isUnread
              ? 'font-extrabold text-text-primary'
              : 'font-semibold text-text-secondary'
          }`}
        >
          {displayTitle}
        </h3>

        <p className="line-clamp-2 text-[13.5px] leading-relaxed text-text-secondary">
          {displayContent}
        </p>

        {(targetUrl || isUnread) && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {targetUrl ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 transition group-hover:text-indigo-700 dark:text-indigo-400 dark:group-hover:text-indigo-300">
                <span>{actionLabel}</span>
                <ArrowUpRight
                  size={14}
                  className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </span>
            ) : (
              <span />
            )}

            {isUnread && (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  onMarkAsRead(notification._id)
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-border/80 bg-card px-2.5 py-1 text-[11px] font-bold text-text-secondary transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300 cursor-pointer"
              >
                <Check size={12} strokeWidth={2.5} />
                <span>{isVietnamese ? 'Đánh dấu đã đọc' : 'Mark as read'}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
