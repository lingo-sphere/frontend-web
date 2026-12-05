// Thẻ chọn chế độ / dạng bài luyện tập dùng chung (đồng bộ thiết kế viền màu trái, badge, radio dot và đồ họa sóng mini của ReadingModeCards).
'use client'

import { useId } from 'react'
import { Check, type LucideIcon } from 'lucide-react'

export type PracticeModeTone = 'indigo' | 'emerald' | 'teal' | 'amber' | 'violet' | 'rose'

export interface PracticeModeItem<T extends string = string> {
  id: T
  label: string
  eyebrow: string
  tag: string
  description: string
  icon: LucideIcon
  tone: PracticeModeTone
  count?: number
}

export interface PracticeModeCardsProps<T extends string = string> {
  items: readonly PracticeModeItem<T>[]
  activeId: T
  isVi: boolean
  activeTotalCount?: number
  ariaLabel: string
  gridClassName?: string
  onSelect: (id: T) => void
}

const WAVE_PATHS = [
  'M 0,26 C 55,21 105,28 155,23 C 205,19 250,25 300,22',
  'M 0,24 C 50,28 100,20 155,25 C 210,29 255,21 300,24',
  'M 0,25 C 60,20 115,27 165,22 C 215,18 260,26 300,21',
  'M 0,23 C 55,28 110,21 160,26 C 210,29 255,20 300,23',
] as const

const TONE_STYLES: Record<
  PracticeModeTone,
  {
    strip: string
    activeCard: string
    iconIdle: string
    iconActive: string
    eyebrowActive: string
    titleActive: string
    badgeIdle: string
    badgeActive: string
    radioHover: string
    radioActive: string
    focusRing: string
    stroke: string
    fillStart: string
    fillStartActive: string
    fillEnd: string
  }
> = {
  indigo: {
    strip: 'bg-indigo-500',
    activeCard:
      'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-500 dark:border-indigo-400 ring-2 ring-indigo-500/20 shadow-md shadow-indigo-500/12',
    iconIdle:
      'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/70 dark:border-indigo-800/60',
    iconActive: 'bg-indigo-600 text-white border border-indigo-600 shadow-xs',
    eyebrowActive: 'text-indigo-700 dark:text-indigo-300',
    titleActive: 'text-indigo-950 dark:text-indigo-100',
    badgeIdle:
      'bg-slate-100/90 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700',
    badgeActive: 'bg-indigo-600 text-white border border-indigo-600 shadow-xs',
    radioHover: 'group-hover:border-indigo-400',
    radioActive: 'border-indigo-600 bg-indigo-600 ring-4 ring-indigo-500/20',
    focusRing: 'focus-visible:ring-indigo-500',
    stroke: '#6366f1',
    fillStart: 'rgba(99, 102, 241, 0.20)',
    fillStartActive: 'rgba(99, 102, 241, 0.34)',
    fillEnd: 'rgba(99, 102, 241, 0.01)',
  },
  emerald: {
    strip: 'bg-emerald-500',
    activeCard:
      'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-500 dark:border-emerald-400 ring-2 ring-emerald-500/20 shadow-md shadow-emerald-500/12',
    iconIdle:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-800/60',
    iconActive: 'bg-emerald-600 text-white border border-emerald-600 shadow-xs',
    eyebrowActive: 'text-emerald-700 dark:text-emerald-300',
    titleActive: 'text-emerald-950 dark:text-emerald-100',
    badgeIdle:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60',
    badgeActive: 'bg-emerald-600 text-white border border-emerald-600 shadow-xs',
    radioHover: 'group-hover:border-emerald-400',
    radioActive: 'border-emerald-600 bg-emerald-600 ring-4 ring-emerald-500/20',
    focusRing: 'focus-visible:ring-emerald-500',
    stroke: '#10b981',
    fillStart: 'rgba(16, 185, 129, 0.20)',
    fillStartActive: 'rgba(16, 185, 129, 0.34)',
    fillEnd: 'rgba(16, 185, 129, 0.01)',
  },
  teal: {
    strip: 'bg-teal-500',
    activeCard:
      'bg-teal-50/70 dark:bg-teal-950/40 border-teal-500 dark:border-teal-400 ring-2 ring-teal-500/20 shadow-md shadow-teal-500/12',
    iconIdle:
      'bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 border border-teal-200/70 dark:border-teal-800/60',
    iconActive: 'bg-teal-600 text-white border border-teal-600 shadow-xs',
    eyebrowActive: 'text-teal-700 dark:text-teal-300',
    titleActive: 'text-teal-950 dark:text-teal-100',
    badgeIdle:
      'bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 border border-teal-200/60 dark:border-teal-800/60',
    badgeActive: 'bg-teal-600 text-white border border-teal-600 shadow-xs',
    radioHover: 'group-hover:border-teal-400',
    radioActive: 'border-teal-600 bg-teal-600 ring-4 ring-teal-500/20',
    focusRing: 'focus-visible:ring-teal-500',
    stroke: '#14b8a6',
    fillStart: 'rgba(20, 184, 166, 0.20)',
    fillStartActive: 'rgba(20, 184, 166, 0.34)',
    fillEnd: 'rgba(20, 184, 166, 0.01)',
  },
  amber: {
    strip: 'bg-amber-500',
    activeCard:
      'bg-amber-50/75 dark:bg-amber-950/40 border-amber-500 dark:border-amber-400 ring-2 ring-amber-500/20 shadow-md shadow-amber-500/12',
    iconIdle:
      'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200/70 dark:border-amber-800/60',
    iconActive: 'bg-amber-500 text-white border border-amber-500 shadow-xs',
    eyebrowActive: 'text-amber-700 dark:text-amber-300',
    titleActive: 'text-amber-950 dark:text-amber-100',
    badgeIdle:
      'bg-slate-100/90 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700',
    badgeActive: 'bg-amber-500 text-white border border-amber-500 shadow-xs',
    radioHover: 'group-hover:border-amber-400',
    radioActive: 'border-amber-500 bg-amber-500 ring-4 ring-amber-500/20',
    focusRing: 'focus-visible:ring-amber-500',
    stroke: '#f59e0b',
    fillStart: 'rgba(245, 158, 11, 0.20)',
    fillStartActive: 'rgba(245, 158, 11, 0.34)',
    fillEnd: 'rgba(245, 158, 11, 0.01)',
  },
  violet: {
    strip: 'bg-violet-500',
    activeCard:
      'bg-violet-50/70 dark:bg-violet-950/40 border-violet-500 dark:border-violet-400 ring-2 ring-violet-500/20 shadow-md shadow-violet-500/12',
    iconIdle:
      'bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 border border-violet-200/70 dark:border-violet-800/60',
    iconActive: 'bg-violet-600 text-white border border-violet-600 shadow-xs',
    eyebrowActive: 'text-violet-700 dark:text-violet-300',
    titleActive: 'text-violet-950 dark:text-violet-100',
    badgeIdle:
      'bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 border border-violet-200/60 dark:border-violet-800/60',
    badgeActive: 'bg-violet-600 text-white border border-violet-600 shadow-xs',
    radioHover: 'group-hover:border-violet-400',
    radioActive: 'border-violet-600 bg-violet-600 ring-4 ring-violet-500/20',
    focusRing: 'focus-visible:ring-violet-500',
    stroke: '#8b5cf6',
    fillStart: 'rgba(139, 92, 246, 0.20)',
    fillStartActive: 'rgba(139, 92, 246, 0.34)',
    fillEnd: 'rgba(139, 92, 246, 0.01)',
  },
  rose: {
    strip: 'bg-rose-500',
    activeCard:
      'bg-rose-50/70 dark:bg-rose-950/40 border-rose-500 dark:border-rose-400 ring-2 ring-rose-500/20 shadow-md shadow-rose-500/12',
    iconIdle:
      'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/70 dark:border-rose-800/60',
    iconActive: 'bg-rose-600 text-white border border-rose-600 shadow-xs',
    eyebrowActive: 'text-rose-700 dark:text-rose-300',
    titleActive: 'text-rose-950 dark:text-rose-100',
    badgeIdle:
      'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/60',
    badgeActive: 'bg-rose-600 text-white border border-rose-600 shadow-xs',
    radioHover: 'group-hover:border-rose-400',
    radioActive: 'border-rose-600 bg-rose-600 ring-4 ring-rose-500/20',
    focusRing: 'focus-visible:ring-rose-500',
    stroke: '#f43f5e',
    fillStart: 'rgba(244, 63, 94, 0.20)',
    fillStartActive: 'rgba(244, 63, 94, 0.34)',
    fillEnd: 'rgba(244, 63, 94, 0.01)',
  },
}

export function PracticeModeCards<T extends string = string>({
  items,
  activeId,
  isVi,
  activeTotalCount,
  ariaLabel,
  gridClassName,
  onSelect,
}: PracticeModeCardsProps<T>) {
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '')
  const isCompact = items.length >= 5
  const containerClass =
    gridClassName ||
    'flex flex-nowrap gap-3 overflow-x-auto pb-1 scrollbar-none lg:grid lg:grid-flow-col lg:auto-cols-fr lg:overflow-visible lg:pb-0'

  return (
    <div role="radiogroup" aria-label={ariaLabel} className={containerClass}>
      {items.map((mode, idx) => {
        const isActive = activeId === mode.id
        const style = TONE_STYLES[mode.tone]
        const ModeIcon = mode.icon
        const wavePath = WAVE_PATHS[idx % WAVE_PATHS.length]
        const gradientId = `practice-mode-grad-${mode.tone}-${idx}-${baseId}`
        const areaPath = `${wavePath} L 300,36 L 0,36 Z`
        const countToShow = isActive && typeof activeTotalCount === 'number' ? activeTotalCount : mode.count

        return (
          <button
            key={mode.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => onSelect(mode.id)}
            className={`group relative flex min-w-[200px] shrink-0 lg:min-w-0 flex-col justify-between overflow-hidden rounded-2xl border text-left transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${style.focusRing} ${
              isActive
                ? style.activeCard
                : 'bg-white dark:bg-slate-900 border-slate-200/85 dark:border-slate-800 shadow-xs hover:-translate-y-0.5 hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <div
              className={`absolute left-0 top-0 bottom-0 rounded-l-2xl z-20 transition-all duration-200 ${style.strip} ${
                isActive ? 'w-1.5' : 'w-1'
              }`}
            />

            <div
              className={`relative z-10 flex flex-1 flex-col justify-between ${
                isCompact ? 'p-3 pl-4 pb-1.5' : 'p-4 pl-5 pb-2'
              }`}
            >
              <div className={`${isCompact ? 'mb-2 gap-1.5' : 'mb-2.5 gap-2'} flex items-center justify-between`}>
                <div className="flex items-center gap-1.5 min-w-0">
                  <div
                    className={`flex shrink-0 items-center justify-center rounded-lg transition-all duration-200 ${
                      isCompact ? 'h-7 w-7' : 'h-8 w-8'
                    } ${isActive ? style.iconActive : style.iconIdle}`}
                  >
                    <ModeIcon className={isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
                  </div>
                  <span
                    className={`truncate font-semibold tracking-tight transition-colors ${
                      isCompact ? 'text-[11px]' : 'text-xs'
                    } ${isActive ? style.eyebrowActive : 'text-slate-600 dark:text-slate-300'}`}
                  >
                    {mode.eyebrow}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full font-bold transition-all ${
                      isCompact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
                    } ${isActive ? style.badgeActive : style.badgeIdle}`}
                  >
                    {isActive ? (
                      <>
                        <Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" />
                        <span>
                          {typeof countToShow === 'number'
                            ? isVi
                              ? `${countToShow} bài`
                              : `${countToShow}`
                            : isVi
                              ? 'Đang chọn'
                              : 'Selected'}
                        </span>
                      </>
                    ) : (
                      <>
                        <span aria-hidden="true">•</span>
                        <span>
                          {typeof mode.count === 'number'
                            ? isVi
                              ? `${mode.count} bài`
                              : `${mode.count}`
                            : mode.tag}
                        </span>
                      </>
                    )}
                  </span>

                  <span
                    aria-hidden="true"
                    className={`flex shrink-0 items-center justify-center rounded-full border-2 transition-all duration-200 ${
                      isCompact ? 'h-4 w-4' : 'h-5 w-5'
                    } ${
                      isActive
                        ? style.radioActive
                        : `border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900 ${style.radioHover}`
                    }`}
                  >
                    {isActive && (
                      <span
                        className={`rounded-full bg-white shadow-2xs ${
                          isCompact ? 'h-1.5 w-1.5' : 'h-2 w-2'
                        }`}
                      />
                    )}
                  </span>
                </div>
              </div>

              <div>
                <h2
                  className={`font-black tracking-tight leading-snug transition-colors ${
                    isCompact ? 'text-[15px] xl:text-[16px]' : 'text-[18px] sm:text-[19px]'
                  } ${isActive ? style.titleActive : 'text-slate-900 dark:text-slate-50'}`}
                >
                  {mode.label}
                </h2>
                <p
                  className={`mt-1 line-clamp-2 font-medium leading-relaxed text-slate-500 dark:text-slate-400 ${
                    isCompact ? 'text-[11px]' : 'text-[12px]'
                  }`}
                >
                  {mode.description}
                </p>
              </div>
            </div>

            <div
              className={`pointer-events-none relative mt-1 w-full overflow-hidden ${
                isCompact ? 'h-6' : 'h-8 sm:h-9'
              }`}
            >
              <svg
                viewBox="0 0 300 36"
                preserveAspectRatio="none"
                className="h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor={isActive ? style.fillStartActive : style.fillStart}
                    />
                    <stop offset="100%" stopColor={style.fillEnd} />
                  </linearGradient>
                </defs>
                <path d={areaPath} fill={`url(#${gradientId})`} />
                <path
                  d={wavePath}
                  fill="none"
                  stroke={style.stroke}
                  strokeWidth={isActive ? '2.25' : '1.75'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </button>
        )
      })}
    </div>
  )
}
