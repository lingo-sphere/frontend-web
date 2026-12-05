// Tab cài đặt giao diện sáng tối có khung xem trước trực quan và tùy chọn ngôn ngữ hệ thống.
'use client'

import { Check, Globe, Laptop, Moon, Palette, Sun } from 'lucide-react'
import { SettingsSectionCard } from '@/features/settings/components/settings.ui'
import type { UserPreferences } from '@/features/user/types/user'

interface SettingsAppearanceTabProps {
  preferences: UserPreferences
  onSelectTheme: (theme: 'light' | 'dark' | 'system') => void
  onSelectLanguage: (lang: 'vi' | 'en') => void
  currentLanguage: string
  isVi: boolean
}

function ThemePreviewFrame({ mode }: { mode: 'light' | 'dark' | 'system' }) {
  if (mode === 'light') {
    return (
      <div className="h-24 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2.5 shadow-2xs">
        <div className="flex h-full gap-2">
          <div className="w-8 space-y-1.5 rounded-lg bg-white p-1.5 shadow-2xs">
            <div className="h-1.5 w-full rounded-full bg-indigo-600" />
            <div className="h-1.5 w-4/5 rounded-full bg-slate-200" />
            <div className="h-1.5 w-3/5 rounded-full bg-slate-200" />
          </div>
          <div className="flex flex-1 flex-col gap-1.5">
            <div className="h-4 rounded-md bg-white px-2 py-1 shadow-2xs">
              <div className="h-1.5 w-12 rounded-full bg-slate-300" />
            </div>
            <div className="grid flex-1 grid-cols-2 gap-1.5">
              <div className="rounded-md bg-indigo-50 p-1.5">
                <div className="h-1.5 w-8 rounded-full bg-indigo-400" />
              </div>
              <div className="rounded-md bg-white p-1.5 shadow-2xs">
                <div className="h-1.5 w-8 rounded-full bg-slate-200" />
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (mode === 'dark') {
    return (
      <div className="h-24 w-full overflow-hidden rounded-xl border border-slate-700 bg-slate-950 p-2.5 shadow-2xs">
        <div className="flex h-full gap-2">
          <div className="w-8 space-y-1.5 rounded-lg bg-slate-900 p-1.5">
            <div className="h-1.5 w-full rounded-full bg-indigo-400" />
            <div className="h-1.5 w-4/5 rounded-full bg-slate-700" />
            <div className="h-1.5 w-3/5 rounded-full bg-slate-700" />
          </div>
          <div className="flex flex-1 flex-col gap-1.5">
            <div className="h-4 rounded-md bg-slate-900 px-2 py-1">
              <div className="h-1.5 w-12 rounded-full bg-slate-600" />
            </div>
            <div className="grid flex-1 grid-cols-2 gap-1.5">
              <div className="rounded-md bg-indigo-950/90 p-1.5">
                <div className="h-1.5 w-8 rounded-full bg-indigo-400" />
              </div>
              <div className="rounded-md bg-slate-900 p-1.5">
                <div className="h-1.5 w-8 rounded-full bg-slate-700" />
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex h-24 w-full overflow-hidden rounded-xl border border-border shadow-2xs">
      <div className="flex w-1/2 flex-col gap-1.5 bg-slate-50 p-2.5">
        <div className="h-3.5 rounded-md bg-white p-1 shadow-2xs">
          <div className="h-1.5 w-8 rounded-full bg-indigo-500" />
        </div>
        <div className="flex-1 rounded-md bg-white p-1.5 shadow-2xs">
          <div className="h-1.5 w-10 rounded-full bg-slate-200" />
        </div>
      </div>
      <div className="flex w-1/2 flex-col gap-1.5 bg-slate-950 p-2.5">
        <div className="h-3.5 rounded-md bg-slate-900 p-1">
          <div className="h-1.5 w-8 rounded-full bg-indigo-400" />
        </div>
        <div className="flex-1 rounded-md bg-slate-900 p-1.5">
          <div className="h-1.5 w-10 rounded-full bg-slate-700" />
        </div>
      </div>
    </div>
  )
}

export function SettingsAppearanceTab({
  preferences,
  onSelectTheme,
  onSelectLanguage,
  currentLanguage,
  isVi,
}: SettingsAppearanceTabProps) {
  const themeOptions = [
    {
      id: 'light' as const,
      title: isVi ? 'Giao diện Sáng' : 'Light Mode',
      desc: isVi ? 'Sáng sủa, rõ nét cho ban ngày' : 'Crisp daytime contrast',
      icon: Sun,
    },
    {
      id: 'dark' as const,
      title: isVi ? 'Giao diện Tối' : 'Dark Mode',
      desc: isVi ? 'Dịu mắt, tập trung ban đêm' : 'Comfortable low-light tones',
      icon: Moon,
    },
    {
      id: 'system' as const,
      title: isVi ? 'Theo hệ thống' : 'System Sync',
      desc: isVi ? 'Tự động khớp cài đặt thiết bị' : 'Matches OS appearance',
      icon: Laptop,
    },
  ]

  const languages = [
    {
      code: 'vi' as const,
      shortCode: 'VI',
      name: 'Tiếng Việt',
      native: 'Tiếng Việt (Việt Nam)',
      badgeClass: 'from-rose-500 to-amber-500',
    },
    {
      code: 'en' as const,
      shortCode: 'EN',
      name: 'English',
      native: 'English (International)',
      badgeClass: 'from-[#232DC4] to-sky-500',
    },
  ]

  return (
    <div className="space-y-6">
      <SettingsSectionCard
        icon={Palette}
        tone="violet"
        title={isVi ? 'Giao diện hiển thị (Sáng / Tối)' : 'Theme Mode'}
        description={
          isVi
            ? 'Chọn giao diện phù hợp với thị giác và môi trường học tập của bạn'
            : 'Choose a display theme that fits your study environment'
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {themeOptions.map((item) => {
            const isSelected = preferences.theme === item.id
            const IconComponent = item.icon

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTheme(item.id)}
                className={`group flex flex-col gap-3 rounded-2xl border p-3.5 text-left transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? 'border-indigo-500 bg-gradient-to-b from-indigo-50/75 via-card to-card shadow-sm ring-2 ring-indigo-500/20 dark:from-indigo-950/35'
                    : 'border-border/85 bg-surface-subtle/30 hover:-translate-y-0.5 hover:border-border hover:bg-card hover:shadow-xs'
                }`}
              >
                <ThemePreviewFrame mode={item.id} />

                <div className="flex items-start justify-between gap-2 px-0.5">
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-extrabold text-text-primary">
                      <IconComponent
                        size={15}
                        className={
                          isSelected
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-text-tertiary'
                        }
                      />
                      <span>{item.title}</span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-text-secondary">
                      {item.desc}
                    </p>
                  </div>

                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-border bg-card'
                    }`}
                  >
                    {isSelected && <Check size={11} strokeWidth={3} />}
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        icon={Globe}
        tone="sky"
        title={isVi ? 'Ngôn ngữ giao diện' : 'System Language'}
        description={
          isVi
            ? 'Thay đổi ngôn ngữ hiển thị trên thanh điều hướng và các trang học tập'
            : 'Change the display language across navigation and study pages'
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {languages.map((lang) => {
            const isSelected = currentLanguage === lang.code
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => onSelectLanguage(lang.code)}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? 'border-indigo-500 bg-gradient-to-r from-indigo-50/80 via-card to-card shadow-sm ring-2 ring-indigo-500/20 dark:from-indigo-950/35'
                    : 'border-border/85 bg-surface-subtle/30 hover:border-border hover:bg-card'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-sm font-black tracking-wider text-white shadow-sm ${lang.badgeClass}`}
                  >
                    {lang.shortCode}
                  </span>
                  <div>
                    <div className="text-sm font-extrabold text-text-primary">
                      {lang.name}
                    </div>
                    <div className="text-xs text-text-secondary">
                      {lang.native}
                    </div>
                  </div>
                </div>

                {isSelected && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10.5px] font-extrabold text-white">
                    <Check size={11} strokeWidth={3} />
                    <span>{isVi ? 'Đang dùng' : 'Active'}</span>
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </SettingsSectionCard>
    </div>
  )
}
