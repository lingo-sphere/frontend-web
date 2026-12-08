// Thẻ chỉ số KPI cá nhân thiết kế tinh gọn với hộp biểu tượng và màu sắc phân tầng trực quan.
'use client'

import { Icon } from '@/components/icon.map'

type StatTone = 'primary' | 'success' | 'warning' | 'error' | 'info'

interface StatToneStyle {
  card: string
  iconBox: string
  valueText: string
  orb: string
}

const TONE_STYLES: Record<StatTone, StatToneStyle> = {
  primary: {
    card: 'border-indigo-200/75 bg-gradient-to-br from-indigo-50/70 via-card to-card hover:border-indigo-300 dark:border-indigo-800/50 dark:from-indigo-950/35',
    iconBox:
      'bg-gradient-to-br from-[#232DC4] to-[#4f46e5] text-white shadow-sm shadow-indigo-600/20',
    valueText: 'text-indigo-700 dark:text-indigo-300',
    orb: 'bg-indigo-400/15',
  },
  success: {
    card: 'border-emerald-200/75 bg-gradient-to-br from-emerald-50/70 via-card to-card hover:border-emerald-300 dark:border-emerald-800/50 dark:from-emerald-950/35',
    iconBox:
      'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/20',
    valueText: 'text-emerald-700 dark:text-emerald-300',
    orb: 'bg-emerald-400/15',
  },
  warning: {
    card: 'border-amber-200/75 bg-gradient-to-br from-amber-50/70 via-card to-card hover:border-amber-300 dark:border-amber-800/50 dark:from-amber-950/35',
    iconBox:
      'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-500/20',
    valueText: 'text-amber-700 dark:text-amber-300',
    orb: 'bg-amber-400/15',
  },
  error: {
    card: 'border-rose-200/75 bg-gradient-to-br from-rose-50/70 via-card to-card hover:border-rose-300 dark:border-rose-800/50 dark:from-rose-950/35',
    iconBox:
      'bg-gradient-to-br from-rose-500 to-orange-500 text-white shadow-sm shadow-rose-500/20',
    valueText: 'text-rose-700 dark:text-rose-300',
    orb: 'bg-rose-400/15',
  },
  info: {
    card: 'border-sky-200/75 bg-gradient-to-br from-sky-50/70 via-card to-card hover:border-sky-300 dark:border-sky-800/50 dark:from-sky-950/35',
    iconBox:
      'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-500/20',
    valueText: 'text-sky-700 dark:text-sky-300',
    orb: 'bg-sky-400/15',
  },
}

export function StatCard({
  icon,
  label,
  value,
  subtext,
  color = 'primary',
}: {
  icon: string
  label: string
  value: string | number
  subtext?: string
  color?: StatTone
}) {
  const tone = TONE_STYLES[color]

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border px-4 py-2.5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${tone.card}`}
    >
      <div
        className={`pointer-events-none absolute -right-4 -top-4 h-16 w-16 rounded-full blur-2xl ${tone.orb}`}
      />
      <div className="relative flex items-center justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <p className="truncate text-[10.5px] font-bold uppercase tracking-wider text-text-tertiary">
            {label}
          </p>
          <div
            className={`truncate text-xl font-black tracking-tight tabular-nums ${tone.valueText}`}
          >
            {value}
          </div>
          {subtext && (
            <p className="truncate text-[11px] font-medium text-text-secondary">
              {subtext}
            </p>
          )}
        </div>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${tone.iconBox}`}
        >
          <Icon name={icon} size={18} />
        </div>
      </div>
    </div>
  )
}
