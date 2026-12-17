// Thanh điều hướng danh mục trang Cài đặt tối ưu cho Desktop và Mobile Web.
'use client'

import {
  ChevronRight,
  Crown,
  Headphones,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { TabIndicator } from '@/components/motion/tab.transition'

export type SettingsTab = 'system' | 'account' | 'appearance' | 'vip' | 'contact'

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
  const { t } = useTranslation()

  const tabsConfig: SidebarTabConfig[] = [
    {
      id: 'system',
      label: t('settings.tabSystem'),
      desc: t('settings.tabSystemDesc'),
      icon: SlidersHorizontal,
      iconIdleClass: 'border-primary/15 bg-primary-soft text-primary',
    },
    {
      id: 'account',
      label: t('settings.tabAccount'),
      desc: t('settings.tabAccountDesc'),
      icon: ShieldCheck,
      iconIdleClass:
        'border-sky-200/70 bg-sky-50 text-sky-600 dark:border-sky-800/50 dark:bg-sky-950/50 dark:text-sky-400',
    },
    {
      id: 'appearance',
      label: t('settings.tabAppearance'),
      desc: t('settings.tabAppearanceDesc'),
      icon: Sun,
      iconIdleClass:
        'border-violet-200/70 bg-violet-50 text-violet-600 dark:border-violet-800/50 dark:bg-violet-950/50 dark:text-violet-400',
    },
    {
      id: 'vip',
      label: t('settings.tabVip'),
      desc: t('settings.tabVipDesc'),
      icon: Crown,
      iconIdleClass:
        'border-amber-200/70 bg-amber-50 text-amber-600 dark:border-amber-800/50 dark:bg-amber-950/50 dark:text-amber-300',
      badge: isPremium
        ? isVi
          ? 'VIP'
          : 'Active'
        : isVi
          ? 'Nâng cấp'
          : 'Upgrade',
    },
    {
      id: 'contact',
      label: isVi ? 'Liên hệ quản trị viên' : 'Contact administrator',
      desc: isVi ? 'Hỗ trợ tài khoản, khóa học và góp ý' : 'Account, course support and feedback',
      icon: Headphones,
      iconIdleClass:
        'border-emerald-200/70 bg-emerald-50 text-emerald-600 dark:border-emerald-800/50 dark:bg-emerald-950/50 dark:text-emerald-400',
    },
  ]

  return (
    <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24">
      <div
        role="tablist"
        aria-label={t('settings.navLabel')}
        className="flex gap-2 overflow-x-auto pb-1 lg:hidden"
      >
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
              className={`relative inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors duration-150 cursor-pointer ${
                isActive
                  ? 'border-transparent text-white'
                  : 'border-border/80 bg-card text-text-secondary hover:border-primary/40 hover:text-text-primary'
              }`}
            >
              {isActive ? (
                <TabIndicator
                  layoutId="settings-tab-mobile"
                  className="rounded-full bg-primary shadow-xs"
                />
              ) : null}
              <span className="relative z-10 inline-flex items-center gap-2">
                <IconComp size={14} />
                <span>{tab.label}</span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="hidden rounded-3xl border border-border/80 bg-card p-3 shadow-2xs lg:block">
        <div className="px-3 pb-2 pt-1 text-[11px] font-extrabold uppercase tracking-[0.12em] text-text-tertiary">
          {t('settings.navLabel')}
        </div>

        <nav
          className="space-y-1"
          role="tablist"
          aria-orientation="vertical"
          aria-label={t('settings.navLabel')}
        >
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
                {isActive ? (
                  <TabIndicator
                    layoutId="settings-tab-desktop"
                    className="rounded-2xl bg-primary shadow-sm"
                  />
                ) : null}
                <div className="relative z-10 flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-transform duration-150 group-hover:scale-105 ${
                      isActive
                        ? 'border-white/25 bg-white/15 text-white'
                        : tab.iconIdleClass
                    }`}
                  >
                    <IconComp size={17} />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold leading-snug">
                      {tab.label}
                    </div>
                    <div
                      className={`truncate text-[11px] ${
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
                          : 'bg-primary-soft text-primary'
                    }`}
                  >
                    {tab.badge}
                  </span>
                ) : (
                  <ChevronRight
                    size={15}
                    className={`relative z-10 shrink-0 transition-transform duration-150 ${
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
