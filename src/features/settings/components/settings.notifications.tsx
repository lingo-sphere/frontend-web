// Tab cài đặt kênh nhận thông báo, âm thanh hiệu ứng và chế độ giờ yên tĩnh ban đêm.
'use client'

import {
  Bell,
  Check,
  Mail,
  Moon,
  Smartphone,
  Volume2,
  type LucideIcon,
} from 'lucide-react'
import {
  SettingsSectionCard,
  SettingsToggleRow,
  SettingsToggleSwitch,
} from '@/features/settings/components/settings.ui'
import type { UserPreferences } from '@/features/user/types/user'

interface SettingsNotificationsTabProps {
  preferences: UserPreferences
  setPreferences: React.Dispatch<React.SetStateAction<UserPreferences>>
  isVi: boolean
}

interface ChannelItem {
  key: 'push' | 'email' | 'sound'
  title: string
  desc: string
  icon: LucideIcon
  checked: boolean
  activeCard: string
  iconBox: string
}

export function SettingsNotificationsTab({
  preferences,
  setPreferences,
  isVi,
}: SettingsNotificationsTabProps) {
  const allEnabled = Boolean(preferences.notifications.allEnabled)
  const quietStart = preferences.notifications.quietHoursStart || '22:00'
  const quietEnd = preferences.notifications.quietHoursEnd || '08:00'

  const channels: ChannelItem[] = [
    {
      key: 'push',
      title: isVi ? 'Thông báo đẩy trình duyệt' : 'Browser Push',
      desc: isVi
        ? 'Hiển thị thông báo ngay khi có bài học hoặc nhắc nhở'
        : 'Real-time popups for lessons and study alerts',
      icon: Smartphone,
      checked: preferences.notifications.push,
      activeCard:
        'border-indigo-300/90 bg-gradient-to-br from-indigo-50/75 via-card to-card dark:border-indigo-700/60 dark:from-indigo-950/35',
      iconBox:
        'border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400',
    },
    {
      key: 'email',
      title: isVi ? 'Gửi qua Email cá nhân' : 'Email Summaries',
      desc: isVi
        ? 'Nhận tổng hợp kết quả học tập tuần và biên lai khóa học'
        : 'Weekly learning summaries and course receipts',
      icon: Mail,
      checked: preferences.notifications.email,
      activeCard:
        'border-sky-300/90 bg-gradient-to-br from-sky-50/75 via-card to-card dark:border-sky-700/60 dark:from-sky-950/35',
      iconBox:
        'border-sky-200/80 bg-sky-50 text-sky-600 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-400',
    },
    {
      key: 'sound',
      title: isVi ? 'Âm thanh hiệu ứng' : 'Sound Effects',
      desc: isVi
        ? 'Phát âm báo nhẹ khi hoàn thành bài hoặc có thông báo mới'
        : 'Subtle chimes for completed exercises and new alerts',
      icon: Volume2,
      checked: preferences.notifications.sound,
      activeCard:
        'border-violet-300/90 bg-gradient-to-br from-violet-50/75 via-card to-card dark:border-violet-700/60 dark:from-violet-950/35',
      iconBox:
        'border-violet-200/80 bg-violet-50 text-violet-600 dark:border-violet-800/60 dark:bg-violet-950/60 dark:text-violet-400',
    },
  ]

  const handleToggleChannel = (key: 'push' | 'email' | 'sound') => {
    setPreferences((prev) => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [key]: !prev.notifications[key],
      },
    }))
  }

  return (
    <div className="space-y-6">
      <SettingsSectionCard
        icon={Bell}
        tone="amber"
        title={isVi ? 'Cho phép nhận thông báo' : 'System Notifications'}
        description={
          isVi
            ? 'Bật hoặc tắt toàn bộ thông báo nhắc học và cập nhật từ LingoSphere'
            : 'Master switch controlling all LingoSphere reminders and updates'
        }
        rightSlot={
          <div className="flex items-center gap-3">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                allEnabled
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'border-border bg-surface-subtle text-text-tertiary'
              }`}
            >
              {allEnabled
                ? isVi
                  ? 'Đang bật'
                  : 'Enabled'
                : isVi
                  ? 'Đang tắt'
                  : 'Paused'}
            </span>
            <SettingsToggleSwitch
              checked={allEnabled}
              onToggle={() =>
                setPreferences((prev) => ({
                  ...prev,
                  notifications: {
                    ...prev.notifications,
                    allEnabled: !prev.notifications.allEnabled,
                  },
                }))
              }
              ariaLabel={
                isVi ? 'Cho phép nhận thông báo' : 'Allow System Notifications'
              }
            />
          </div>
        }
      >
        <div className={`space-y-4 transition-opacity ${allEnabled ? '' : 'opacity-55'}`}>
          <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-text-tertiary">
            {isVi ? 'Kênh tiếp nhận thông báo' : 'Delivery Channels'}
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
            {channels.map((channel) => {
              const ChannelIcon = channel.icon
              return (
                <button
                  key={channel.key}
                  type="button"
                  onClick={() => handleToggleChannel(channel.key)}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer ${
                    channel.checked
                      ? `${channel.activeCard} shadow-2xs`
                      : 'border-border/80 bg-surface-subtle/35 hover:border-border hover:bg-card'
                  }`}
                >
                  <div className="flex w-full items-start justify-between gap-2">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${channel.iconBox}`}
                    >
                      <ChannelIcon size={18} />
                    </span>

                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border transition ${
                        channel.checked
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-border bg-card'
                      }`}
                    >
                      {channel.checked && <Check size={11} strokeWidth={3} />}
                    </span>
                  </div>

                  <div>
                    <div className="text-sm font-extrabold text-text-primary">
                      {channel.title}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                      {channel.desc}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        icon={Moon}
        tone="violet"
        title={isVi ? 'Lịch giờ yên tĩnh' : 'Quiet Hours Schedule'}
        description={
          isVi
            ? 'Bảo vệ thời gian nghỉ ngơi của bạn khỏi các thông báo vào ban đêm'
            : 'Protect your rest hours from overnight alerts'
        }
      >
        <SettingsToggleRow
          icon={Moon}
          tone="violet"
          title={
            isVi
              ? 'Chế độ giờ yên tĩnh (Không làm phiền ban đêm)'
              : 'Quiet Hours (Do Not Disturb)'
          }
          badge={`${quietStart} – ${quietEnd}`}
          description={
            isVi
              ? `Hệ thống tự động tắt âm và tạm hoãn gửi thông báo từ ${quietStart} đến ${quietEnd} sáng hôm sau.`
              : `Automatically mutes and holds notifications from ${quietStart} to ${quietEnd}.`
          }
          checked={Boolean(preferences.notifications.quietHoursEnabled)}
          onToggle={() =>
            setPreferences((prev) => ({
              ...prev,
              notifications: {
                ...prev.notifications,
                quietHoursEnabled: !prev.notifications.quietHoursEnabled,
              },
            }))
          }
        />
      </SettingsSectionCard>
    </div>
  )
}
