// Thẻ hiển thị bộ thẻ từ vựng flashcard theo phong cách thiết kế card hình học dải sóng xanh ngọc đồng bộ với hệ thống.
'use client'

import { Layers3, BookOpen, Play, ArrowRight, Sparkles, Check } from 'lucide-react'
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'
import { formatDeckTitleNoOrphan } from '@/features/vocabulary/utils/deck.filter.utils'

interface TopicInfo {
  _id?: string
  name_en?: string
  name_vi?: string
  icon?: string
  color?: string
}

interface VocabularyDeckCardProps {
  pack: Deck
  index?: number
  packTopic?: TopicInfo | null
  isEnrolled: boolean
  isVietnamese: boolean
  onDeckClick: (pack: Deck) => void
}

export function VocabularyDeckCard({
  pack,
  isEnrolled,
  isVietnamese,
  onDeckClick,
}: VocabularyDeckCardProps) {
  const targetBand = pack.settings?.target_band
  const examPart = pack.settings?.exam_part
  const cardCount = pack.card_count ?? 0
  const totalUsers = pack.total_users || 0

  const title = formatDeckTitleNoOrphan(
    (isVietnamese && pack.name_vi ? pack.name_vi : pack.name || pack.title) || '',
  )
  const description =
    isVietnamese && pack.description_vi
      ? pack.description_vi
      : pack.description || (isVietnamese ? 'Bộ thẻ từ vựng ôn luyện thông minh theo chuẩn SRS' : 'Vocabulary flashcard deck')

  const ribbonTitle = targetBand ? `BAND ${targetBand}` : 'TOEIC VOCAB'
  const ribbonSubtitle = examPart
    ? examPart.replace('_', ' ')
    : pack.cefr_level
      ? `CEFR ${pack.cefr_level}`
      : isVietnamese
        ? 'TỪ VỰNG CHUẨN'
        : 'OFFICIAL PACK'
  const deckCode = `#DK-${String(pack._id || pack.id || '001').slice(-3).toUpperCase()}`

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onDeckClick(pack)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onDeckClick(pack)
        }
      }}
      className="group relative h-[270px] w-full cursor-pointer select-none overflow-hidden rounded-[26px] border border-border/80 bg-surface dark:bg-card shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:border-indigo-500/50 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/40 hover:shadow-indigo-500/10"
    >
      <div className="absolute top-0 left-0 z-20 flex flex-col justify-center rounded-br-[36px] bg-gradient-to-r from-indigo-600 via-indigo-500 to-blue-500 px-4 py-2.5 pr-7 shadow-xs">
        <span className="text-xs font-black tracking-wider uppercase text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)] sm:text-sm">
          {ribbonTitle}
        </span>
        <span className="text-[10px] font-extrabold uppercase tracking-wide text-indigo-100 whitespace-nowrap sm:text-[11px]">
          {ribbonSubtitle}
        </span>
      </div>

      <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
        {isEnrolled ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1 text-[10.5px] font-bold text-indigo-700 dark:text-indigo-300 backdrop-blur-xs shadow-2xs">
            <Check size={11} className="stroke-[3]" />
            <span>{isVietnamese ? 'Đang học' : 'Enrolled'}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-surface-subtle/80 px-2.5 py-1 text-[10.5px] font-bold text-text-secondary backdrop-blur-xs shadow-2xs">
            <Sparkles size={11} className="text-amber-500" />
            <span>{cardCount} {isVietnamese ? 'thẻ từ' : 'cards'}</span>
          </span>
        )}
      </div>

      <div className="relative z-10 space-y-1.5 pt-16 pr-16 pl-4 sm:pt-17 sm:pr-20 sm:pl-4.5">
        <h3 className="line-clamp-2 text-sm font-black leading-snug text-text-primary transition-colors duration-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 sm:text-[15px]">
          {title}
        </h3>
        <p className="line-clamp-2 text-[11px] leading-relaxed text-text-tertiary">
          {description}
        </p>
      </div>

      <svg
        className="pointer-events-none absolute right-0 bottom-0 z-10 h-[125px] w-[80%]"
        viewBox="0 0 300 120"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M 0 120 C 35 120 45 75 90 48 C 135 22 185 0 300 0 L 300 120 Z"
          className="fill-[#0c192c] dark:fill-[#07111e]"
        />
      </svg>

      <div className="absolute right-3.5 bottom-9 z-20 flex max-w-[70%] items-center justify-end gap-2.5">
        <div className="space-y-0.5 text-right text-[10px] font-semibold leading-tight text-slate-200/95 sm:text-[11px]">
          <div className="flex items-center justify-end gap-1.5">
            <span>{cardCount} {isVietnamese ? 'từ vựng' : 'words'}</span>
          </div>
          <div className="flex items-center justify-end gap-1.5">
            <span>{totalUsers.toLocaleString()} {isVietnamese ? 'học viên' : 'learners'}</span>
          </div>
          <div className="flex items-center justify-end gap-1.5">
            <span>{isVietnamese ? 'Chuẩn Spaced SRS' : 'Spaced Repetition SRS'}</span>
          </div>
          <div className="flex items-center justify-end gap-1.5 text-indigo-400 font-bold">
            <span>{isVietnamese ? 'Mục tiêu' : 'Target'} {targetBand ? `Band ${targetBand}` : 'TOEIC 650+'}</span>
          </div>
        </div>

        <div className="my-auto flex w-7 shrink-0 flex-col items-center justify-between gap-1.5 rounded-full bg-white py-2 shadow-md transition-all duration-300 group-hover:shadow-indigo-500/25 sm:w-7.5 dark:bg-slate-100">
          <Layers3 size={11} className="text-slate-900" />
          <BookOpen size={11} className="text-slate-900" />
          <Sparkles size={11} className="text-slate-900" />
          <Play size={11} className="fill-indigo-600 text-indigo-600 transition-transform duration-200 group-hover:scale-115" />
        </div>
      </div>

      <div className="absolute bottom-2 left-4 z-10">
        <span className="font-mono text-[10px] font-bold text-text-tertiary">
          {deckCode}
        </span>
      </div>

      <div className="absolute right-0 bottom-0 left-[18%] z-30 flex h-7 items-center justify-between rounded-tl-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-blue-500 px-3 shadow-xs">
        <div className="flex w-full items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wide text-white sm:text-[10.5px]">
          <span className="whitespace-nowrap shrink-0">
            {targetBand ? `BAND ${targetBand}` : 'FLASHCARD'}
          </span>
          <span className="text-indigo-100/60 shrink-0">|</span>
          <span className="whitespace-nowrap shrink-0">
            {pack.cefr_level ? `CEFR ${pack.cefr_level}` : `${cardCount} ${isVietnamese ? 'THẺ' : 'CARDS'}`}
          </span>
          <span className="text-indigo-100/60 shrink-0">|</span>
          <span className="flex items-center gap-1 font-black whitespace-nowrap shrink-0">
            <span>{isEnrolled ? (isVietnamese ? 'HỌC TIẾP' : 'CONTINUE') : (isVietnamese ? 'HỌC NGAY' : 'STUDY')}</span>
            <ArrowRight size={11} className="transition-transform duration-200 group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </div>
  )
}
