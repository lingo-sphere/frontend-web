// Component hiển thị nút chuông và dropdown danh sách thông báo trên Header theo phong cách hiện đại.
'use client'

import { useRef, useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Card, CardContent } from '@/components/card'
import { Button } from '@/components/button'
import { useNavigate } from '@/lib/navigation'
import type { Notification } from '@/features/notifications/types/notification'
import { refreshReviewedResult, resolveNotificationUrl } from '@/features/notifications/utils/resolve-notification-url'
import { formatRelativeTime } from '@/lib/format'
import { usePreventScrollChain } from '@/hooks/use.prevent.scroll.chain'
import {
  Bell,
  BellRing,
  CheckCheck,
  Check,
  Flame,
  Clock,
  Target,
  Trophy,
  BookOpen,
  GraduationCap,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Inbox,
} from 'lucide-react'

interface HeaderNotificationDropdownProps {
  notifications: Notification[]
  unreadCount: number
  isOpen: boolean
  onMouseEnter?: () => void
  onMouseLeave?: () => void
  onNavigate: () => void
  onClose: () => void
  onMarkAsRead: (id: string) => void
  onMarkAllAsRead?: () => void
  onAction?: (msg: string) => void
  isVi: boolean
}

function getNotificationMeta(notif: Notification, isVi: boolean) {
  const type = notif.notification_type || ''
  const cat = notif.notification_category || ''

  if (type.includes('STREAK')) {
    return {
      icon: Flame,
      colorClass: 'text-amber-500 bg-amber-500/10 border-amber-500/25',
      tagClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25',
      tagLabel: isVi ? 'Chuỗi học tập' : 'Streak',
    }
  }
  if (type.includes('REMINDER') || type.includes('DUE') || type.includes('DAILY_GOAL')) {
    return {
      icon: Clock,
      colorClass: 'text-sky-500 bg-sky-500/10 border-sky-500/25',
      tagClass: 'bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/25',
      tagLabel: isVi ? 'Nhắc nhở' : 'Reminder',
    }
  }
  if (type.includes('ACHIEVEMENT') || type.includes('MILESTONE') || cat === 'GAMIFICATION') {
    return {
      icon: Trophy,
      colorClass: 'text-yellow-600 dark:text-yellow-400 bg-yellow-500/10 border-yellow-500/25',
      tagClass: 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/25',
      tagLabel: isVi ? 'Nhiệm vụ & Điểm' : 'Achievement',
    }
  }
  if (cat === 'COURSE' || type.includes('COURSE') || type.includes('LESSON')) {
    return {
      icon: BookOpen,
      colorClass: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/25',
      tagClass: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/25',
      tagLabel: isVi ? 'Khóa học' : 'Course',
    }
  }
  if (cat === 'EXAM' || type.includes('TOEIC') || type.includes('TEST')) {
    return {
      icon: GraduationCap,
      colorClass: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/25',
      tagClass: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/25',
      tagLabel: isVi ? 'Bài thi' : 'Exam',
    }
  }
  if (cat === 'VOCABULARY' || type.includes('SRS') || type.includes('CARDS')) {
    return {
      icon: Sparkles,
      colorClass: 'text-purple-500 bg-purple-500/10 border-purple-500/25',
      tagClass: 'bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/25',
      tagLabel: isVi ? 'Từ vựng' : 'Vocabulary',
    }
  }
  if (cat === 'PRACTICE' || type.includes('PRACTICE') || type.includes('WRITING') || type.includes('SPEAKING')) {
    return {
      icon: Target,
      colorClass: 'text-orange-500 bg-orange-500/10 border-orange-500/25',
      tagClass: 'bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/25',
      tagLabel: isVi ? 'Luyện tập' : 'Practice',
    }
  }
  if (cat === 'AUTH' || type.includes('PASSWORD') || type.includes('LOGIN')) {
    return {
      icon: ShieldCheck,
      colorClass: 'text-rose-500 bg-rose-500/10 border-rose-500/25',
      tagClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25',
      tagLabel: isVi ? 'Bảo mật' : 'Security',
    }
  }
  return {
    icon: Bell,
    colorClass: 'text-slate-500 bg-slate-500/10 border-slate-500/25',
    tagClass: 'bg-slate-500/10 text-slate-700 dark:text-slate-400 border-slate-500/25',
    tagLabel: isVi ? 'Hệ thống' : 'System',
  }
}

export function HeaderNotificationDropdown({
  notifications,
  unreadCount,
  isOpen,
  onMouseEnter,
  onMouseLeave,
  onNavigate,
  onClose,
  onMarkAsRead,
  onMarkAllAsRead,
  onAction,
  isVi,
}: HeaderNotificationDropdownProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const dropdownRef = useRef<HTMLDivElement>(null)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  usePreventScrollChain(dropdownRef, isOpen)

  useEffect(() => {
    if (!isOpen) return
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose()
      }
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen, onClose])

  const displayedNotifications =
    filter === 'unread'
      ? notifications.filter((n) => !n.is_read)
      : notifications

  return (
    <div
      ref={dropdownRef}
      className="relative"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <Button
        aria-label={isVi ? 'Thông báo' : 'Notifications'}
        aria-expanded={isOpen}
        className={`relative h-9 w-9 rounded-xl border transition-all cursor-pointer ${
          isOpen
            ? 'border-indigo-500/50 bg-indigo-500/10 text-indigo-600 shadow-xs'
            : 'border-border hover:bg-surface-subtle text-text-primary'
        }`}
        onClick={onNavigate}
        size="icon"
        variant="outline"
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] px-1 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-black text-white shadow-sm ring-2 ring-surface">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Button>

      <div
        className={`absolute right-0 top-full pt-2.5 z-50 transition-all duration-200 ease-out origin-top-right ${
          isOpen
            ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto visible'
            : 'opacity-0 -translate-y-2 scale-[0.98] pointer-events-none invisible duration-150 ease-in'
        }`}
      >
        <Card className="w-[min(420px,calc(100vw-2rem))] gap-0 overflow-hidden rounded-3xl border border-border/80 bg-card py-0 text-left shadow-[0_16px_60px_-12px_rgba(15,23,42,0.22)] dark:shadow-black/50 overscroll-contain">
          <div className="border-b border-border/60 bg-gradient-to-b from-indigo-500/[0.06] to-card px-5 pb-3 pt-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20">
                  <BellRing size={18} />
                </div>
                <span suppressHydrationWarning className="text-base font-bold tracking-tight text-text-primary">
                  {isVi ? 'Thông báo' : 'Notifications'}
                </span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                    {unreadCount} {isVi ? 'mới' : 'new'}
                  </span>
                )}
              </div>

              {unreadCount > 0 && onMarkAllAsRead && (
                <button
                  type="button"
                  onClick={onMarkAllAsRead}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-[11px] font-semibold text-text-secondary transition-colors hover:bg-indigo-500/10 hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-500 cursor-pointer"
                  title={isVi ? 'Đánh dấu tất cả là đã đọc' : 'Mark all as read'}
                >
                  <CheckCheck size={14} className="stroke-[2.2]" />
                  <span>{isVi ? 'Đọc tất cả' : 'Read all'}</span>
                </button>
              )}
            </div>

            <div className="mt-4 flex items-center gap-1 rounded-xl bg-surface-subtle p-1">
              <button
                type="button"
                onClick={() => setFilter('all')}
                aria-pressed={filter === 'all'}
                className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-indigo-500 cursor-pointer ${
                  filter === 'all'
                    ? 'bg-card text-indigo-600 shadow-sm dark:text-indigo-300'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {isVi ? 'Tất cả' : 'All'} ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('unread')}
                aria-pressed={filter === 'unread'}
                className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-indigo-500 cursor-pointer ${
                  filter === 'unread'
                    ? 'bg-card text-indigo-600 shadow-sm dark:text-indigo-300'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {isVi ? 'Chưa đọc' : 'Unread'} ({unreadCount})
              </button>
            </div>
          </div>

          <CardContent className="max-h-[min(400px,55dvh)] gap-1 overflow-y-auto overscroll-contain p-2 scrollbar-thin">
            {displayedNotifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 px-4 text-center space-y-2">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 dark:bg-zinc-800 text-slate-400">
                  <Inbox size={20} />
                </div>
                <p suppressHydrationWarning className="text-xs font-bold text-text-primary">
                  {filter === 'unread'
                    ? isVi
                      ? 'Đã đọc tất cả thông báo!'
                      : 'All caught up!'
                    : isVi
                    ? 'Không có thông báo nào'
                    : 'No notifications'}
                </p>
                <p suppressHydrationWarning className="text-[11px] text-text-tertiary max-w-[200px]">
                  {filter === 'unread'
                    ? isVi
                      ? 'Bạn không có thông báo chưa đọc nào.'
                      : 'You have no unread notifications.'
                    : isVi
                    ? 'Các tin tức và thông báo mới sẽ xuất hiện tại đây.'
                    : 'Updates and alerts will appear here.'}
                </p>
              </div>
            ) : (
              displayedNotifications.map((notif) => {
                const notifId = notif._id
                const meta = getNotificationMeta(notif, isVi)
                const IconComponent = meta.icon
                const targetUrl = resolveNotificationUrl(notif)

                return (
                  <div
                    key={notifId}
                    className={`group relative isolate flex items-start gap-3 rounded-2xl p-3.5 transition-colors duration-150 ${
                      !notif.is_read
                        ? 'bg-indigo-500/[0.05] hover:bg-indigo-500/[0.09] focus-within:bg-indigo-500/[0.09]'
                        : 'hover:bg-surface-subtle focus-within:bg-surface-subtle'
                    }`}
                  >
                    <button
                      type="button"
                      aria-label={isVi && notif.title_vi ? notif.title_vi : notif.title}
                      className="absolute inset-0 z-10 rounded-2xl cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500"
                      onClick={() => {
                        refreshReviewedResult(queryClient, notif)
                        if (!notif.is_read) {
                          onMarkAsRead(notifId)
                        }
                        if (onAction) onAction(`Viewed: ${notif.title}`)
                        if (targetUrl) {
                          onClose()
                          navigate(targetUrl)
                        }
                      }}
                    />
                    <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${meta.colorClass}`}>
                      <IconComponent size={18} strokeWidth={1.8} />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.tagClass}`}>
                          {meta.tagLabel}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <time dateTime={notif.created_at} className="text-[10px] font-medium text-text-tertiary">
                            {formatRelativeTime(notif.created_at, isVi)}
                          </time>
                          {!notif.is_read && (
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500"
                              title={isVi ? 'Chưa đọc' : 'Unread'}
                            />
                          )}
                        </div>
                      </div>

                      <h4 className={`line-clamp-2 text-[13px] leading-snug ${notif.is_read ? 'font-medium text-text-secondary' : 'font-semibold text-text-primary'}`}>
                        {isVi && notif.title_vi ? notif.title_vi : notif.title}
                      </h4>

                      <p className="line-clamp-2 text-xs leading-relaxed text-text-secondary">
                        {isVi && notif.content_vi ? notif.content_vi : notif.content}
                      </p>
                    </div>

                    {!notif.is_read && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onMarkAsRead(notifId)
                        }}
                        className="relative z-20 flex h-7 w-7 shrink-0 self-center items-center justify-center rounded-full text-text-tertiary transition-colors hover:bg-indigo-500/10 hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-500 cursor-pointer"
                        aria-label={isVi ? 'Đánh dấu đã đọc' : 'Mark as read'}
                        title={isVi ? 'Đánh dấu đã đọc' : 'Mark as read'}
                      >
                        <Check size={13} strokeWidth={2.5} />
                      </button>
                    )}
                  </div>
                )
              })
            )}
          </CardContent>

          <div className="border-t border-border/60 bg-card p-3">
            <Button
              variant="ghost"
              className="group/btn flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-indigo-500/[0.06] text-xs font-semibold text-indigo-600 transition-colors hover:bg-indigo-500/10 hover:text-indigo-700 dark:text-indigo-300 cursor-pointer"
              onClick={() => {
                onClose()
                navigate('/notifications')
              }}
            >
              <span suppressHydrationWarning>{isVi ? 'Xem tất cả thông báo' : 'View all notifications'}</span>
              <ArrowRight size={13} className="transition-transform duration-200 group-hover/btn:translate-x-1" />
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}
