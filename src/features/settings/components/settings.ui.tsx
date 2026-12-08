// Bộ thành phần thẻ cài đặt và công tắc bật tắt tối giản đồng nhất ngôn ngữ thiết kế Mobile và Web.
'use client'

import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'

export type SettingsTone = 'indigo' | 'sky' | 'amber' | 'violet' | 'emerald' | 'rose'

interface ToneConfig {
  iconBox: string
  rowIcon: string
  rowActive: string
}

const TONE_MAP: Record<SettingsTone, ToneConfig> = {
  indigo: {
    iconBox: 'bg-primary-soft text-primary border border-primary/15',
    rowIcon: 'bg-primary-soft text-primary border border-primary/15',
    rowActive: 'bg-primary-soft/35 border-primary/25',
  },
  sky: {
    iconBox:
      'bg-sky-50 text-sky-600 border border-sky-200/70 dark:bg-sky-950/50 dark:text-sky-400 dark:border-sky-800/50',
    rowIcon:
      'bg-sky-50 text-sky-600 border border-sky-200/70 dark:bg-sky-950/50 dark:text-sky-400 dark:border-sky-800/50',
    rowActive:
      'bg-sky-50/40 border-sky-200/80 dark:bg-sky-950/25 dark:border-sky-800/50',
  },
  amber: {
    iconBox:
      'bg-amber-50 text-amber-600 border border-amber-200/70 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-800/50',
    rowIcon:
      'bg-amber-50 text-amber-600 border border-amber-200/70 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-800/50',
    rowActive:
      'bg-amber-50/40 border-amber-200/80 dark:bg-amber-950/25 dark:border-amber-800/50',
  },
  violet: {
    iconBox:
      'bg-violet-50 text-violet-600 border border-violet-200/70 dark:bg-violet-950/50 dark:text-violet-400 dark:border-violet-800/50',
    rowIcon:
      'bg-violet-50 text-violet-600 border border-violet-200/70 dark:bg-violet-950/50 dark:text-violet-400 dark:border-violet-800/50',
    rowActive:
      'bg-violet-50/40 border-violet-200/80 dark:bg-violet-950/25 dark:border-violet-800/50',
  },
  emerald: {
    iconBox:
      'bg-emerald-50 text-emerald-600 border border-emerald-200/70 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800/50',
    rowIcon:
      'bg-emerald-50 text-emerald-600 border border-emerald-200/70 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800/50',
    rowActive:
      'bg-emerald-50/40 border-emerald-200/80 dark:bg-emerald-950/25 dark:border-emerald-800/50',
  },
  rose: {
    iconBox:
      'bg-rose-50 text-rose-600 border border-rose-200/70 dark:bg-rose-950/50 dark:text-rose-400 dark:border-rose-800/50',
    rowIcon:
      'bg-rose-50 text-rose-600 border border-rose-200/70 dark:bg-rose-950/50 dark:text-rose-400 dark:border-rose-800/50',
    rowActive:
      'bg-rose-50/40 border-rose-200/80 dark:bg-rose-950/25 dark:border-rose-800/50',
  },
}

interface SettingsSectionCardProps {
  icon: LucideIcon
  tone?: SettingsTone
  title: string
  description?: string
  rightSlot?: ReactNode
  noPadding?: boolean
  children: ReactNode
}

export function SettingsSectionCard({
  icon: HeaderIcon,
  tone = 'indigo',
  title,
  description,
  rightSlot,
  noPadding = false,
  children,
}: SettingsSectionCardProps) {
  const styles = TONE_MAP[tone]

  return (
    <section className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-2xs">
      <div className="flex flex-col justify-between gap-3 border-b border-border/65 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${styles.iconBox}`}
          >
            <HeaderIcon size={17} />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold tracking-tight text-text-primary sm:text-[15px]">
              {title}
            </h2>
            {description ? (
              <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
                {description}
              </p>
            ) : null}
          </div>
        </div>
        {rightSlot ? <div className="shrink-0">{rightSlot}</div> : null}
      </div>

      <div className={noPadding ? '' : 'p-5 sm:p-6'}>{children}</div>
    </section>
  )
}

interface SettingsToggleSwitchProps {
  checked: boolean
  disabled?: boolean
  onToggle: () => void
  ariaLabel: string
}

export function SettingsToggleSwitch({
  checked,
  disabled = false,
  onToggle,
  ariaLabel,
}: SettingsToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onToggle}
      className={`relative inline-flex h-6.5 w-11.5 shrink-0 items-center rounded-full border p-0.5 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
      } ${
        checked
          ? 'border-primary bg-primary'
          : 'border-border bg-surface-subtle hover:border-border/90'
      }`}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 520, damping: 34 }}
        className={`block h-5 w-5 rounded-full bg-white shadow-xs ${
          checked ? 'ml-auto' : 'mr-auto'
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
  disabled?: boolean
  actionSlot?: ReactNode
  onToggle: () => void
  children?: ReactNode
}

export function SettingsToggleRow({
  icon: RowIcon,
  tone = 'indigo',
  title,
  description,
  badge,
  checked,
  disabled = false,
  actionSlot,
  onToggle,
  children,
}: SettingsToggleRowProps) {
  const styles = TONE_MAP[tone]

  return (
    <div className="border-b border-border/60 px-5 py-4 transition-colors last:border-b-0 sm:px-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3.5">
          <div
            className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${styles.rowIcon}`}
          >
            <RowIcon size={18} />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-text-primary">
                {title}
              </span>
              {badge ? (
                <span className="rounded-full border border-border/80 bg-surface-subtle px-2 py-0.5 text-[10.5px] font-bold text-text-secondary">
                  {badge}
                </span>
              ) : null}
            </div>
            <p className="text-xs leading-relaxed text-text-secondary">
              {description}
            </p>
            {actionSlot ? <div className="pt-1.5">{actionSlot}</div> : null}
          </div>
        </div>

        <div className="pt-1">
          <SettingsToggleSwitch
            checked={checked}
            disabled={disabled}
            onToggle={onToggle}
            ariaLabel={title}
          />
        </div>
      </div>

      {children ? <div className="mt-4 sm:pl-13.5">{children}</div> : null}
    </div>
  )
}
