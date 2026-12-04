// Thẻ chọn 4 chế độ luyện đọc Reading với viền màu nhấn trái, badge trạng thái và đồ họa sóng mini.
'use client'

import { useId } from 'react'
import { FileText, BookOpen, Target, Puzzle, Check, type LucideIcon } from 'lucide-react'
import type { ReadingType } from '@/features/practice/types/reading'

export interface ReadingModeCardsProps {
  activeTab: ReadingType
  isVi: boolean
  activeTotalCount?: number
  onSelectTab: (tab: ReadingType) => void
}

type ModeTone = 'indigo' | 'emerald' | 'teal' | 'amber'

interface ReadingModeConfig {
  id: ReadingType
  label: string
  eyebrowVi: string
  eyebrowEn: string
  tagVi: string
  tagEn: string
  descriptionVi: string
  descriptionEn: string
  icon: LucideIcon
  tone: ModeTone
  wavePath: string
}

const READING_MODES: readonly ReadingModeConfig[] = [
  {
    id: 'PART_6',
    label: 'TOEIC Part 6',
    eyebrowVi: 'Đục lỗ văn bản',
    eyebrowEn: 'Text Completion',
    tagVi: 'Part 6',
    tagEn: 'Part 6',
    descriptionVi:
      'Điền từ, cụm từ hoặc cả câu hoàn chỉnh vào các vị trí đục lỗ [1], [2], [3] trong đoạn văn',
    descriptionEn:
      'Fill in words, phrases, or full sentences into blanks [1], [2], [3] in passages',
    icon: FileText,
    tone: 'indigo',
    wavePath: 'M 0,26 C 55,21 105,28 155,23 C 205,19 250,25 300,22',
  },
  {
    id: 'PART_7',
    label: 'TOEIC Part 7',
    eyebrowVi: 'Đọc hiểu tài liệu',
    eyebrowEn: 'Comprehension',
    tagVi: 'Part 7',
    tagEn: 'Part 7',
    descriptionVi:
      'Đọc hiểu tài liệu thực tế (Email, Notice, Article, Advertisement, Schedule...)',
    descriptionEn:
      'Reading comprehension of authentic texts (Email, Notice, Article, Ad, Schedule...)',
    icon: BookOpen,
    tone: 'emerald',
    wavePath: 'M 0,24 C 50,28 100,20 155,25 C 210,29 255,21 300,24',
  },
  {
    id: 'REAL_WORLD_TASK',
    label: 'Real-World Task',
    eyebrowVi: 'Kịch bản nhiệm vụ',
    eyebrowEn: 'Task Scenarios',
    tagVi: 'Thực tế',
    tagEn: 'Task',
    descriptionVi:
      'Đọc và lọc thông tin từ bộ thẻ dữ liệu thực tế để hoàn thành kịch bản nhiệm vụ',
    descriptionEn:
      'Scan and extract info from authentic data cards to complete task scenarios',
    icon: Target,
    tone: 'teal',
    wavePath: 'M 0,25 C 60,20 115,27 165,22 C 215,18 260,26 300,21',
  },
  {
    id: 'INFO_MATCHING',
    label: 'Information Matching',
    eyebrowVi: 'Ghép thông tin',
    eyebrowEn: 'Info Matching',
    tagVi: 'Ghép A–D',
    tagEn: 'Match A–D',
    descriptionVi:
      'Đọc 4-5 đoạn thông tin ngắn [A], [B], [C], [D] và ghép phát biểu tương ứng',
    descriptionEn:
      'Read 4-5 short texts [A], [B], [C], [D] and match corresponding statements',
    icon: Puzzle,
    tone: 'amber',
    wavePath: 'M 0,23 C 55,28 110,21 160,26 C 210,29 255,20 300,23',
  },
]

export function isReadingType(value: string | null): value is ReadingType {
  return READING_MODES.some((mode) => mode.id === value)
}

const TONE_STYLES: Record<
  ModeTone,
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
}

export function ReadingModeCards({
  activeTab,
  isVi,
  activeTotalCount,
  onSelectTab,
}: ReadingModeCardsProps) {
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '')

  return (
    <div
      role="radiogroup"
      aria-label={isVi ? 'Chế độ luyện đọc Reading' : 'Reading practice modes'}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {READING_MODES.map((mode) => {
        const isActive = activeTab === mode.id
        const style = TONE_STYLES[mode.tone]
        const ModeIcon = mode.icon
        const gradientId = `reading-mode-grad-${mode.tone}-${baseId}`
        const areaPath = `${mode.wavePath} L 300,36 L 0,36 Z`

        return (
          <button
            key={mode.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => onSelectTab(mode.id)}
            className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border text-left transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${style.focusRing} ${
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

            <div className="relative z-10 flex flex-1 flex-col justify-between p-4 pl-5 pb-2">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all duration-200 ${
                      isActive ? style.iconActive : style.iconIdle
                    }`}
                  >
                    <ModeIcon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <span
                    className={`truncate text-xs font-semibold tracking-tight transition-colors ${
                      isActive
                        ? style.eyebrowActive
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {isVi ? mode.eyebrowVi : mode.eyebrowEn}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold transition-all ${
                      isActive ? style.badgeActive : style.badgeIdle
                    }`}
                  >
                    {isActive ? (
                      <>
                        <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                        <span>
                          {typeof activeTotalCount === 'number'
                            ? isVi
                              ? `${activeTotalCount} bài`
                              : `${activeTotalCount} items`
                            : isVi
                            ? 'Đang chọn'
                            : 'Selected'}
                        </span>
                      </>
                    ) : (
                      <>
                        <span aria-hidden="true">•</span>
                        <span>{isVi ? mode.tagVi : mode.tagEn}</span>
                      </>
                    )}
                  </span>

                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-200 ${
                      isActive
                        ? style.radioActive
                        : `border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900 ${style.radioHover}`
                    }`}
                  >
                    {isActive && (
                      <span className="h-2 w-2 rounded-full bg-white shadow-2xs" />
                    )}
                  </span>
                </div>
              </div>

              <div>
                <h2
                  className={`text-[18px] sm:text-[19px] font-black tracking-tight leading-snug transition-colors ${
                    isActive
                      ? style.titleActive
                      : 'text-slate-900 dark:text-slate-50'
                  }`}
                >
                  {mode.label}
                </h2>
                <p className="mt-1.5 line-clamp-2 text-[12px] font-medium leading-relaxed text-slate-500 dark:text-slate-400">
                  {isVi ? mode.descriptionVi : mode.descriptionEn}
                </p>
              </div>
            </div>

            <div className="pointer-events-none relative mt-1 h-8 w-full overflow-hidden sm:h-9">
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
                  d={mode.wavePath}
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
