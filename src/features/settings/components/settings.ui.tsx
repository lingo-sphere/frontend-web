// Bộ thành phần thẻ cài đặt và công tắc bật tắt dùng chung cho tất cả các tab trang Cài đặt.
'use client'

import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export type SettingsTone = 'indigo' | 'sky' | 'amber' | 'violet' | 'emerald' | 'rose'

interface ToneConfig {
  headerBg: string
  iconBox: string
  rowActive: string
  rowIcon: string
}

const TONE_MAP: Record<SettingsTone, ToneConfig> = {
  indigo: {
    headerBg:
      'from-indigo-50/75 via-card to-card dark:from-indigo-950/35 dark:via-card dark:to-card',
    iconBox:
      'bg-gradient-to-br from-[#232DC4] to-[#4f46e5] text-white shadow-sm shadow-indigo-600/20',
    rowActive:
      'border-indigo-200/90 bg-indigo-50/45 dark:border-indigo-800/50 dark:bg-indigo-950/25',
    rowIcon:
      'border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400',
  },
  sky: {
    headerBg:
      'from-sky-50/75 via-card to-card dark:from-sky-950/35 dark:via-card dark:to-card',
    iconBox:
      'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-500/20',
    rowActive:
      'border-sky-200/90 bg-sky-50/45 dark:border-sky-800/50 dark:bg-sky-950/25',
    rowIcon:
      'border-sky-200/80 bg-sky-50 text-sky-600 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-400',
  },
  amber: {
    headerBg:
      'from-amber-50/75 via-card to-card dark:from-amber-950/35 dark:via-card dark:to-card',
    iconBox:
      'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-500/20',
    rowActive:
      'border-amber-200/90 bg-amber-50/45 dark:border-amber-800/50 dark:bg-amber-950/25',
    rowIcon:
      'border-amber-200/80 bg-amber-50 text-amber-600 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-400',
  },
  violet: {
    headerBg:
      'from-violet-50/75 via-card to-card dark:from-violet-950/35 dark:via-card dark:to-card',
    iconBox:
      'bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-sm shadow-violet-500/20',
    rowActive:
      'border-violet-200/90 bg-violet-50/45 dark:border-violet-800/50 dark:bg-violet-950/25',
    rowIcon:
      'border-violet-200/80 bg-violet-50 text-violet-600 dark:border-violet-800/60 dark:bg-violet-950/60 dark:text-violet-400',
  },
  emerald: {
    headerBg:
      'from-emerald-50/75 via-card to-card dark:from-emerald-950/35 dark:via-card dark:to-card',
    iconBox:
      'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/20',
    rowActive:
      'border-emerald-200/90 bg-emerald-50/45 dark:border-emerald-800/50 dark:bg-emerald-950/25',
    rowIcon:
      'border-emerald-200/80 bg-emerald-50 text-emerald-600 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-400',
  },
  rose: {
    headerBg:
      'from-rose-50/75 via-card to-card dark:from-rose-950/35 dark:via-card dark:to-card',
    iconBox:
      'bg-gradient-to-br from-rose-500 to-orange-500 text-white shadow-sm shadow-rose-500/20',
    rowActive:
      'border-rose-200/90 bg-rose-50/45 dark:border-rose-800/50 dark:bg-rose-950/25',
    rowIcon:
      'border-rose-200/80 bg-rose-50 text-rose-600 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-400',
  },
}

interface SettingsSectionCardProps {
  icon: LucideIcon
  tone?: SettingsTone
  title: string
  description?: string
  rightSlot?: ReactNode
  children: ReactNode
}

export function SettingsSectionCard({
  icon: HeaderIcon,
  tone = 'indigo',
  title,
  description,
  rightSlot,
  children,
}: SettingsSectionCardProps) {
  const styles = TONE_MAP[tone]

  return (
    <section className="overflow-hidden rounded-[26px] border border-border/85 bg-card shadow-2xs transition-shadow hover:shadow-sm">
      <div
        className={`flex flex-col justify-between gap-3 border-b border-border/75 bg-gradient-to-r px-5 py-4.5 sm:flex-row sm:items-center sm:px-6 ${styles.headerBg}`}
      >
        <div className="flex items-center gap-3.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${styles.iconBox}`}
          >
            <HeaderIcon size={18} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-black tracking-tight text-text-primary sm:text-base">
              {title}
            </h3>
            {description && (
              <p className="mt-0.5 text-xs text-text-secondary">{description}</p>
            )}
          </div>
        </div>
        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>

      <div className="p-5 sm:p-6">{children}</div>
    </section>
  )
}

interface SettingsToggleSwitchProps {
  checked: boolean
  onToggle: () => void
  ariaLabel: string
}

export function SettingsToggleSwitch({
  checked,
  onToggle,
  ariaLabel,
}: SettingsToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onToggle}
      className={`relative inline-flex h-6.5 w-12 shrink-0 items-center rounded-full border transition-all duration-200 cursor-pointer ${
        checked
          ? 'border-indigo-600 bg-gradient-to-r from-[#232DC4] to-[#4f46e5] shadow-sm shadow-indigo-600/25'
          : 'border-border bg-surface-subtle hover:border-border/80'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? 'translate-x-6' : 'translate-x-0.5'
        }`}
      />
    </button>
  )
}

interface SettingsToggleRowProps {
  icon: LucideIcon
  tone?: SettingsTone
  title: string
  description: string
  badge?: string
  checked: boolean
  onToggle: () => void
}

export function SettingsToggleRow({
  icon: RowIcon,
  tone = 'indigo',
  title,
  description,
  badge,
  checked,
  onToggle,
}: SettingsToggleRowProps) {
  const styles = TONE_MAP[tone]

  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-2xl border p-4 transition-all duration-200 ${
        checked
          ? styles.rowActive
          : 'border-border/80 bg-surface-subtle/35 hover:bg-surface-subtle/60'
      }`}
    >
      <div className="flex min-w-0 items-start gap-3.5">
        <div
          className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${styles.rowIcon}`}
        >
          <RowIcon size={18} />
        </div>
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold text-text-primary sm:text-sm">
              {title}
            </span>
            {badge && (
              <span className="rounded-md border border-border/80 bg-card px-2 py-0.5 font-mono text-[10.5px] font-bold text-text-secondary">
                {badge}
              </span>
            )}
          </div>
          <p className="text-xs leading-relaxed text-text-secondary">
            {description}
          </p>
        </div>
      </div>

      <SettingsToggleSwitch
        checked={checked}
        onToggle={onToggle}
        ariaLabel={title}
      />
    </div>
  )
}
