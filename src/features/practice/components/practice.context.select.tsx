// Bộ lọc ngữ cảnh luyện tập dùng chung cho 5 kỹ năng đồng bộ thiết kế ô select chuẩn toàn hệ thống.
'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useQuery } from '@tanstack/react-query'
import { Check, ChevronDown, Compass, Loader2, Search, X } from 'lucide-react'
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import { normalizeSelectSearch } from '@/components/select.helpers'
import type { PracticeContext } from '@/features/practice/types/context.types'

export type PracticeContextDomain =
  | 'LISTENING'
  | 'READING'
  | 'SPEAKING'
  | 'WRITING'
  | 'GRAMMAR'

export function usePracticeContextsQuery(options?: {
  domain?: PracticeContextDomain
  readingType?: string
}) {
  const domain = options?.domain
  const readingType = options?.readingType
  return useQuery<PracticeContext[]>({
    queryKey: [
      'contexts',
      'practice-unified',
      'popular_7d',
      domain || 'ALL',
      readingType || 'ALL',
    ],
    queryFn: async () => {
      const params: Record<string, string> = {
        status: 'ACTIVE',
        sort: 'popular_7d',
      }
      if (domain) params.domain = domain
      if (domain === 'READING' && readingType) params.reading_type = readingType
      const res = await api.get<PracticeContext[]>(
        API_CONFIG.ENDPOINTS.CONTEXT.LIST,
        params,
      )
      return Array.isArray(res) ? res : []
    },
    staleTime: 2 * 60 * 1000,
  })
}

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
    if (selected.name_vi) acceptedNames.add(normalizeSelectSearch(selected.name_vi))
    if (selected.name_en) acceptedNames.add(normalizeSelectSearch(selected.name_en))

    let changed = true
    while (changed) {
      changed = false
      for (const ctx of allContexts) {
        if (
          ctx.parent_id &&
          acceptedIds.has(ctx.parent_id) &&
          !acceptedIds.has(ctx._id)
        ) {
          acceptedIds.add(ctx._id)
          if (ctx.code) acceptedIds.add(ctx.code)
          if (ctx.name_vi) acceptedNames.add(normalizeSelectSearch(ctx.name_vi))
          if (ctx.name_en) acceptedNames.add(normalizeSelectSearch(ctx.name_en))
          changed = true
        }
      }
    }
  }

  if (item.context_id && acceptedIds.has(item.context_id)) return true
  if (item.topic_id && acceptedIds.has(item.topic_id)) return true
  if (
    Array.isArray(item.context_path) &&
    item.context_path.some((p) => acceptedIds.has(p))
  ) {
    return true
  }
  if (item.topic_name && acceptedNames.size > 0) {
    const normTopic = normalizeSelectSearch(item.topic_name)
    for (const name of acceptedNames) {
      if (name && (normTopic.includes(name) || name.includes(normTopic))) {
        return true
      }
    }
  }
  return false
}

export interface PracticeContextSelectProps {
  value?: string
  onChange?: (contextId: string) => void
  multiple?: boolean
  values?: string[]
  onValuesChange?: (contextIds: string[]) => void
  isVietnamese: boolean
  domain?: PracticeContextDomain
  readingType?: string
}

interface PopoverCoords {
  top?: number
  bottom?: number
  left: number
  width: number
  placement: 'bottom' | 'top'
  align: 'left' | 'right'
}

export function PracticeContextSelect({
  value = '',
  onChange,
  multiple = false,
  values,
  onValuesChange,
  isVietnamese: vi,
  domain,
  readingType,
}: PracticeContextSelectProps) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [visible, setVisible] = useState(false)
  const [query, setQuery] = useState('')
  const [coords, setCoords] = useState<PopoverCoords | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const { data = [], isPending, isError, refetch } = usePracticeContextsQuery({
    domain,
    readingType,
  })

  const computePosition = useCallback((): PopoverCoords | null => {
    if (!triggerRef.current || typeof window === 'undefined') return null
    const rect = triggerRef.current.getBoundingClientRect()
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    const width = Math.min(Math.max(rect.width, 300), viewportWidth - 24)
    const spaceBelow = viewportHeight - rect.bottom - 12
    const spaceAbove = rect.top - 12
    const placement: 'bottom' | 'top' =
      spaceBelow < 340 && spaceAbove > spaceBelow ? 'top' : 'bottom'
    let left = rect.left
    let align: 'left' | 'right' = 'left'
    if (left + width > viewportWidth - 12) {
      left = Math.max(12, rect.right - width)
      align = 'right'
    }
    left = Math.max(12, left)
    if (placement === 'top') {
      return {
        bottom: Math.max(12, viewportHeight - rect.top + 8),
        left,
        width,
        placement,
        align,
      }
    }
    return {
      top: Math.min(viewportHeight - 12, rect.bottom + 8),
      left,
      width,
      placement,
      align,
    }
  }, [])

  const updatePosition = useCallback(() => {
    const next = computePosition()
    if (!next) return
    setCoords((prev) => {
      if (
        prev &&
        prev.top === next.top &&
        prev.bottom === next.bottom &&
        prev.left === next.left &&
        prev.width === next.width &&
        prev.placement === next.placement &&
        prev.align === next.align
      ) {
        return prev
      }
      return next
    })
  }, [computePosition])

  const closeDropdown = useCallback(() => {
    setVisible(false)
    setOpen(false)
  }, [])

  const handleToggle = useCallback(() => {
    if (!open) {
      setQuery('')
      const next = computePosition()
      if (next) setCoords(next)
      setMounted(true)
      setOpen(true)
    } else {
      closeDropdown()
    }
  }, [open, computePosition, closeDropdown])

  useEffect(() => {
    if (open) {
      let innerFrameId = 0
      const frameId = requestAnimationFrame(() => {
        innerFrameId = requestAnimationFrame(() => {
          setVisible(true)
          inputRef.current?.focus({ preventScroll: true })
        })
      })
      return () => {
        cancelAnimationFrame(frameId)
        if (innerFrameId) cancelAnimationFrame(innerFrameId)
      }
    }
    if (!mounted) return
    const timer = setTimeout(() => {
      setMounted(false)
    }, 170)
    return () => clearTimeout(timer)
  }, [open, mounted])

  useEffect(() => {
    if (!open) return
    let rafId = 0
    const scheduleReposition = () => {
      if (rafId) return
      rafId = requestAnimationFrame(() => {
        rafId = 0
        updatePosition()
      })
    }
    const handleScroll = (event: Event) => {
      const target = event.target
      if (target instanceof Node && dropdownRef.current?.contains(target)) {
        return
      }
      scheduleReposition()
    }
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (
        triggerRef.current?.contains(target) ||
        dropdownRef.current?.contains(target)
      ) {
        return
      }
      closeDropdown()
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeDropdown()
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', scheduleReposition)
    window.addEventListener('scroll', handleScroll, true)
    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', scheduleReposition)
      window.removeEventListener('scroll', handleScroll, true)
    }
  }, [open, updatePosition, closeDropdown])

  const options = useMemo(() => {
    const active = data.filter((row) => row.status === 'ACTIVE')

    return active
      .map((row) => {
        const label =
          (vi ? row.name_vi || row.name_en : row.name_en || row.name_vi) ||
          (vi ? 'Chủ đề khác' : 'Other topic')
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
          searchText: normalizeSelectSearch(
            `${label} ${row.name_vi || ''} ${row.name_en || ''} ${row.code || ''}`,
          ),
        }
      })
      .sort((a, b) => {
        if (b.recentLearners !== a.recentLearners) {
          return b.recentLearners - a.recentLearners
        }
        if (b.exerciseCount !== a.exerciseCount) {
          return b.exerciseCount - a.exerciseCount
        }
        if (b.usageCount !== a.usageCount) return b.usageCount - a.usageCount
        return a.label.localeCompare(b.label, vi ? 'vi' : 'en')
      })
  }, [data, vi])

  const selectedIds = useMemo(() => {
    if (!multiple) return []
    return Array.isArray(values) ? values : []
  }, [multiple, values])

  const selected = useMemo(
    () =>
      options.find((opt) => opt.id === value || (opt.code && opt.code === value)),
    [options, value],
  )

  const filteredOptions = useMemo(() => {
    const q = normalizeSelectSearch(query)
    if (!q) return options
    return options.filter((opt) => opt.searchText.includes(q))
  }, [options, query])

  const firstSelectedMulti = useMemo(
    () =>
      multiple && selectedIds.length > 0
        ? options.find((opt) => opt.id === selectedIds[0] || opt.code === selectedIds[0])
        : undefined,
    [multiple, selectedIds, options],
  )

  const hasSelection = multiple ? selectedIds.length > 0 : Boolean(value)

  const triggerLabel = isPending
    ? vi
      ? 'Đang tải ngữ cảnh…'
      : 'Loading contexts…'
    : multiple
      ? selectedIds.length === 0
        ? vi
          ? 'Tất cả ngữ cảnh'
          : 'All contexts'
        : selectedIds.length === 1
          ? firstSelectedMulti?.label || (vi ? 'Ngữ cảnh đang chọn' : 'Selected context')
          : vi
            ? 'Ngữ cảnh'
            : 'Contexts'
      : selected
        ? selected.label
        : value
          ? vi
            ? 'Ngữ cảnh đang chọn'
            : 'Selected context'
          : vi
            ? 'Tất cả ngữ cảnh'
            : 'All contexts'

  const toggleMultiOption = (optId: string) => {
    const exists = selectedIds.includes(optId)
    const next = exists
      ? selectedIds.filter((id) => id !== optId)
      : [...selectedIds, optId]
    onValuesChange?.(next)
  }

  const handleSelectAll = () => {
    const next = Array.from(new Set([...selectedIds, ...filteredOptions.map((opt) => opt.id)]))
    onValuesChange?.(next)
  }

  const handleClearSelection = () => {
    if (multiple) {
      onValuesChange?.([])
    } else {
      onChange?.('')
    }
    setQuery('')
  }

  const popoverNode =
    mounted && coords && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={dropdownRef}
            role="listbox"
            aria-multiselectable={multiple || undefined}
            style={{
              position: 'fixed',
              top: coords.top,
              bottom: coords.bottom,
              left: coords.left,
              width: coords.width,
              transformOrigin: `${coords.placement === 'top' ? 'bottom' : 'top'} ${coords.align}`,
              transform: visible
                ? 'translate3d(0, 0, 0) scale(1)'
                : coords.placement === 'top'
                  ? 'translate3d(0, 6px, 0) scale(0.96)'
                  : 'translate3d(0, -6px, 0) scale(0.96)',
              willChange: 'transform, opacity',
            }}
            className={`z-[9999] overflow-hidden rounded-[20px] border border-slate-200/90 bg-white p-2.5 shadow-[0_16px_42px_-10px_rgba(15,23,42,0.18)] ring-1 ring-slate-900/5 transition-[opacity,transform] duration-[160ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none dark:border-slate-700/80 dark:bg-slate-900 dark:shadow-[0_20px_48px_-10px_rgba(0,0,0,0.72)] dark:ring-white/10 ${
              visible ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            <div className="relative mb-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-600 dark:text-indigo-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  vi
                    ? 'Tìm ngữ cảnh (VD: sân bay, văn phòng)...'
                    : 'Search contexts...'
                }
                className="h-9 w-full rounded-[12px] border border-slate-200 bg-slate-50/75 pl-9 pr-8 text-[13px] text-slate-800 placeholder:text-slate-400 transition-colors duration-150 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/75 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    inputRef.current?.focus({ preventScroll: true })
                  }}
                  aria-label={vi ? 'Xóa tìm kiếm ngữ cảnh' : 'Clear context search'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 transition-colors duration-150 hover:bg-slate-200/70 hover:text-slate-600 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="mb-2 flex items-center justify-between gap-2 border-b border-slate-100 px-1 pb-2 text-xs dark:border-slate-800">
              <span className="font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {vi ? 'Đã chọn' : 'Selected'}:{' '}
                <strong className="font-bold text-slate-700 dark:text-slate-200">
                  {multiple ? selectedIds.length : value ? 1 : 0}
                </strong>
              </span>
              <div className="flex items-center gap-3">
                {multiple && filteredOptions.length > 0 && (
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="font-semibold text-blue-600 hover:text-blue-700 hover:underline dark:text-indigo-400 cursor-pointer"
                  >
                    {vi ? 'Chọn tất cả' : 'Select all'}
                  </button>
                )}
                {hasSelection && (
                  <button
                    type="button"
                    onClick={handleClearSelection}
                    className="font-semibold text-rose-500 hover:text-rose-600 hover:underline dark:text-rose-400 cursor-pointer"
                  >
                    {vi ? 'Bỏ chọn' : 'Clear'}
                  </button>
                )}
              </div>
            </div>

            <div className="max-h-[260px] space-y-1.5 overflow-y-auto p-1 scrollbar-thin">
              {isPending ? (
                <div className="flex items-center justify-center gap-2 py-5 text-xs text-text-tertiary">
                  <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                  <span>{vi ? 'Đang tải ngữ cảnh…' : 'Loading contexts…'}</span>
                </div>
              ) : isError ? (
                <div className="flex items-center justify-between px-2 py-3 text-xs text-rose-500">
                  <span>
                    {vi ? 'Không tải được ngữ cảnh.' : 'Could not load contexts.'}
                  </span>
                  <button
                    type="button"
                    onClick={() => void refetch()}
                    className="font-semibold text-blue-600 hover:underline cursor-pointer"
                  >
                    {vi ? 'Thử lại' : 'Retry'}
                  </button>
                </div>
              ) : (
                <>
                  {!multiple && (
                    <button
                      type="button"
                      role="option"
                      aria-selected={!value}
                      onClick={() => {
                        onChange?.('')
                        setQuery('')
                        closeDropdown()
                      }}
                      className={`group flex w-full items-center gap-3 rounded-[12px] border-[1.5px] px-3 py-2.5 text-left text-[13px] transition-colors duration-150 cursor-pointer ${
                        !value
                          ? 'border-blue-200/80 bg-blue-50/90 font-semibold text-blue-700 hover:border-slate-300 dark:border-indigo-500/40 dark:bg-indigo-950/60 dark:text-indigo-300'
                          : 'border-transparent font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-100/80 dark:text-slate-200 dark:hover:border-slate-500 dark:hover:bg-slate-800/75'
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors duration-150 ${
                          !value
                            ? 'bg-blue-600 text-white dark:bg-indigo-500'
                            : 'border-[1.5px] border-slate-300 bg-white group-hover:border-blue-400 dark:border-slate-600 dark:bg-slate-900'
                        }`}
                      >
                        {!value && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <span className="min-w-0 flex-1 truncate">
                        {vi ? 'Tất cả ngữ cảnh' : 'All contexts'}
                      </span>
                    </button>
                  )}

                  {filteredOptions.length === 0 ? (
                    <p className="px-2.5 py-5 text-center text-xs text-text-tertiary">
                      {vi
                        ? 'Không tìm thấy ngữ cảnh phù hợp.'
                        : 'No matching contexts found.'}
                    </p>
                  ) : (
                    filteredOptions.map((opt) => {
                      const isSelected = multiple
                        ? selectedIds.includes(opt.id) || (Boolean(opt.code) && selectedIds.includes(opt.code))
                        : selected?.id === opt.id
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
                            if (multiple) {
                              toggleMultiOption(opt.id)
                            } else {
                              onChange?.(opt.id)
                              setQuery('')
                              closeDropdown()
                            }
                          }}
                          className={`group flex w-full items-center gap-3 rounded-[12px] border-[1.5px] px-3 py-2.5 text-left text-[13px] transition-colors duration-150 cursor-pointer ${
                            isSelected
                              ? 'border-blue-200/80 bg-blue-50/90 font-semibold text-blue-700 hover:border-slate-300 dark:border-indigo-500/40 dark:bg-indigo-950/60 dark:text-indigo-300'
                              : 'border-transparent font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-100/80 dark:text-slate-200 dark:hover:border-slate-500 dark:hover:bg-slate-800/75'
                          }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors duration-150 ${
                              isSelected
                                ? 'bg-blue-600 text-white dark:bg-indigo-500'
                                : 'border-[1.5px] border-slate-300 bg-white group-hover:border-blue-400 dark:border-slate-600 dark:bg-slate-900'
                            }`}
                          >
                            {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                          </span>
                          <span className="min-w-0 flex-1 truncate">
                            {opt.label}
                          </span>
                          <span
                            className={`inline-flex h-5 min-w-[24px] shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums ${
                              isSelected
                                ? 'bg-blue-600 text-white dark:bg-indigo-500'
                                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {opt.exerciseCount}
                          </span>
                        </button>
                      )
                    })
                  )}
                </>
              )}
            </div>
          </div>,
          document.body,
        )
      : null

  return (
    <div className="relative">
      <div className="flex items-center gap-2 text-xs text-text-secondary">
        <span className="shrink-0 font-semibold">
          {vi ? 'Ngữ cảnh:' : 'Context:'}
        </span>
        <button
          ref={triggerRef}
          type="button"
          onClick={handleToggle}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={vi ? 'Lọc theo ngữ cảnh' : 'Filter by context'}
          className={`inline-flex h-9 max-w-[240px] sm:max-w-[260px] items-center justify-between gap-2 rounded-full border px-3.5 text-xs font-semibold shadow-2xs transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.98] cursor-pointer ${
            open
              ? 'border-blue-500 bg-white text-text-primary ring-2 ring-blue-500/20 dark:border-indigo-400 dark:bg-slate-900 dark:ring-indigo-400/20'
              : hasSelection
                ? 'border-blue-400/80 bg-blue-50/40 text-blue-700 dark:border-indigo-500/70 dark:bg-indigo-950/35 dark:text-indigo-300'
                : 'border-border/90 bg-surface text-text-primary hover:border-blue-400/80'
          }`}
        >
          <span className="flex min-w-0 items-center gap-1.5">
            {multiple && selectedIds.length > 0 ? (
              <span className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-[7px] bg-blue-50 px-1.5 text-[11px] font-extrabold text-blue-600 tabular-nums dark:bg-indigo-950/75 dark:text-indigo-300">
                {selectedIds.length}
              </span>
            ) : (
              <Compass className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-indigo-400" />
            )}
            <span className="truncate">{triggerLabel}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1">
            {hasSelection ? (
              <span
                role="button"
                tabIndex={-1}
                aria-label={vi ? 'Xóa ngữ cảnh' : 'Clear context'}
                onClick={(e) => {
                  e.stopPropagation()
                  handleClearSelection()
                }}
                className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
              >
                <X className="h-3.5 w-3.5" />
              </span>
            ) : null}
            <ChevronDown
              className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                open ? 'rotate-180 text-blue-600 dark:text-indigo-400' : ''
              }`}
            />
          </span>
        </button>
      </div>

      {popoverNode}
    </div>
  )
}
