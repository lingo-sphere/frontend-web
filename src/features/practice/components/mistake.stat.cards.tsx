// Lưới thẻ thống kê KPI cho Sổ tay lỗi sai với dải màu nhấn trái, badge trạng thái và sóng mini.
'use client'

import { useId } from 'react'
import type { LucideIcon } from 'lucide-react'

export type MistakeStatTone =
  | 'indigo'
  | 'rose'
  | 'amber'
  | 'emerald'
  | 'purple'
  | 'blue'
  | 'teal'

export interface MistakeStatCardItem {
  id: string
  label: string
  value: string | number
  subtitle?: string
  badge?: string
  badgeTone?: 'accent' | 'positive' | 'danger' | 'neutral'
  icon: LucideIcon
  tone: MistakeStatTone
}

export interface MistakeStatCardsProps {
  items: MistakeStatCardItem[]
  columns?: 4 | 5
}

const WAVE_PATHS = [
  'M 0,25 C 52,20 104,27 156,22 C 208,18 254,25 300,21',
  'M 0,23 C 48,27 102,19 154,24 C 206,28 256,20 300,23',
  'M 0,24 C 58,19 112,26 164,21 C 214,17 258,25 300,20',
  'M 0,22 C 52,27 108,20 158,25 C 210,28 256,19 300,22',
  'M 0,25 C 50,21 100,26 150,21 C 204,17 252,24 300,20',
]

const TONE_STYLES: Record<
  MistakeStatTone,
  {
    strip: string
    iconBg: string
    valueText: string
    accentBadge: string
    stroke: string
    fillStart: string
    fillEnd: string
  }
> = {
  indigo: {
    strip: 'bg-indigo-500',
    iconBg:
      'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/70 dark:border-indigo-800/60',
    valueText: 'text-slate-900 dark:text-slate-50',
    accentBadge:
      'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60',
    stroke: '#6366f1',
    fillStart: 'rgba(99, 102, 241, 0.22)',
    fillEnd: 'rgba(99, 102, 241, 0.01)',
  },
  rose: {
    strip: 'bg-rose-500',
    iconBg:
      'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/70 dark:border-rose-800/60',
    valueText: 'text-rose-600 dark:text-rose-400',
    accentBadge:
      'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/60',
    stroke: '#f43f5e',
    fillStart: 'rgba(244, 63, 94, 0.22)',
    fillEnd: 'rgba(244, 63, 94, 0.01)',
  },
  amber: {
    strip: 'bg-amber-500',
    iconBg:
      'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200/70 dark:border-amber-800/60',
    valueText: 'text-amber-600 dark:text-amber-400',
    accentBadge:
      'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/60',
    stroke: '#f59e0b',
    fillStart: 'rgba(245, 158, 11, 0.22)',
    fillEnd: 'rgba(245, 158, 11, 0.01)',
  },
  emerald: {
    strip: 'bg-emerald-500',
    iconBg:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-800/60',
    valueText: 'text-emerald-600 dark:text-emerald-400',
    accentBadge:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60',
    stroke: '#10b981',
    fillStart: 'rgba(16, 185, 129, 0.22)',
    fillEnd: 'rgba(16, 185, 129, 0.01)',
  },
  purple: {
    strip: 'bg-purple-500',
    iconBg:
      'bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200/70 dark:border-purple-800/60',
    valueText: 'text-purple-600 dark:text-purple-400',
    accentBadge:
      'bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200/60 dark:border-purple-800/60',
    stroke: '#a855f7',
    fillStart: 'rgba(168, 85, 247, 0.22)',
    fillEnd: 'rgba(168, 85, 247, 0.01)',
  },
  blue: {
    strip: 'bg-blue-500',
    iconBg:
      'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/70 dark:border-blue-800/60',
    valueText: 'text-blue-600 dark:text-blue-400',
    accentBadge:
      'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/60 dark:border-blue-800/60',
    stroke: '#3b82f6',
    fillStart: 'rgba(59, 130, 246, 0.22)',
    fillEnd: 'rgba(59, 130, 246, 0.01)',
  },
  teal: {
    strip: 'bg-teal-500',
    iconBg:
      'bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 border border-teal-200/70 dark:border-teal-800/60',
    valueText: 'text-teal-600 dark:text-teal-400',
    accentBadge:
      'bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 border border-teal-200/60 dark:border-teal-800/60',
    stroke: '#14b8a6',
    fillStart: 'rgba(20, 184, 166, 0.22)',
    fillEnd: 'rgba(20, 184, 166, 0.01)',
  },
}

export function MistakeStatCards({ items, columns = 4 }: MistakeStatCardsProps) {
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '')
  const gridClass =
    columns === 5
      ? 'grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5'
      : 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'

  return (
    <div className={gridClass}>
      {items.map((item, index) => {
        const style = TONE_STYLES[item.tone]
        const CardIcon = item.icon
        const wavePath = WAVE_PATHS[index % WAVE_PATHS.length]
        const areaPath = `${wavePath} L 300,34 L 0,34 Z`
        const gradientId = `mistake-stat-grad-${item.tone}-${index}-${baseId}`

        const badgeClass =
          item.badgeTone === 'positive'
            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60'
            : item.badgeTone === 'danger'
            ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/60'
            : item.badgeTone === 'neutral'
            ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700'
            : style.accentBadge

        return (
          <div
            key={item.id}
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
          >
            <div
              className={`absolute left-0 top-0 bottom-0 z-20 w-1 rounded-l-2xl ${style.strip}`}
            />

            <div className="relative z-10 flex flex-1 flex-col justify-between p-4 pl-5 pb-1.5">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.iconBg}`}
                  >
                    <CardIcon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <span className="truncate text-xs font-semibold tracking-tight text-slate-600 dark:text-slate-300">
                    {item.label}
                  </span>
                </div>

                {item.badge && (
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${badgeClass}`}
                  >
                    {item.badge}
                  </span>
                )}
              </div>

              <div className="mt-0.5">
                <div
                  className={`text-2xl sm:text-[26px] font-black leading-none tracking-tight tabular-nums ${style.valueText}`}
                >
                  {item.value}
                </div>
                {item.subtitle && (
                  <p className="mt-1.5 truncate text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
                    {item.subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="pointer-events-none relative mt-1 h-7 w-full overflow-hidden sm:h-8">
              <svg
                viewBox="0 0 300 34"
                preserveAspectRatio="none"
                className="h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={style.fillStart} />
                    <stop offset="100%" stopColor={style.fillEnd} />
                  </linearGradient>
                </defs>
                <path d={areaPath} fill={`url(#${gradientId})`} />
                <path
                  d={wavePath}
                  fill="none"
                  stroke={style.stroke}
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
        )
      })}
    </div>
  )
}
