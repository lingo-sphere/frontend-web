// Thẻ chọn 6 cấp độ ngữ pháp CEFR (A1-C2) với thanh nhấn màu, tiến độ thật và đồ họa sóng mini.
'use client'

import { useId } from 'react'
import { Check, Lock } from 'lucide-react'
import type { GrammarLevelSummary } from '@/features/practice/types/grammar-practice'

export type GrammarCefrLevel = GrammarLevelSummary['level']

export interface GrammarLevelCardsProps {
  selectedLevel: GrammarCefrLevel
  levels: GrammarLevelSummary[]
  isLoading: boolean
  hasError: boolean
  isVietnamese: boolean
  onSelectLevel: (level: GrammarCefrLevel) => void
}

type LevelTone = 'indigo' | 'sky' | 'emerald' | 'teal' | 'amber' | 'violet'

interface GrammarLevelMeta {
  level: GrammarCefrLevel
  name: string
  descVi: string
  descEn: string
  tone: LevelTone
  wavePath: string
}

const GRAMMAR_LEVEL_METAS: readonly GrammarLevelMeta[] = [
  {
    level: 'A1',
    name: 'Beginner',
    descVi: 'Nền tảng',
    descEn: 'Foundations',
    tone: 'indigo',
    wavePath: 'M 0,18 C 50,13 105,21 155,15 C 205,11 255,18 300,14',
  },
  {
    level: 'A2',
    name: 'Elementary',
    descVi: 'Giao tiếp cơ bản',
    descEn: 'Basic Usage',
    tone: 'sky',
    wavePath: 'M 0,16 C 55,21 110,12 165,17 C 215,21 260,13 300,16',
  },
  {
    level: 'B1',
    name: 'Intermediate',
    descVi: 'Độc lập',
    descEn: 'Independent',
    tone: 'emerald',
    wavePath: 'M 0,17 C 45,12 100,20 155,14 C 210,10 255,19 300,14',
  },
  {
    level: 'B2',
    name: 'Upper-Inter',
    descVi: 'Cấu trúc phức tạp',
    descEn: 'Complex Forms',
    tone: 'teal',
    wavePath: 'M 0,15 C 55,20 105,12 160,17 C 215,20 260,12 300,16',
  },
  {
    level: 'C1',
    name: 'Advanced',
    descVi: 'Nâng cao',
    descEn: 'Advanced Nuance',
    tone: 'amber',
    wavePath: 'M 0,18 C 50,13 110,20 165,14 C 215,10 260,18 300,14',
  },
  {
    level: 'C2',
    name: 'Proficiency',
    descVi: 'Thành thạo',
    descEn: 'Mastery',
    tone: 'violet',
    wavePath: 'M 0,15 C 50,20 105,13 160,18 C 210,21 255,12 300,15',
  },
]

const TONE_STYLES: Record<
  LevelTone,
  {
    strip: string
    activeCard: string
    emblemActive: string
    emblemUnlocked: string
    pillActive: string
    barFill: string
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
      'bg-indigo-50/50 dark:bg-indigo-950/35 border-indigo-400/85 dark:border-indigo-500/65 ring-2 ring-indigo-500/15 shadow-md shadow-indigo-500/10',
    emblemActive: 'bg-indigo-600 text-white border border-indigo-600 shadow-xs',
    emblemUnlocked:
      'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/75 dark:border-indigo-800/60',
    pillActive: 'bg-indigo-600 text-white',
    barFill: 'bg-indigo-500',
    focusRing: 'focus-visible:ring-indigo-500',
    stroke: '#6366f1',
    fillStart: 'rgba(99, 102, 241, 0.16)',
    fillStartActive: 'rgba(99, 102, 241, 0.30)',
    fillEnd: 'rgba(99, 102, 241, 0.01)',
  },
  sky: {
    strip: 'bg-sky-500',
    activeCard:
      'bg-sky-50/50 dark:bg-sky-950/35 border-sky-400/85 dark:border-sky-500/65 ring-2 ring-sky-500/15 shadow-md shadow-sky-500/10',
    emblemActive: 'bg-sky-600 text-white border border-sky-600 shadow-xs',
    emblemUnlocked:
      'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/75 dark:border-sky-800/60',
    pillActive: 'bg-sky-600 text-white',
    barFill: 'bg-sky-500',
    focusRing: 'focus-visible:ring-sky-500',
    stroke: '#0ea5e9',
    fillStart: 'rgba(14, 165, 233, 0.16)',
    fillStartActive: 'rgba(14, 165, 233, 0.30)',
    fillEnd: 'rgba(14, 165, 233, 0.01)',
  },
  emerald: {
    strip: 'bg-emerald-500',
    activeCard:
      'bg-emerald-50/50 dark:bg-emerald-950/35 border-emerald-400/85 dark:border-emerald-500/65 ring-2 ring-emerald-500/15 shadow-md shadow-emerald-500/10',
    emblemActive: 'bg-emerald-600 text-white border border-emerald-600 shadow-xs',
    emblemUnlocked:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/75 dark:border-emerald-800/60',
    pillActive: 'bg-emerald-600 text-white',
    barFill: 'bg-emerald-500',
    focusRing: 'focus-visible:ring-emerald-500',
    stroke: '#10b981',
    fillStart: 'rgba(16, 185, 129, 0.16)',
    fillStartActive: 'rgba(16, 185, 129, 0.30)',
    fillEnd: 'rgba(16, 185, 129, 0.01)',
  },
  teal: {
    strip: 'bg-teal-500',
    activeCard:
      'bg-teal-50/50 dark:bg-teal-950/35 border-teal-400/85 dark:border-teal-500/65 ring-2 ring-teal-500/15 shadow-md shadow-teal-500/10',
    emblemActive: 'bg-teal-600 text-white border border-teal-600 shadow-xs',
    emblemUnlocked:
      'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200/75 dark:border-teal-800/60',
    pillActive: 'bg-teal-600 text-white',
    barFill: 'bg-teal-500',
    focusRing: 'focus-visible:ring-teal-500',
    stroke: '#14b8a6',
    fillStart: 'rgba(20, 184, 166, 0.16)',
    fillStartActive: 'rgba(20, 184, 166, 0.30)',
    fillEnd: 'rgba(20, 184, 166, 0.01)',
  },
  amber: {
    strip: 'bg-amber-500',
    activeCard:
      'bg-amber-50/55 dark:bg-amber-950/35 border-amber-400/85 dark:border-amber-500/65 ring-2 ring-amber-500/15 shadow-md shadow-amber-500/10',
    emblemActive: 'bg-amber-500 text-white border border-amber-500 shadow-xs',
    emblemUnlocked:
      'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/75 dark:border-amber-800/60',
    pillActive: 'bg-amber-500 text-white',
    barFill: 'bg-amber-500',
    focusRing: 'focus-visible:ring-amber-500',
    stroke: '#f59e0b',
    fillStart: 'rgba(245, 158, 11, 0.16)',
    fillStartActive: 'rgba(245, 158, 11, 0.30)',
    fillEnd: 'rgba(245, 158, 11, 0.01)',
  },
  violet: {
    strip: 'bg-violet-500',
    activeCard:
      'bg-violet-50/50 dark:bg-violet-950/35 border-violet-400/85 dark:border-violet-500/65 ring-2 ring-violet-500/15 shadow-md shadow-violet-500/10',
    emblemActive: 'bg-violet-600 text-white border border-violet-600 shadow-xs',
    emblemUnlocked:
      'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-200/75 dark:border-violet-800/60',
    pillActive: 'bg-violet-600 text-white',
    barFill: 'bg-violet-500',
    focusRing: 'focus-visible:ring-violet-500',
    stroke: '#8b5cf6',
    fillStart: 'rgba(139, 92, 246, 0.16)',
    fillStartActive: 'rgba(139, 92, 246, 0.30)',
    fillEnd: 'rgba(139, 92, 246, 0.01)',
  },
}

export function GrammarLevelCards({
  selectedLevel,
  levels,
  isLoading,
  hasError,
  isVietnamese,
  onSelectLevel,
}: GrammarLevelCardsProps) {
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '')

  return (
    <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
      {GRAMMAR_LEVEL_METAS.map((meta) => {
        const isSelected = selectedLevel === meta.level
        const levelData = levels.find((entry) => entry.level === meta.level)
        const isUnlocked = levelData ? levelData.is_unlocked : meta.level === 'A1'
        const isDisabled = !isUnlocked || isLoading || hasError
        const totalTopics = levelData?.total_topics
        const completedTopics = levelData?.completed_topics
        const completionRate = levelData?.completion_rate ?? 0
        const accuracyRate = levelData?.accuracy_rate ?? 0
        const isMastered = isUnlocked && completionRate >= 80 && accuracyRate >= 80
        const style = TONE_STYLES[meta.tone]
        const gradientId = `grammar-lvl-grad-${meta.level}-${baseId}`
        const areaPath = `${meta.wavePath} L 300,26 L 0,26 Z`

        return (
          <button
            key={meta.level}
            type="button"
            disabled={isDisabled}
            aria-pressed={isSelected}
            onClick={() => onSelectLevel(meta.level)}
            className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${style.focusRing} ${
              isSelected
                ? `${style.activeCard} cursor-pointer`
                : isUnlocked
                ? 'bg-white dark:bg-slate-900 border-slate-200/85 dark:border-slate-800 shadow-xs hover:-translate-y-0.5 hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer'
                : 'bg-slate-50/75 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800/80 cursor-not-allowed'
            }`}
          >
            <div
              className={`absolute left-0 top-0 bottom-0 rounded-l-2xl z-20 transition-all duration-200 ${style.strip} ${
                isSelected ? 'w-1.5' : isUnlocked ? 'w-1' : 'w-1 opacity-35'
              }`}
            />

            <div className="relative z-10 flex flex-1 flex-col justify-between p-3.5 pl-4 pb-2">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex h-8 min-w-[42px] items-center justify-center rounded-xl px-2 text-xs font-black tracking-tight transition-all duration-200 ${
                    isSelected
                      ? style.emblemActive
                      : isUnlocked
                      ? style.emblemUnlocked
                      : 'border border-slate-200/80 bg-slate-100/90 text-slate-500 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-400'
                  }`}
                >
                  {meta.level}
                </span>

                {!isUnlocked ? (
                  <span
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-white/80 text-slate-400 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-500"
                    aria-label={isVietnamese ? 'Chưa mở khóa' : 'Locked'}
                  >
                    <Lock className="h-3 w-3" aria-hidden="true" />
                  </span>
                ) : isMastered ? (
                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                    <Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" />
                    <span>{isVietnamese ? 'Đạt' : 'Done'}</span>
                  </span>
                ) : isSelected ? (
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold shadow-xs ${style.pillActive}`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" />
                    <span>{isVietnamese ? 'Đang học' : 'Active'}</span>
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200/70 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-400">
                    <span>{isVietnamese ? 'Mở' : 'Open'}</span>
                  </span>
                )}
              </div>

              <div className="mt-2.5">
                <p
                  className={`truncate text-[14px] font-extrabold tracking-tight leading-snug ${
                    isUnlocked
                      ? 'text-slate-900 dark:text-slate-50'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {meta.name}
                </p>
                <p
                  className={`mt-0.5 truncate text-[11px] font-medium ${
                    isUnlocked
                      ? 'text-slate-500 dark:text-slate-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {isVietnamese ? meta.descVi : meta.descEn}
                </p>
              </div>

              <div className="mt-3 pt-2 border-t border-slate-200/60 dark:border-slate-800/80">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isUnlocked ? style.barFill : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                    style={{ width: `${isUnlocked ? Math.min(100, Math.max(0, completionRate)) : 0}%` }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-1 text-[10.5px] font-semibold tabular-nums">
                  <span className="truncate text-slate-500 dark:text-slate-400">
                    {typeof totalTopics === 'number' && typeof completedTopics === 'number'
                      ? `${completedTopics}/${totalTopics} ${isVietnamese ? 'chủ đề' : 'topics'}`
                      : isLoading
                      ? '—'
                      : isVietnamese
                      ? 'Chưa có dữ liệu'
                      : 'No data'}
                  </span>
                  <span
                    className={`shrink-0 ${
                      isUnlocked
                        ? 'text-slate-700 dark:text-slate-200 font-bold'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {isUnlocked
                      ? typeof levelData?.completion_rate === 'number'
                        ? `${completionRate}%`
                        : '—'
                      : isVietnamese
                      ? 'Khóa'
                      : 'Locked'}
                  </span>
                </div>
              </div>
            </div>

            <div
              className={`pointer-events-none relative h-5 w-full overflow-hidden ${
                isUnlocked ? 'opacity-100' : 'opacity-30'
              }`}
            >
              <svg
                viewBox="0 0 300 26"
                preserveAspectRatio="none"
                className="h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor={isSelected ? style.fillStartActive : style.fillStart}
                    />
                    <stop offset="100%" stopColor={style.fillEnd} />
                  </linearGradient>
                </defs>
                <path d={areaPath} fill={`url(#${gradientId})`} />
                <path
                  d={meta.wavePath}
                  fill="none"
                  stroke={style.stroke}
                  strokeWidth={isSelected ? '2' : '1.4'}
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
