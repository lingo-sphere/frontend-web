// Tiện ích ánh xạ biểu tượng, sắc thái, nhãn ưu tiên và phân nhóm thời gian cho trung tâm thông báo.
import {
  Bell,
  BookOpen,
  Crown,
  Flame,
  GraduationCap,
  Inbox,
  Layers,
  Mic,
  PenTool,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  type LucideIcon,
} from 'lucide-react'
import {
  getCategoryLabel,
  type Notification,
  type NotificationCategory,
  type NotificationPriority,
} from '@/features/notifications/types/notification'

export type NotificationFilterCategory = 'ALL' | NotificationCategory

export interface CategoryFilterOption {
  key: NotificationFilterCategory
  labelVi: string
  labelEn: string
  icon: LucideIcon
  dotClass: string
}

export const NOTIFICATION_FILTER_CATEGORIES: CategoryFilterOption[] = [
  {
    key: 'ALL',
    labelVi: 'Tất cả thông báo',
    labelEn: 'All notifications',
    icon: Inbox,
    dotClass: 'bg-indigo-500',
  },
  {
    key: 'PRACTICE',
    labelVi: 'Luyện tập',
    labelEn: 'Practice',
    icon: Target,
    dotClass: 'bg-orange-500',
  },
  {
    key: 'EXAM',
    labelVi: 'Bài thi',
    labelEn: 'Exams',
    icon: GraduationCap,
    dotClass: 'bg-amber-500',
  },
  {
    key: 'COURSE',
    labelVi: 'Khóa học',
    labelEn: 'Courses',
    icon: BookOpen,
    dotClass: 'bg-sky-500',
  },
  {
    key: 'VOCABULARY',
    labelVi: 'Từ vựng',
    labelEn: 'Vocabulary',
    icon: Layers,
    dotClass: 'bg-indigo-500',
  },
  {
    key: 'GAMIFICATION',
    labelVi: 'Thành tích & Streak',
    labelEn: 'Gamification',
    icon: Trophy,
    dotClass: 'bg-yellow-500',
  },
  {
    key: 'AI',
    labelVi: 'Trợ lý AI',
    labelEn: 'AI Assistant',
    icon: Sparkles,
    dotClass: 'bg-fuchsia-500',
  },
  {
    key: 'SUBSCRIPTION',
    labelVi: 'Gói VIP & Đăng ký',
    labelEn: 'Subscription',
    icon: Crown,
    dotClass: 'bg-violet-500',
  },
  {
    key: 'AUTH',
    labelVi: 'Bảo mật & Tài khoản',
    labelEn: 'Security',
    icon: ShieldCheck,
    dotClass: 'bg-rose-500',
  },
]

export interface NotificationVisualMeta {
  icon: LucideIcon
  iconBoxClass: string
  categoryBadgeClass: string
  accentBarClass: string
  categoryLabel: string
}

export function getNotificationVisualMeta(
  notification: Notification,
  isVietnamese: boolean,
): NotificationVisualMeta {
  const category = notification.notification_category
  const type = notification.notification_type
  const combinedTitle = `${type} ${notification.title} ${notification.title_vi ?? ''}`.toUpperCase()
  const categoryLabel = getCategoryLabel(category, isVietnamese)

  if (category === 'PRACTICE' || combinedTitle.includes('SPEAKING') || combinedTitle.includes('WRITING')) {
    const isSpeaking = combinedTitle.includes('SPEAKING')
    const isWriting = combinedTitle.includes('WRITING')
    return {
      icon: isSpeaking ? Mic : isWriting ? PenTool : Target,
      iconBoxClass:
        'bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-sm shadow-orange-500/20',
      categoryBadgeClass:
        'border-orange-200/80 bg-orange-50 text-orange-700 dark:border-orange-800/60 dark:bg-orange-950/55 dark:text-orange-300',
      accentBarClass: 'bg-orange-500',
      categoryLabel,
    }
  }

  if (type.includes('STREAK')) {
    return {
      icon: Flame,
      iconBoxClass:
        'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm shadow-amber-500/20',
      categoryBadgeClass:
        'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/55 dark:text-amber-300',
      accentBarClass: 'bg-amber-500',
      categoryLabel,
    }
  }

  if (category === 'GAMIFICATION') {
    return {
      icon: Trophy,
      iconBoxClass:
        'bg-gradient-to-br from-yellow-500 to-amber-500 text-white shadow-sm shadow-amber-500/20',
      categoryBadgeClass:
        'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/55 dark:text-amber-300',
      accentBarClass: 'bg-amber-500',
      categoryLabel,
    }
  }

  if (category === 'EXAM') {
    return {
      icon: GraduationCap,
      iconBoxClass:
        'bg-gradient-to-br from-[#232DC4] to-[#4f46e5] text-white shadow-sm shadow-indigo-600/20',
      categoryBadgeClass:
        'border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/55 dark:text-indigo-300',
      accentBarClass: 'bg-indigo-600',
      categoryLabel,
    }
  }

  if (category === 'COURSE') {
    return {
      icon: BookOpen,
      iconBoxClass:
        'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-500/20',
      categoryBadgeClass:
        'border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/55 dark:text-sky-300',
      accentBarClass: 'bg-sky-500',
      categoryLabel,
    }
  }

  if (category === 'VOCABULARY') {
    return {
      icon: Layers,
      iconBoxClass:
        'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/20',
      categoryBadgeClass:
        'border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/55 dark:text-indigo-300',
      accentBarClass: 'bg-indigo-500',
      categoryLabel,
    }
  }

  if (category === 'SUBSCRIPTION') {
    return {
      icon: Crown,
      iconBoxClass:
        'bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-sm shadow-violet-500/20',
      categoryBadgeClass:
        'border-violet-200/80 bg-violet-50 text-violet-700 dark:border-violet-800/60 dark:bg-violet-950/55 dark:text-violet-300',
      accentBarClass: 'bg-violet-500',
      categoryLabel,
    }
  }

  if (category === 'AI') {
    return {
      icon: Sparkles,
      iconBoxClass:
        'bg-gradient-to-br from-fuchsia-500 to-pink-600 text-white shadow-sm shadow-pink-500/20',
      categoryBadgeClass:
        'border-fuchsia-200/80 bg-fuchsia-50 text-fuchsia-700 dark:border-fuchsia-800/60 dark:bg-fuchsia-950/55 dark:text-fuchsia-300',
      accentBarClass: 'bg-fuchsia-500',
      categoryLabel,
    }
  }

  if (category === 'AUTH') {
    return {
      icon: ShieldCheck,
      iconBoxClass:
        'bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-sm shadow-rose-500/20',
      categoryBadgeClass:
        'border-rose-200/80 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/55 dark:text-rose-300',
      accentBarClass: 'bg-rose-500',
      categoryLabel,
    }
  }

  return {
    icon: Bell,
    iconBoxClass:
      'bg-gradient-to-br from-slate-600 to-slate-700 text-white shadow-sm shadow-slate-500/20',
    categoryBadgeClass:
      'border-border bg-surface-subtle text-text-secondary',
    accentBarClass: 'bg-slate-500',
    categoryLabel,
  }
}

export interface PriorityBadgeMeta {
  label: string
  badgeClass: string
}

export function getPriorityMeta(
  priority: NotificationPriority,
  isVietnamese: boolean,
): PriorityBadgeMeta {
  switch (priority) {
    case 'CRITICAL':
      return {
        label: isVietnamese ? 'Khẩn cấp' : 'Critical',
        badgeClass: 'border-rose-600 bg-rose-600 text-white',
      }
    case 'URGENT':
      return {
        label: isVietnamese ? 'Gấp' : 'Urgent',
        badgeClass:
          'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300',
      }
    case 'HIGH':
      return {
        label: isVietnamese ? 'Ưu tiên cao' : 'High',
        badgeClass:
          'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300',
      }
    case 'LOW':
      return {
        label: isVietnamese ? 'Thấp' : 'Low',
        badgeClass: 'border-border bg-surface-subtle text-text-tertiary',
      }
    default:
      return {
        label: isVietnamese ? 'Bình thường' : 'Normal',
        badgeClass:
          'border-sky-200/80 bg-sky-50/80 text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/50 dark:text-sky-300',
      }
  }
}

export interface NotificationDateGroup {
  id: string
  label: string
  items: Notification[]
}

export function groupNotificationsByDate(
  notifications: Notification[],
  isVietnamese: boolean,
): NotificationDateGroup[] {
  const pinned: Notification[] = []
  const today: Notification[] = []
  const yesterday: Notification[] = []
  const thisWeek: Notification[] = []
  const older: Notification[] = []

  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const startOfYesterday = startOfToday - 86_400_000
  const startOfWeek = startOfToday - 7 * 86_400_000

  for (const item of notifications) {
    if (item.is_pinned) {
      pinned.push(item)
      continue
    }

    const createdMs = new Date(item.created_at).getTime()
    if (createdMs >= startOfToday) {
      today.push(item)
    } else if (createdMs >= startOfYesterday) {
      yesterday.push(item)
    } else if (createdMs >= startOfWeek) {
      thisWeek.push(item)
    } else {
      older.push(item)
    }
  }

  const groups: NotificationDateGroup[] = []
  if (pinned.length > 0) {
    groups.push({ id: 'pinned', label: isVietnamese ? 'Đã ghim' : 'Pinned', items: pinned })
  }
  if (today.length > 0) {
    groups.push({ id: 'today', label: isVietnamese ? 'Hôm nay' : 'Today', items: today })
  }
  if (yesterday.length > 0) {
    groups.push({ id: 'yesterday', label: isVietnamese ? 'Hôm qua' : 'Yesterday', items: yesterday })
  }
  if (thisWeek.length > 0) {
    groups.push({ id: 'week', label: isVietnamese ? '7 ngày qua' : 'Last 7 days', items: thisWeek })
  }
  if (older.length > 0) {
    groups.push({ id: 'older', label: isVietnamese ? 'Trước đó' : 'Earlier', items: older })
  }

  return groups
}
