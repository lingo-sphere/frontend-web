// Thanh tìm kiếm và bộ lọc đồng nhất dùng chung cho cả 5 trang luyện tập (Listening, Reading, Speaking, Writing, Grammar).
'use client'

import type { ReactNode } from 'react'
import { Search, X } from 'lucide-react'
import { Button } from '@/components/button'
import { AppSelect } from '@/components/select'
import {
  PracticeContextSelect,
  type PracticeContextDomain,
} from '@/features/practice/components/practice.context.select'
import { PracticeGrammarSelect } from '@/features/practice/components/practice.grammar.select'

const CEFR_OPTIONS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const

export interface PracticeFilterBarProps {
  isVietnamese: boolean
  searchValue?: string
  onSearchChange?: (value: string) => void
  searchPlaceholder?: string
  contextId?: string
  onContextChange?: (contextId: string) => void
  contextIds?: string[]
  onContextIdsChange?: (contextIds: string[]) => void
  contextDomain?: PracticeContextDomain
  readingType?: string
  grammarId?: string
  onGrammarChange?: (grammarId: string) => void
  grammarIds?: string[]
  onGrammarIdsChange?: (grammarIds: string[]) => void
  difficulty?: {
    values?: string[]
    onValuesChange?: (values: string[]) => void
    value?: string
    allValue?: string
    onChange?: (value: string) => void
  }
  cefr?: {
    values?: string[]
    onValuesChange?: (values: string[]) => void
    value?: string
    allValue?: string
    onChange?: (value: string) => void
  }
  extraFilters?: ReactNode
  rightAction?: ReactNode
  hasActiveFilters?: boolean
  onClearFilters?: () => void
}

export function PracticeFilterBar({
  isVietnamese: vi,
  searchValue = '',
  onSearchChange,
  searchPlaceholder,
  contextId,
  onContextChange,
  contextIds,
  onContextIdsChange,
  contextDomain,
  readingType,
  grammarId,
  onGrammarChange,
  grammarIds,
  onGrammarIdsChange,
  difficulty,
  cefr,
  extraFilters,
  rightAction,
  hasActiveFilters = false,
  onClearFilters,
}: PracticeFilterBarProps) {
  const diffAll = difficulty?.allValue ?? 'ALL'
  const cefrAll = cefr?.allValue ?? 'ALL'
  const showFilterRow = Boolean(
    onContextChange ||
      onContextIdsChange ||
      onGrammarChange ||
      onGrammarIdsChange ||
      difficulty ||
      cefr ||
      extraFilters ||
      rightAction ||
      (hasActiveFilters && onClearFilters),
  )

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
      {onSearchChange && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" />
          <input
            type="search"
            aria-label={searchPlaceholder || (vi ? 'Tìm kiếm bài tập' : 'Search exercises')}
            placeholder={searchPlaceholder || (vi ? 'Tìm kiếm bài tập...' : 'Search exercises...')}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-10 w-full rounded-xl border border-border bg-surface-subtle pl-9 pr-9 text-sm text-text-primary placeholder:text-text-tertiary transition-colors focus:border-primary focus:bg-surface focus:outline-none"
          />
          {searchValue ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label={vi ? 'Xóa từ khóa' : 'Clear search'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-text-tertiary hover:text-text-primary cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      )}

      {showFilterRow && (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {(onContextIdsChange || onContextChange) && (
            <PracticeContextSelect
              multiple={Boolean(onContextIdsChange)}
              values={contextIds}
              onValuesChange={onContextIdsChange}
              value={contextId || ''}
              onChange={onContextChange}
              isVietnamese={vi}
              domain={contextDomain}
              readingType={readingType}
            />
          )}

          {(onGrammarIdsChange || onGrammarChange) && (
            <PracticeGrammarSelect
              multiple={Boolean(onGrammarIdsChange)}
              values={grammarIds}
              onValuesChange={onGrammarIdsChange}
              value={grammarId || ''}
              onChange={onGrammarChange}
              isVietnamese={vi}
            />
          )}

          {difficulty && (
            <div className="flex items-center gap-1.5 text-xs text-text-secondary">
              <span className="font-medium">{vi ? 'Độ khó:' : 'Difficulty:'}</span>
              <AppSelect
                multiple
                allowClear
                values={
                  difficulty.values ??
                  (difficulty.value && difficulty.value !== diffAll
                    ? difficulty.value.split(',').filter(Boolean)
                    : [])
                }
                onValuesChange={(vals) => {
                  if (difficulty.onValuesChange) {
                    difficulty.onValuesChange(vals)
                  } else {
                    difficulty.onChange?.(vals.length > 0 ? vals.join(',') : diffAll)
                  }
                }}
                placeholder={vi ? 'Độ khó' : 'Difficulty'}
                options={[
                  { value: 'EASY', label: vi ? 'Dễ' : 'Easy' },
                  { value: 'MEDIUM', label: vi ? 'Trung bình' : 'Medium' },
                  { value: 'HARD', label: vi ? 'Khó' : 'Hard' },
                ]}
                size="sm"
                ariaLabel={vi ? 'Độ khó' : 'Difficulty'}
              />
            </div>
          )}

          {cefr && (
            <div className="flex items-center gap-1.5 text-xs text-text-secondary">
              <span className="font-medium">CEFR:</span>
              <AppSelect
                multiple
                allowClear
                values={
                  cefr.values ??
                  (cefr.value && cefr.value !== cefrAll
                    ? cefr.value.split(',').filter(Boolean)
                    : [])
                }
                onValuesChange={(vals) => {
                  if (cefr.onValuesChange) {
                    cefr.onValuesChange(vals)
                  } else {
                    cefr.onChange?.(vals.length > 0 ? vals.join(',') : cefrAll)
                  }
                }}
                placeholder={vi ? 'Cấp độ CEFR' : 'CEFR levels'}
                options={CEFR_OPTIONS.map((level) => ({ value: level, label: level }))}
                size="sm"
                ariaLabel="CEFR"
              />
            </div>
          )}

          {extraFilters}

          {hasActiveFilters && onClearFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearFilters}
              className="h-8 gap-1 px-2 text-xs text-rose-500 hover:text-rose-600"
            >
              <X className="h-3.5 w-3.5" />
              {vi ? 'Xóa bộ lọc' : 'Clear filters'}
            </Button>
          )}
        </div>

        {rightAction ? <div className="shrink-0">{rightAction}</div> : null}
      </div>
      )}
    </div>
  )
}
