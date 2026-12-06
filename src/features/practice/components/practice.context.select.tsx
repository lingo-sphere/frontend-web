// Bộ lọc ngữ cảnh luyện tập dùng chung cho 5 kỹ năng: hiển thị phẳng đồng đều, sắp xếp theo lượt truy cập nhiều lên đầu, kèm số lượng bài hiện có và ô tìm kiếm tích hợp.
'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Check, ChevronDown, Compass, Loader2, Search, X } from 'lucide-react'
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import type { PracticeContext } from '@/features/practice/types/context.types'

export type PracticeContextDomain =
  | 'LISTENING'
  | 'READING'
  | 'SPEAKING'
  | 'WRITING'
  | 'GRAMMAR'

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
}

export function usePracticeContextsQuery(options?: {
  domain?: PracticeContextDomain
  readingType?: string
}) {
  const domain = options?.domain
  const readingType = options?.readingType
  return useQuery<PracticeContext[]>({
    queryKey: ['contexts', 'practice-unified', 'popular_7d', domain || 'ALL', readingType || 'ALL'],
    queryFn: async () => {
      const params: Record<string, string> = {
        status: 'ACTIVE',
        sort: 'popular_7d',
      }
      if (domain) params.domain = domain
      if (domain === 'READING' && readingType) params.reading_type = readingType
      const res = await api.get<PracticeContext[]>(API_CONFIG.ENDPOINTS.CONTEXT.LIST, params)
      return Array.isArray(res) ? res : []
    },
    staleTime: 2 * 60 * 1000,
  })
}

/** Kiểm tra một bài tập/chủ điểm có thuộc ngữ cảnh đã chọn (bao gồm các ngữ cảnh con) hay không. */
export function matchesPracticeContext(
  item: {
    context_id?: string | null
    topic_id?: string | null
    context_path?: string[] | null
    topic_name?: string | null
  },
  selectedContextId: string,
  allContexts: PracticeContext[],
): boolean {
  if (!selectedContextId) return true
  const selected = allContexts.find(
    (c) => c._id === selectedContextId || c.code === selectedContextId,
  )

  const acceptedIds = new Set<string>([selectedContextId])
  const acceptedNames = new Set<string>()
  if (selected) {
    acceptedIds.add(selected._id)
    if (selected.code) acceptedIds.add(selected.code)
    if (selected.name_vi) acceptedNames.add(normalizeText(selected.name_vi))
    if (selected.name_en) acceptedNames.add(normalizeText(selected.name_en))

    let changed = true
    while (changed) {
      changed = false
      for (const ctx of allContexts) {
        if (ctx.parent_id && acceptedIds.has(ctx.parent_id) && !acceptedIds.has(ctx._id)) {
          acceptedIds.add(ctx._id)
          if (ctx.code) acceptedIds.add(ctx.code)
          if (ctx.name_vi) acceptedNames.add(normalizeText(ctx.name_vi))
          if (ctx.name_en) acceptedNames.add(normalizeText(ctx.name_en))
          changed = true
        }
      }
    }
  }

  if (item.context_id && acceptedIds.has(item.context_id)) return true
  if (item.topic_id && acceptedIds.has(item.topic_id)) return true
  if (Array.isArray(item.context_path) && item.context_path.some((p) => acceptedIds.has(p))) {
    return true
  }
  if (item.topic_name && acceptedNames.size > 0) {
    const normTopic = normalizeText(item.topic_name)
    for (const name of acceptedNames) {
      if (name && (normTopic.includes(name) || name.includes(normTopic))) return true
    }
  }
  return false
}

export interface PracticeContextSelectProps {
  value: string
  onChange: (contextId: string) => void
  isVietnamese: boolean
  domain?: PracticeContextDomain
  readingType?: string
}

export function PracticeContextSelect({
  value,
  onChange,
  isVietnamese: vi,
  domain,
  readingType,
}: PracticeContextSelectProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const { data = [], isPending, isError, refetch } = usePracticeContextsQuery({
    domain,
    readingType,
  })

  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => inputRef.current?.focus(), 20)
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const options = useMemo(() => {
    const active = data.filter((row) => row.status === 'ACTIVE')

    return active
      .map((row) => {
        const label = (vi ? row.name_vi || row.name_en : row.name_en || row.name_vi) || row.code || ''
        const recentLearners = Number(row.recent_learners_7d ?? 0)
        const exerciseCount = Number(row.total_exercises ?? 0)
        const usageCount = Number(row.usage_count ?? 0)
        return {
          id: row._id,
          code: row.code || '',
          label,
          recentLearners,
          exerciseCount,
          usageCount,
          searchText: normalizeText(
            `${label} ${row.name_vi || ''} ${row.name_en || ''} ${row.code || ''}`,
          ),
        }
      })
      .sort((a, b) => {
        // Ưu tiên ngữ cảnh có nhiều người truy cập (7 ngày gần nhất) lên đầu
        if (b.recentLearners !== a.recentLearners) return b.recentLearners - a.recentLearners
        // Tiếp theo ưu tiên ngữ cảnh có nhiều bài tập hiện có
        if (b.exerciseCount !== a.exerciseCount) return b.exerciseCount - a.exerciseCount
        if (b.usageCount !== a.usageCount) return b.usageCount - a.usageCount
        return a.label.localeCompare(b.label, vi ? 'vi' : 'en')
      })
  }, [data, vi])

  const selected = useMemo(
    () => options.find((opt) => opt.id === value || (opt.code && opt.code === value)),
    [options, value],
  )

  const filteredOptions = useMemo(() => {
    const q = normalizeText(query.trim())
    if (!q) return options
    return options.filter((opt) => opt.searchText.includes(q))
  }, [options, query])

  const triggerLabel = isPending
    ? vi
      ? 'Đang tải ngữ cảnh…'
      : 'Loading contexts…'
    : selected
      ? selected.label
      : value
        ? vi
          ? 'Ngữ cảnh đang chọn'
          : 'Selected context'
        : vi
          ? 'Tất cả ngữ cảnh'
          : 'All contexts'

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center gap-1.5 text-xs text-text-secondary">
        <span className="shrink-0 font-medium">{vi ? 'Ngữ cảnh:' : 'Context:'}</span>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={vi ? 'Lọc theo ngữ cảnh' : 'Filter by context'}
          className={`inline-flex h-8 max-w-[240px] sm:max-w-[260px] items-center justify-between gap-2 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
            value
              ? 'border-primary/50 bg-primary/5 text-primary'
              : 'border-border bg-surface text-text-primary hover:border-primary/40'
          }`}
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <Compass className="h-3.5 w-3.5 shrink-0 opacity-75" />
            <span className="truncate">{triggerLabel}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1">
            {value ? (
              <span
                role="button"
                tabIndex={-1}
                aria-label={vi ? 'Xóa ngữ cảnh' : 'Clear context'}
                onClick={(e) => {
                  e.stopPropagation()
                  onChange('')
                }}
                className="rounded p-0.5 hover:bg-primary/15"
              >
                <X className="h-3 w-3" />
              </span>
            ) : null}
            <ChevronDown
              className={`h-3.5 w-3.5 opacity-70 transition-transform ${open ? 'rotate-180' : ''}`}
            />
          </span>
        </button>
      </div>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 top-full z-40 mt-1.5 w-72 sm:w-80 rounded-xl border border-border bg-card p-2 shadow-lg"
        >
          {/* Ô tìm kiếm ngữ cảnh tích hợp */}
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-tertiary" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={vi ? 'Tìm ngữ cảnh (VD: sân bay, văn phòng)...' : 'Search contexts...'}
              className="h-8 w-full rounded-lg border border-border bg-surface-subtle pl-8 pr-7 text-xs text-text-primary placeholder:text-text-tertiary focus:border-primary focus:bg-surface focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={vi ? 'Xóa tìm kiếm ngữ cảnh' : 'Clear context search'}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-text-tertiary hover:text-text-primary cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="max-h-60 overflow-y-auto space-y-0.5 pr-0.5">
            {isPending ? (
              <div className="flex items-center justify-center gap-2 py-4 text-xs text-text-tertiary">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                <span>{vi ? 'Đang tải ngữ cảnh…' : 'Loading contexts…'}</span>
              </div>
            ) : isError ? (
              <div className="flex items-center justify-between px-2 py-3 text-xs text-rose-500">
                <span>{vi ? 'Không tải được ngữ cảnh.' : 'Could not load contexts.'}</span>
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="font-semibold text-primary hover:underline cursor-pointer"
                >
                  {vi ? 'Thử lại' : 'Retry'}
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  role="option"
                  aria-selected={!value}
                  onClick={() => {
                    onChange('')
                    setQuery('')
                    setOpen(false)
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                    !value
                      ? 'bg-primary/10 font-semibold text-primary'
                      : 'text-text-primary hover:bg-surface-hover'
                  }`}
                >
                  <span>{vi ? 'Tất cả ngữ cảnh' : 'All contexts'}</span>
                  {!value && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>

                {filteredOptions.length === 0 ? (
                  <p className="px-2.5 py-4 text-center text-xs text-text-tertiary">
                    {vi ? 'Không tìm thấy ngữ cảnh phù hợp.' : 'No matching contexts found.'}
                  </p>
                ) : (
                  filteredOptions.map((opt) => {
                    const isSelected = selected?.id === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        title={
                          opt.recentLearners > 0
                            ? vi
                              ? `${opt.recentLearners} người học trong 7 ngày qua`
                              : `${opt.recentLearners} learners in last 7 days`
                            : undefined
                        }
                        onClick={() => {
                          onChange(opt.id)
                          setQuery('')
                          setOpen(false)
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-primary/10 font-semibold text-primary'
                            : 'text-text-primary hover:bg-surface-hover'
                        }`}
                      >
                        <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          <span
                            className={`inline-flex h-5 min-w-[24px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${
                              isSelected
                                ? 'bg-primary text-white'
                                : 'bg-surface-subtle text-text-tertiary'
                            }`}
                          >
                            {opt.exerciseCount}
                          </span>
                          {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                        </span>
                      </button>
                    )
                  })
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
