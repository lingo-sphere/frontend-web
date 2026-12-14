// Thanh điều hướng chọn chủ đề ngữ cảnh cho phần luyện đọc hiểu.
'use client'

import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/button'
import { api } from '@/services/api.client'
import { PracticeContextPicker } from '@/features/practice/components/practice.context.picker'
import type { PracticeContext } from '@/features/practice/types/context.types'

interface ReadingContextNavigationProps {
  isVietnamese?: boolean
  readingType?: string
  selectedContextId?: string | null
  onSelectContext: (contextId: string | null) => void
  embedded?: boolean
}

export function ReadingContextNavigation({
  isVietnamese = true,
  readingType,
  selectedContextId,
  onSelectContext,
  embedded = false,
}: ReadingContextNavigationProps) {
  const {
    data: allContexts = [],
    isLoading,
    error,
    refetch,
  } = useQuery<PracticeContext[]>({
    queryKey: ['contexts', 'reading', 'v2', 'level0', 'popular_7d', readingType || 'ALL'],
    queryFn: async () => {
      const typeParam = readingType ? `&reading_type=${encodeURIComponent(readingType)}` : ''
      const res = await api.get<PracticeContext[]>(
        `/practice/contexts?status=ACTIVE&level=0&sort=popular_7d&domain=READING${typeParam}`,
      )
      return res || []
    },
    staleTime: 60 * 1000,
  })

  const options = useMemo(
    () =>
      allContexts
        .filter((ctx) => ctx.is_selectable && ctx.level === 0)
        .map((ctx) => ({
          value: ctx._id,
          label:
            (isVietnamese ? ctx.name_vi || ctx.name_en : ctx.name_en || ctx.name_vi) ||
            (isVietnamese ? 'Chủ đề khác' : 'Other topic'),
          count: ctx.total_exercises,
        })),
    [allContexts, isVietnamese],
  )

  return (
    <div className={embedded ? 'flex flex-wrap items-center gap-2' : 'flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs'}>
      <PracticeContextPicker
        value={selectedContextId || ''}
        options={options}
        onChange={(next) => onSelectContext(next || null)}
        isVietnamese={isVietnamese}
        loading={isLoading}
      />
      {error && (
        <div role="alert" className="text-xs text-red-500">
          {isVietnamese ? 'Không tải được chủ đề.' : 'Could not load topics.'}{' '}
          <Button variant="ghost" size="sm" onClick={() => void refetch()}>
            {isVietnamese ? 'Thử lại' : 'Retry'}
          </Button>
        </div>
      )}
    </div>
  )
}
