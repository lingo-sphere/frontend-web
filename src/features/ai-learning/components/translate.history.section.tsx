// Khu vực hiển thị danh sách lịch sử các bản dịch gần đây cho phép tái sử dụng nhanh.
'use client'

import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  History,
} from 'lucide-react'
import { formatDate } from '@/lib/format'
import type { AiTranslationHistoryItem } from '@/features/ai-learning/services/ai.service'
import { useLanguage } from '@/hooks/use.language'

export interface TranslateHistorySectionProps {
  items: AiTranslationHistoryItem[]
  isOpen: boolean
  onToggleOpen: () => void
  onSelect: (item: AiTranslationHistoryItem) => void
}

export function TranslateHistorySection({
  items,
  isOpen,
  onToggleOpen,
  onSelect,
}: TranslateHistorySectionProps) {
  const { isVietnamese: isVi } = useLanguage()

  if (items.length === 0) return null

  return (
    <section
      aria-label={isVi ? 'Lịch sử dịch gần đây' : 'Recent translation history'}
      className="overflow-hidden rounded-[24px] border border-border/85 bg-card shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-indigo-200/70 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400">
            <History size={16} />
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-extrabold tracking-tight text-text-primary">
              {isVi ? 'Lịch sử dịch gần đây' : 'Recent Translations'}
            </h2>
            <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-bold text-text-secondary tabular-nums">
              {items.length} {isVi ? 'bản dịch' : 'items'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleOpen}
          className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-border/85 bg-surface px-3 text-xs font-bold text-text-secondary shadow-2xs transition hover:border-indigo-300 hover:text-indigo-700 cursor-pointer dark:hover:text-indigo-300"
        >
          <span>
            {isOpen
              ? isVi
                ? 'Thu gọn'
                : 'Collapse'
              : isVi
                ? 'Xem lịch sử'
                : 'View history'}
          </span>
          {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {isOpen && (
        <div className="grid grid-cols-1 gap-3.5 border-t border-border/75 bg-surface-subtle/35 p-5 sm:p-6 md:grid-cols-2 xl:grid-cols-3 animate-in fade-in duration-200">
          {items.slice(0, 6).map((item) => {
            const src = (item.source_language || 'en').toUpperCase()
            const tgt = (item.target_language || 'vi').toUpperCase()
            const isEnToVi = src === 'EN'

            return (
              <button
                key={item._id}
                type="button"
                onClick={() => onSelect(item)}
                className="group flex flex-col justify-between gap-3 rounded-2xl border border-border/85 bg-card p-4 text-left shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-400/90 hover:shadow-md cursor-pointer"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-extrabold tracking-wider ${
                        isEnToVi
                          ? 'border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300'
                          : 'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      <span>{src}</span>
                      <ArrowRight size={10} />
                      <span>{tgt}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-text-tertiary tabular-nums">
                      <Clock size={11} />
                      <span>{formatDate(item.created_at, true)}</span>
                    </span>
                  </div>

                  <p className="line-clamp-2 text-[13.5px] font-bold leading-snug text-text-primary group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors">
                    {item.source_text}
                  </p>

                  <p className="line-clamp-2 border-t border-border/60 pt-2 text-xs leading-relaxed text-text-secondary">
                    {item.translated_text}
                  </p>
                </div>

                <div className="flex items-center justify-end text-[11.5px] font-bold text-primary transition-transform group-hover:translate-x-0.5">
                  <span>{isVi ? 'Tải lại bản dịch' : 'Reload translation'}</span>
                  <ArrowRight size={12} className="ml-1" />
                </div>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
