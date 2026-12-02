// Thanh công cụ lọc theo người tạo và sắp xếp theo ngày tạo dùng chung cho các mục bộ thẻ từ vựng trên Web.
'use client'

import { ArrowDownWideNarrow, ArrowUpNarrowWide, Filter, Calendar } from 'lucide-react'
import type { DeckDateSortOrder } from '@/features/vocabulary/utils/deck.filter.utils'

export interface CreatorFilterOption<T extends string> {
  value: T
  label: string
  count: number
}

interface DeckSortFilterBarProps<T extends string> {
  creatorFilter: T
  creatorOptions: CreatorFilterOption<T>[]
  onCreatorFilterChange: (value: T) => void
  sortOrder: DeckDateSortOrder
  onSortOrderChange: (value: DeckDateSortOrder) => void
  isVietnamese: boolean
}

export function DeckSortFilterBar<T extends string>({
  creatorFilter,
  creatorOptions,
  onCreatorFilterChange,
  sortOrder,
  onSortOrderChange,
  isVietnamese,
}: DeckSortFilterBarProps<T>) {
  return (
    <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-border/70 bg-surface-subtle/60 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
          <Filter size={12} />
          {isVietnamese ? 'Người tạo:' : 'Creator:'}
        </span>
        {creatorOptions.map((option) => {
          const isActive = creatorFilter === option.value
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onCreatorFilterChange(option.value)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[12px] font-semibold transition-all cursor-pointer ${
                isActive
                  ? 'bg-primary text-white shadow-xs'
                  : 'bg-surface text-text-secondary border border-border/70 hover:border-primary/40 hover:text-text-primary'
              }`}
            >
              <span>{option.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-surface-subtle text-text-tertiary'
                }`}
              >
                {option.count}
              </span>
            </button>
          )
        })}
      </div>

      <div className="flex items-center gap-1.5 self-start sm:self-auto">
        <span className="mr-0.5 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
          <Calendar size={12} />
          {isVietnamese ? 'Ngày tạo:' : 'Created:'}
        </span>
        <div className="inline-flex rounded-xl border border-border/70 bg-surface p-0.5">
          <button
            type="button"
            onClick={() => onSortOrderChange('NEWEST')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11.5px] font-semibold transition-colors cursor-pointer ${
              sortOrder === 'NEWEST'
                ? 'bg-primary text-white shadow-2xs'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <ArrowDownWideNarrow size={13} />
            <span>{isVietnamese ? 'Mới nhất' : 'Newest'}</span>
          </button>
          <button
            type="button"
            onClick={() => onSortOrderChange('OLDEST')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11.5px] font-semibold transition-colors cursor-pointer ${
              sortOrder === 'OLDEST'
                ? 'bg-primary text-white shadow-2xs'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <ArrowUpNarrowWide size={13} />
            <span>{isVietnamese ? 'Cũ nhất' : 'Oldest'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
