// Thẻ hiển thị bài luyện nghe TOEIC Part 1 với ảnh sáng rõ không lớp phủ đen và phần thông tin gọn gàng phía dưới.
'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Play, ArrowRight, Camera, Headphones, Clock } from 'lucide-react'
import { resolveImageUrl } from '@/utils/media.utils'
import type { Part1Item } from '@/features/practice/types/listening-practice'

interface ListeningPart1CardProps {
  item: Part1Item
  isVietnamese: boolean
  categoryName: string
  onStartPractice: (item: Part1Item) => void
}

export function ListeningPart1Card({
  item,
  isVietnamese,
  categoryName,
  onStartPractice,
}: ListeningPart1CardProps) {
  const [hasImageError, setHasImageError] = useState(false)
  const imageUrl = item.image_url ? resolveImageUrl(item.image_url) : ''
  const title =
    isVietnamese && item.title_vi
      ? item.title_vi
      : item.title || (isVietnamese ? 'Bài mô tả tranh Part 1' : 'Part 1 Photograph')
  const cefr = item.cefr_level || 'B1'
  const difficulty = item.difficulty_level || 'MEDIUM'
  const durationSeconds = item.duration_seconds

  return (
    <article
      onClick={() => onStartPractice(item)}
      className="group flex h-full w-full cursor-pointer select-none flex-col overflow-hidden rounded-2xl sm:rounded-3xl border border-border/85 bg-card shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-indigo-400/70 hover:shadow-xl"
    >
      <div className="relative h-[175px] sm:h-[190px] w-full overflow-hidden bg-surface-subtle">
        {imageUrl && !hasImageError ? (
          <Image
            unoptimized
            fill
            sizes="(min-width: 1024px) 30vw, (min-width: 768px) 46vw, 100vw"
            src={imageUrl}
            alt={title}
            onError={() => setHasImageError(true)}
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-xs font-medium text-text-tertiary">
            <Camera size={24} aria-hidden="true" />
            <span>{isVietnamese ? 'Ảnh bài thi' : 'Test image'}</span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm">
            TOEIC PART 1
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-900 shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" aria-hidden="true" />
            <span>
              {cefr} • {difficulty}
            </span>
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
            <Camera size={12} className="flex-shrink-0" aria-hidden="true" />
            <span>{categoryName}</span>
          </div>

          <h3 className="text-sm sm:text-[15px] font-extrabold leading-snug tracking-tight text-text-primary transition-colors group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
            {title}
          </h3>

          <p className="text-[11.5px] leading-snug text-text-secondary">
            {isVietnamese
              ? 'Nghe 4 lựa chọn A, B, C, D để chọn câu miêu tả chân thực, chính xác nhất về bức ảnh.'
              : 'Listen to 4 options (A, B, C, D) to choose the most accurate description of the picture.'}
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/70 pt-2.5">
          <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-semibold text-text-tertiary">
            <span className="inline-flex items-center gap-1">
              <Headphones size={12} className="text-indigo-500" aria-hidden="true" />
              <span>{isVietnamese ? '4 lựa chọn' : '4 options'}</span>
            </span>
            {typeof durationSeconds === 'number' && durationSeconds > 0 && (
              <span className="inline-flex items-center gap-1">
                <Clock size={12} className="text-indigo-500" aria-hidden="true" />
                <span>{durationSeconds}s</span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onStartPractice(item)
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-sm shadow-indigo-600/20 transition-all hover:bg-indigo-700 active:scale-95 cursor-pointer"
          >
            <Play size={11} className="fill-current" aria-hidden="true" />
            <span>{isVietnamese ? 'Luyện tập ngay' : 'Practice Now'}</span>
            <ArrowRight size={12} className="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  )
}
