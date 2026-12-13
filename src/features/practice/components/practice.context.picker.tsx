'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'

export interface PracticeContextOption {
  value: string
  label: string
  count?: number
}

interface PracticeContextPickerProps {
  value: string
  options: PracticeContextOption[]
  onChange: (value: string) => void
  isVietnamese: boolean
  loading?: boolean
  allLabel?: string
  placeholder?: string
  className?: string
}

const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')

export function PracticeContextPicker({
  value,
  options,
  onChange,
  isVietnamese,
  loading = false,
  allLabel,
  placeholder,
  className = '',
}: PracticeContextPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const defaultAllLabel =
    allLabel || (isVietnamese ? 'Tất cả chủ đề' : 'All topics')
  const searchPlaceholder =
    placeholder || (isVietnamese ? 'Tìm chủ đề...' : 'Search topics...')

  const selected = options.find((opt) => opt.value === value)
  const displayLabel = loading
    ? isVietnamese
      ? 'Đang tải chủ đề…'
      : 'Loading topics…'
    : selected?.label || (value ? (isVietnamese ? 'Chủ đề đã chọn' : 'Selected topic') : defaultAllLabel)

  const filtered = useMemo(() => {
    const q = normalize(query.trim())
    if (!q) return options
    return options.filter((opt) => normalize(opt.label).includes(q))
  }, [options, query])

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => inputRef.current?.focus(), 0)
    const handleOutside = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [open])

  return (
    <div ref={rootRef} className={`relative inline-flex items-center gap-2 text-xs text-text-secondary ${className}`}>
      <span className="shrink-0 font-medium">{isVietnamese ? 'Chủ đề:' : 'Topic:'}</span>
      <div className="relative">
        <button
          type="button"
          disabled={loading}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className={`flex h-9 min-w-[180px] max-w-[260px] items-center justify-between gap-2 rounded-lg border px-3 text-left text-xs font-medium transition-colors cursor-pointer ${
            value
              ? 'border-primary/50 bg-primary/5 text-primary'
              : 'border-border bg-surface text-text-primary hover:border-primary/40'
          }`}
        >
          <span className="truncate">{displayLabel}</span>
          <span className="flex shrink-0 items-center gap-1">
            {value && (
              <span
                role="button"
                tabIndex={0}
                aria-label={isVietnamese ? 'Xóa lọc chủ đề' : 'Clear topic filter'}
                onClick={(e) => {
                  e.stopPropagation()
                  onChange('')
                  setOpen(false)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    e.stopPropagation()
                    onChange('')
                    setOpen(false)
                  }
                }}
                className="rounded p-0.5 text-text-tertiary hover:bg-surface-subtle hover:text-text-primary"
              >
                <X size={13} />
              </span>
            )}
            <ChevronDown size={14} className={`text-text-tertiary transition-transform ${open ? 'rotate-180' : ''}`} />
          </span>
        </button>

        {open && (
          <div
            role="listbox"
            className="absolute left-0 top-full z-40 mt-1.5 w-72 sm:w-80 rounded-xl border border-border bg-surface p-2 shadow-lg"
          >
            <div className="relative mb-2">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-tertiary" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-9 w-full rounded-lg border border-border bg-surface-subtle pl-8 pr-3 text-xs text-text-primary placeholder:text-text-tertiary focus:border-primary focus:outline-none"
              />
            </div>

            <div className="max-h-60 space-y-0.5 overflow-y-auto pr-1">
              <button
                type="button"
                role="option"
                aria-selected={!value}
                onClick={() => {
                  onChange('')
                  setQuery('')
                  setOpen(false)
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                  !value
                    ? 'bg-primary/10 font-semibold text-primary'
                    : 'text-text-primary hover:bg-surface-subtle'
                }`}
              >
                <span>{defaultAllLabel}</span>
                {!value && <Check size={14} />}
              </button>

              {filtered.length === 0 ? (
                <p className="px-2.5 py-3 text-center text-xs text-text-tertiary">
                  {isVietnamese ? 'Không tìm thấy chủ đề phù hợp.' : 'No matching topics.'}
                </p>
              ) : (
                filtered.map((opt) => {
                  const isSelected = opt.value === value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChange(opt.value)
                        setQuery('')
                        setOpen(false)
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-primary/10 font-semibold text-primary'
                          : 'text-text-primary hover:bg-surface-subtle'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        {opt.count !== undefined && (
                          <span className="rounded-full bg-surface-subtle px-1.5 py-0.5 text-[10px] font-semibold text-text-tertiary">
                            {opt.count}
                          </span>
                        )}
                        {isSelected && <Check size={14} />}
                      </span>
                    </button>
                  )
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
