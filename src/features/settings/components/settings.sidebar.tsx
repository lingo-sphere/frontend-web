// Thanh điều hướng danh mục cài đặt với biểu tượng phân sắc và giao diện tối ưu cho desktop và mobile.
'use client'

import {
  Bell,
  ChevronRight,
  Crown,
  Eye,
  GraduationCap,
  ShieldCheck,
  Sun,
  type LucideIcon,
} from 'lucide-react'
import { TabIndicator } from '@/components/motion/tab.transition'

export type SettingsTab =
  | 'account'
  | 'learning'
  | 'notifications'
  | 'appearance'
  | 'privacy'
  | 'vip'

interface SettingsSidebarProps {
  activeTab: SettingsTab
  onSelectTab: (tab: SettingsTab) => void
  isVi: boolean
  isPremium: boolean
}

interface SidebarTabConfig {
  id: SettingsTab
  label: string
  desc: string
  icon: LucideIcon
  iconIdleClass: string
  badge?: string
}

export function SettingsSidebar({
  activeTab,
  onSelectTab,
  isVi,
  isPremium,
}: SettingsSidebarProps) {
  const tabsConfig: SidebarTabConfig[] = [
    {
      id: 'account',
      label: isVi ? 'Tài khoản & Bảo mật' : 'Account & Security',
      desc: isVi
        ? 'Thông tin cá nhân, email, mật khẩu'
        : 'Personal info, email, password',
      icon: ShieldCheck,
      iconIdleClass:
        'border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400',
    },
    {
      id: 'learning',
      label: isVi ? 'Trải nghiệm học tập' : 'Learning Experience',
      desc: isVi
        ? 'Phát âm, phiên âm IPA, mục tiêu ngày'
        : 'Audio, IPA, daily study goals',
      icon: GraduationCap,
      iconIdleClass:
        'border-sky-200/80 bg-sky-50 text-sky-600 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-400',
    },
    {
      id: 'notifications',
      label: isVi ? 'Thông báo & Nhắc nhở' : 'Notifications',
      desc: isVi
        ? 'Thông báo đẩy, email, giờ yên tĩnh'
        : 'Push alerts, email, quiet hours',
      icon: Bell,
      iconIdleClass:
        'border-amber-200/80 bg-amber-50 text-amber-600 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-400',
    },
    {
      id: 'appearance',
      label: isVi ? 'Giao diện & Ngôn ngữ' : 'Appearance & Language',
      desc: isVi
        ? 'Chế độ sáng tối, ngôn ngữ hệ thống'
        : 'Dark/Light mode, app language',
      icon: Sun,
      iconIdleClass:
        'border-violet-200/80 bg-violet-50 text-violet-600 dark:border-violet-800/60 dark:bg-violet-950/60 dark:text-violet-400',
    },
    {
      id: 'privacy',
      label: isVi ? 'Quyền riêng tư' : 'Privacy & Social',
      desc: isVi
        ? 'Bảng xếp hạng, hiển thị hồ sơ'
        : 'Leaderboard, profile visibility',
      icon: Eye,
      iconIdleClass:
        'border-emerald-200/80 bg-emerald-50 text-emerald-600 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-400',
    },
    {
      id: 'vip',
      label: isVi ? 'Gói thành viên VIP' : 'VIP Membership',
      desc: isVi
        ? 'Đặc quyền học tập không giới hạn'
        : 'Unlimited learning access',
      icon: Crown,
      iconIdleClass:
        'border-amber-300/80 bg-gradient-to-br from-amber-50 to-orange-50 text-amber-600 dark:border-amber-700/60 dark:from-amber-950/60 dark:to-orange-950/50 dark:text-amber-300',
      badge: isPremium
        ? isVi
          ? 'VIP'
          : 'Active'
        : isVi
          ? 'Nâng cấp'
          : 'Upgrade',
    },
  ]

  return (
    <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24">
      <div role="tablist" aria-label={isVi ? 'Danh mục cài đặt' : 'Settings Navigation'} className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
        {tabsConfig.map((tab) => {
          const IconComp = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectTab(tab.id)}
              className={`relative inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-extrabold transition-colors duration-150 cursor-pointer ${
                isActive
                  ? 'border-transparent text-white'
                  : 'border-border/85 bg-card text-text-secondary hover:border-indigo-300 hover:text-text-primary'
              }`}
            >
              {isActive && (
                <TabIndicator
                  layoutId="settings-tab-mobile"
                  className="rounded-full bg-gradient-to-r from-[#232DC4] to-[#4f46e5] shadow-sm"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-2">
                <IconComp size={14} />
                <span>{tab.label}</span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="hidden rounded-[26px] border border-border/85 bg-card p-3 shadow-2xs lg:block">
        <div className="px-3 pb-2.5 pt-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-text-tertiary">
          {isVi ? 'Danh mục cài đặt' : 'Settings Navigation'}
        </div>

        <nav className="space-y-1.5" role="tablist" aria-orientation="vertical" aria-label={isVi ? 'Danh mục cài đặt' : 'Settings Navigation'}>
          {tabsConfig.map((tab) => {
            const IconComp = tab.icon
            const isActive = activeTab === tab.id

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectTab(tab.id)}
                className={`group relative flex w-full items-center justify-between gap-2.5 rounded-2xl p-3 text-left transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'text-white'
                    : 'text-text-secondary hover:bg-surface-subtle/80 hover:text-text-primary'
                }`}
              >
                {isActive && (
                  <TabIndicator
                    layoutId="settings-tab-desktop"
                    className="rounded-2xl bg-gradient-to-r from-[#232DC4] via-[#3441DC] to-[#4f46e5] shadow-md shadow-indigo-600/20"
                  />
                )}
                <div className="relative z-10 flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105 ${
                      isActive
                        ? 'border-white/25 bg-white/18 text-white'
                        : tab.iconIdleClass
                    }`}
                  >
                    <IconComp size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-extrabold leading-snug">
                      {tab.label}
                    </div>
                    <div
                      className={`truncate text-[11px] font-medium ${
                        isActive ? 'text-white/80' : 'text-text-tertiary'
                      }`}
                    >
                      {tab.desc}
                    </div>
                  </div>
                </div>

                {tab.badge ? (
                  <span
                    className={`relative z-10 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : isPremium
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    }`}
                  >
                    {tab.badge}
                  </span>
                ) : (
                  <ChevronRight
                    size={15}
                    className={`relative z-10 shrink-0 transition-transform duration-200 ${
                      isActive
                        ? 'translate-x-0.5 text-white/90'
                        : 'text-text-tertiary/60 group-hover:translate-x-0.5 group-hover:text-text-secondary'
                    }`}
                  />
                )}
              </button>
            )
          })}
        </nav>
      </div>
    </aside>
  )
}
