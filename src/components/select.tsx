// Component AppSelect chuẩn hóa toàn hệ thống LingoSphere Web với tìm kiếm, chọn tất cả/bỏ chọn và danh sách vòng tròn check.
'use client'

import * as React from 'react'
import { createPortal } from 'react-dom'
import { Select as SelectPrimitive } from 'radix-ui'
import { Check, ChevronDown, ChevronUp, Search, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import {
  filterAppSelectOptions,
  type SelectOption,
} from '@/components/select.helpers'

export type { SelectOption }

function Select({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Root>) {
  return <SelectPrimitive.Root data-slot="select" {...props} />
}

function SelectGroup({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />
}

function SelectValue({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />
}

interface SelectTriggerProps
  extends React.ComponentProps<typeof SelectPrimitive.Trigger> {
  size?: 'sm' | 'default'
}

function SelectTrigger({
  className,
  size = 'sm',
  children,
  ...props
}: SelectTriggerProps) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        'group flex w-fit items-center justify-between gap-2 border border-border/90 bg-surface dark:bg-card text-text-primary shadow-2xs transition-all duration-200 outline-none',
        'hover:border-blue-400/80 dark:hover:border-indigo-500/70',
        'focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'data-[placeholder]:text-text-tertiary',
        size === 'sm'
          ? 'h-9 rounded-xl px-3 py-1 text-xs font-semibold'
          : 'h-10 rounded-2xl px-3.5 py-2 text-[13px] font-semibold',
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDown className="h-4 w-4 shrink-0 text-text-tertiary transition-transform duration-200 group-data-[state=open]:rotate-180 group-data-[state=open]:text-blue-600 dark:group-data-[state=open]:text-indigo-400" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn(
        'flex cursor-default items-center justify-center py-1 text-text-tertiary',
        className,
      )}
      {...props}
    >
      <ChevronUp className="h-4 w-4" />
    </SelectPrimitive.ScrollUpButton>
  )
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn(
        'flex cursor-default items-center justify-center py-1 text-text-tertiary',
        className,
      )}
      {...props}
    >
      <ChevronDown className="h-4 w-4" />
    </SelectPrimitive.ScrollDownButton>
  )
}

function SelectContent({
  className,
  children,
  position = 'popper',
  sideOffset = 6,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        className={cn(
          'relative z-50 min-w-[12rem] overflow-hidden rounded-[20px] border border-border/90 bg-surface dark:bg-slate-900 p-2 text-text-primary shadow-xl',
          'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
          'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
          'data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2',
          className,
        )}
        position={position}
        sideOffset={sideOffset}
        {...props}
      >
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cn(
            'space-y-1 p-0.5',
            position === 'popper' &&
              'h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]',
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
}

function SelectLabel({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn(
        'px-2.5 py-1 text-[11px] font-bold text-text-tertiary uppercase tracking-wider',
        className,
      )}
      {...props}
    />
  )
}

function SelectItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        'relative flex w-full cursor-pointer select-none items-center gap-3 rounded-[12px] border-[1.5px] border-transparent px-3 py-2.5 text-[13px] font-medium outline-none transition-all duration-150',
        'hover:border-slate-300 hover:bg-surface-hover focus:border-slate-300 focus:bg-blue-50/90 focus:text-blue-700 dark:hover:border-slate-500 dark:focus:border-slate-500 dark:focus:bg-indigo-950/60 dark:focus:text-indigo-300',
        'data-[state=checked]:border-blue-200/80 data-[state=checked]:bg-blue-50/90 data-[state=checked]:text-blue-700 data-[state=checked]:font-semibold dark:data-[state=checked]:border-indigo-500/40 dark:data-[state=checked]:bg-indigo-950/60 dark:data-[state=checked]:text-indigo-300',
        'data-[disabled]:pointer-events-none data-[disabled]:opacity-40',
        className,
      )}
      {...props}
    >
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-slate-300 dark:border-slate-600 [[data-state=checked]_&]:border-blue-600 [[data-state=checked]_&]:bg-blue-600 [[data-state=checked]_&]:text-white dark:[[data-state=checked]_&]:border-indigo-500 dark:[[data-state=checked]_&]:bg-indigo-500">
        <SelectPrimitive.ItemIndicator>
          <Check className="h-3 w-3 stroke-[3]" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  )
}

function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn('-mx-1 my-1 h-px bg-border/60', className)}
      {...props}
    />
  )
}

export interface AppSelectProps {
  value?: string
  onChange?: (value: string) => void
  multiple?: boolean
  values?: string[]
  onValuesChange?: (values: string[]) => void
  options: SelectOption[]
  placeholder?: string
  size?: 'sm' | 'default'
  disabled?: boolean
  showSearch?: boolean
  searchPlaceholder?: string
  allowClear?: boolean
  clearValue?: string
  notFoundContent?: React.ReactNode
  filterOption?: (input: string, option: SelectOption) => boolean
  className?: string
  triggerClassName?: string
  contentClassName?: string
  ariaLabel?: string
  name?: string
}

interface PopoverPosition {
  top?: number
  bottom?: number
  left: number
  width: number
  placement: 'bottom' | 'top'
  align: 'left' | 'right'
}

export function AppSelect({
  value,
  onChange,
  multiple = false,
  values,
  onValuesChange,
  options,
  placeholder,
  size = 'sm',
  disabled = false,
  showSearch,
  searchPlaceholder,
  allowClear = false,
  clearValue,
  notFoundContent,
  filterOption,
  className,
  triggerClassName,
  contentClassName,
  ariaLabel,
  name,
}: AppSelectProps) {
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'
  const [isOpen, setIsOpen] = React.useState(false)
  const [mounted, setMounted] = React.useState(false)
  const [visible, setVisible] = React.useState(false)
  const [searchTerm, setSearchTerm] = React.useState('')
  const [highlightedIndex, setHighlightedIndex] = React.useState(-1)
  const [coords, setCoords] = React.useState<PopoverPosition | null>(null)

  const containerRef = React.useRef<HTMLDivElement>(null)
  const dropdownRef = React.useRef<HTMLDivElement>(null)
  const searchInputRef = React.useRef<HTMLInputElement>(null)

  const selectedValues = React.useMemo(() => {
    if (!multiple) return []
    return Array.isArray(values) ? values : []
  }, [multiple, values])

  const selectedSingleOption = React.useMemo(() => {
    if (multiple) return undefined
    const target = value ?? ''
    return options.find((opt) => opt.value === target)
  }, [multiple, options, value])

  const defaultResetOption = React.useMemo(
    () =>
      options.find(
        (opt) =>
          opt.value === '' || opt.value.toUpperCase() === 'ALL',
      ),
    [options],
  )

  const resolvedShowSearch = showSearch ?? options.length > 7

  const filteredOptions = React.useMemo(
    () =>
      resolvedShowSearch
        ? filterAppSelectOptions(options, searchTerm, filterOption)
        : options,
    [options, searchTerm, filterOption, resolvedShowSearch],
  )

  const resolvedClearValue =
    clearValue !== undefined ? clearValue : defaultResetOption?.value ?? ''

  const hasSingleSelection =
    !multiple &&
    value !== undefined &&
    value !== '' &&
    (defaultResetOption === undefined || value !== defaultResetOption.value)

  const canClearSingle =
    !multiple &&
    !disabled &&
    (allowClear ? Boolean(value) : defaultResetOption !== undefined && hasSingleSelection)

  const showSummaryBar = multiple || (allowClear && canClearSingle)

  const computePopoverPosition = React.useCallback((): PopoverPosition | null => {
    if (!containerRef.current || typeof window === 'undefined') return null
    const rect = containerRef.current.getBoundingClientRect()
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    const minWidth = !multiple && !resolvedShowSearch ? 200 : 260
    const desiredWidth = Math.min(
      Math.max(rect.width, minWidth),
      Math.min(380, viewportWidth - 24),
    )
    const estimatedHeight = Math.min(
      Math.max(
        options.length * 42 +
          (resolvedShowSearch ? 64 : 18) +
          (showSummaryBar ? 38 : 0),
        120,
      ),
      376,
    )
    const spaceBelow = viewportHeight - rect.bottom - 12
    const spaceAbove = rect.top - 12
    const placement: 'bottom' | 'top' =
      spaceBelow < estimatedHeight && spaceAbove > spaceBelow ? 'top' : 'bottom'

    let left = rect.left
    let align: 'left' | 'right' = 'left'
    if (left + desiredWidth > viewportWidth - 12) {
      left = Math.max(12, rect.right - desiredWidth)
      align = 'right'
    }
    left = Math.max(12, left)

    if (placement === 'top') {
      return {
        bottom: Math.max(12, viewportHeight - rect.top + 8),
        left,
        width: desiredWidth,
        placement,
        align,
      }
    }

    return {
      top: Math.min(viewportHeight - 12, rect.bottom + 8),
      left,
      width: desiredWidth,
      placement,
      align,
    }
  }, [options.length, multiple, resolvedShowSearch, showSummaryBar])

  const updatePopoverPosition = React.useCallback(() => {
    const next = computePopoverPosition()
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
  }, [computePopoverPosition])

  const closeDropdown = React.useCallback(() => {
    setVisible(false)
    setIsOpen(false)
  }, [])

  React.useEffect(() => {
    if (isOpen) {
      let innerFrameId = 0
      const frameId = requestAnimationFrame(() => {
        innerFrameId = requestAnimationFrame(() => {
          setVisible(true)
          if (resolvedShowSearch) {
            searchInputRef.current?.focus({ preventScroll: true })
          }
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
  }, [isOpen, mounted, resolvedShowSearch])

  React.useEffect(() => {
    if (!isOpen) return

    let rafId = 0
    const scheduleReposition = () => {
      if (rafId) return
      rafId = requestAnimationFrame(() => {
        rafId = 0
        updatePopoverPosition()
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
        containerRef.current?.contains(target) ||
        dropdownRef.current?.contains(target)
      ) {
        return
      }
      closeDropdown()
    }

    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('resize', scheduleReposition)
    window.addEventListener('scroll', handleScroll, true)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('resize', scheduleReposition)
      window.removeEventListener('scroll', handleScroll, true)
    }
  }, [isOpen, closeDropdown, updatePopoverPosition])

  const showTriggerClear =
    !disabled && (multiple ? selectedValues.length > 0 : allowClear && Boolean(value))

  const handleToggle = () => {
    if (disabled) return
    if (!isOpen) {
      setSearchTerm('')
      setHighlightedIndex(-1)
      updatePopoverPosition()
      setMounted(true)
      setIsOpen(true)
    } else {
      closeDropdown()
    }
  }

  const handleClear = (event: React.MouseEvent) => {
    event.stopPropagation()
    if (disabled) return
    if (multiple) {
      onValuesChange?.([])
    } else {
      onChange?.(resolvedClearValue)
    }
  }

  const handleSelectOption = React.useCallback(
    (option: SelectOption) => {
      if (disabled || option.disabled) return
      if (multiple) {
        const exists = selectedValues.includes(option.value)
        const nextValues = exists
          ? selectedValues.filter((v) => v !== option.value)
          : [...selectedValues, option.value]
        onValuesChange?.(nextValues)
      } else {
        onChange?.(option.value)
        closeDropdown()
      }
    },
    [disabled, multiple, selectedValues, onValuesChange, onChange, closeDropdown],
  )

  const handleSelectAll = (event: React.MouseEvent) => {
    event.stopPropagation()
    if (!multiple || disabled) return
    const selectable = filteredOptions
      .filter((opt) => !opt.disabled)
      .map((opt) => opt.value)
    onValuesChange?.(Array.from(new Set([...selectedValues, ...selectable])))
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (!isOpen) return
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      closeDropdown()
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0 ? -1 : (prev + 1) % filteredOptions.length,
      )
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0
          ? -1
          : prev <= 0
            ? filteredOptions.length - 1
            : prev - 1,
      )
      return
    }
    if (event.key === 'Enter' && highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
      event.preventDefault()
      handleSelectOption(filteredOptions[highlightedIndex])
    }
  }

  const defaultPlaceholder = placeholder ?? (isVi ? 'Chọn...' : 'Select...')
  const resolvedSearchPlaceholder =
    searchPlaceholder ??
    (placeholder
      ? isVi
        ? `Tìm ${placeholder.replace(/^chọn\s+/i, '').replace(/\.+$/, '').toLowerCase()}...`
        : `Search ${placeholder.toLowerCase()}...`
      : isVi
        ? 'Tìm kiếm...'
        : 'Search...')

  const selectedCountDisplay = multiple
    ? selectedValues.length
    : selectedSingleOption
      ? 1
      : 0

  const renderTriggerLabel = () => {
    if (multiple) {
      if (selectedValues.length === 0) {
        return (
          <span className="truncate font-medium text-text-tertiary">
            {defaultPlaceholder}
          </span>
        )
      }

      const firstMatch = options.find((opt) => opt.value === selectedValues[0])
      const singleLabel =
        firstMatch?.label || placeholder || (isVi ? 'Mục đã chọn' : 'Selected')
      const summaryLabel =
        selectedValues.length === 1
          ? singleLabel
          : placeholder || (isVi ? 'Mục đã chọn' : 'Selected')

      return (
        <span className="flex min-w-0 flex-1 items-center gap-2">
          <span className="inline-flex h-5.5 min-w-[22px] shrink-0 items-center justify-center rounded-[8px] bg-blue-50 px-1.5 text-[11px] font-extrabold text-blue-600 tabular-nums dark:bg-indigo-950/75 dark:text-indigo-300">
            {selectedValues.length}
          </span>
          <span className="truncate font-semibold text-text-primary">
            {summaryLabel}
          </span>
        </span>
      )
    }

    if (selectedSingleOption) {
      return (
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {selectedSingleOption.icon && (
            <span className="shrink-0 text-blue-600 dark:text-indigo-400">
              {selectedSingleOption.icon}
            </span>
          )}
          <span className="truncate font-semibold text-text-primary">
            {selectedSingleOption.label}
          </span>
        </span>
      )
    }

    return (
      <span className="truncate font-medium text-text-tertiary">
        {defaultPlaceholder}
      </span>
    )
  }

  const popoverNode =
    mounted && coords && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={dropdownRef}
            onKeyDown={handleKeyDown}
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
            className={cn(
              'z-[9999] overflow-hidden rounded-[20px] border border-slate-200/90 bg-white text-text-primary shadow-[0_16px_42px_-10px_rgba(15,23,42,0.18)] ring-1 ring-slate-900/5 transition-[opacity,transform] duration-[160ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none dark:border-slate-700/80 dark:bg-slate-900 dark:shadow-[0_20px_48px_-10px_rgba(0,0,0,0.72)] dark:ring-white/10',
              resolvedShowSearch || showSummaryBar ? 'p-2.5' : 'p-1.5',
              visible ? 'opacity-100' : 'pointer-events-none opacity-0',
              contentClassName,
            )}
          >
            {resolvedShowSearch && (
              <div className="relative mb-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-600 dark:text-indigo-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onChange={(event) => {
                    setSearchTerm(event.target.value)
                    setHighlightedIndex(0)
                  }}
                  placeholder={resolvedSearchPlaceholder}
                  className="h-9 w-full rounded-[12px] border border-slate-200 bg-slate-50/75 pl-9 pr-8 text-[13px] text-slate-800 placeholder:text-slate-400 transition-colors focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/75 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                />
                {searchTerm && (
                  <button
                    type="button"
                    aria-label={isVi ? 'Xóa từ khóa' : 'Clear search'}
                    onClick={() => {
                      setSearchTerm('')
                      searchInputRef.current?.focus({ preventScroll: true })
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}

            {showSummaryBar && (
              <div className="mb-2 flex items-center justify-between gap-2 border-b border-slate-100 px-1 pb-2 text-xs dark:border-slate-800">
                <span className="font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                  {isVi ? 'Đã chọn' : 'Selected'}:{' '}
                  <strong className="font-bold text-slate-700 dark:text-slate-200">
                    {selectedCountDisplay}
                  </strong>
                </span>

                <div className="flex items-center gap-3">
                  {multiple && filteredOptions.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="font-semibold text-blue-600 transition-colors hover:text-blue-700 hover:underline dark:text-indigo-400 dark:hover:text-indigo-300 cursor-pointer"
                    >
                      {isVi ? 'Chọn tất cả' : 'Select all'}
                    </button>
                  )}
                  {(multiple ? selectedValues.length > 0 : canClearSingle) && (
                    <button
                      type="button"
                      onClick={handleClear}
                      className="font-semibold text-rose-500 transition-colors hover:text-rose-600 hover:underline dark:text-rose-400 cursor-pointer"
                    >
                      {isVi ? 'Bỏ chọn' : 'Clear'}
                    </button>
                  )}
                </div>
              </div>
            )}

            <div
              role="listbox"
              aria-multiselectable={multiple || undefined}
              onMouseLeave={() => setHighlightedIndex(-1)}
              className={cn(
                'max-h-[260px] overflow-y-auto scrollbar-thin',
                multiple ? 'space-y-1.5 p-1' : 'space-y-0.5 p-0.5',
              )}
            >
              {filteredOptions.length > 0 ? (
                filteredOptions.map((opt, idx) => {
                  const isSelected = multiple
                    ? selectedValues.includes(opt.value)
                    : (value ?? '') === opt.value
                  const isHighlighted = idx === highlightedIndex

                  return (
                    <button
                      key={opt.value || `__empty_${idx}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      disabled={disabled || opt.disabled}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => handleSelectOption(opt)}
                      className={cn(
                        'group flex w-full items-center rounded-[12px] text-left text-[13px] transition-colors duration-150 cursor-pointer',
                        multiple
                          ? 'gap-3 border-[1.5px] px-3 py-2.5'
                          : 'gap-2.5 px-3 py-2',
                        isSelected
                          ? multiple
                            ? isHighlighted
                              ? 'border-slate-300 bg-blue-50/90 font-semibold text-blue-700 dark:border-slate-500 dark:bg-indigo-950/60 dark:text-indigo-300'
                              : 'border-blue-200/80 bg-blue-50/90 font-semibold text-blue-700 hover:border-slate-300 dark:border-indigo-500/40 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:border-slate-500'
                            : 'bg-blue-50/90 font-semibold text-blue-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                          : isHighlighted
                            ? multiple
                              ? 'border-slate-300 bg-slate-100/80 font-medium text-slate-800 dark:border-slate-500 dark:bg-slate-800/75 dark:text-slate-100'
                              : 'bg-slate-100/90 font-medium text-slate-800 dark:bg-slate-800/80 dark:text-slate-100'
                            : multiple
                              ? 'border-transparent font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-100/80 dark:text-slate-200 dark:hover:border-slate-500 dark:hover:bg-slate-800/75'
                              : 'font-medium text-slate-700 hover:bg-slate-100/80 dark:text-slate-200 dark:hover:bg-slate-800/75',
                        opt.disabled && 'cursor-not-allowed opacity-40',
                      )}
                    >
                      {multiple && (
                        <span
                          className={cn(
                            'flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors duration-150',
                            isSelected
                              ? 'bg-blue-600 text-white shadow-2xs dark:bg-indigo-500'
                              : 'border-[1.5px] border-slate-300 bg-white group-hover:border-blue-400 dark:border-slate-600 dark:bg-slate-900 dark:group-hover:border-indigo-400',
                          )}
                        >
                          {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                      )}

                      {opt.icon && (
                        <span
                          className={cn(
                            'shrink-0',
                            isSelected
                              ? 'text-blue-600 dark:text-indigo-400'
                              : 'text-slate-400',
                          )}
                        >
                          {opt.icon}
                        </span>
                      )}

                      <span className="min-w-0 flex-1 truncate">{opt.label}</span>

                      {opt.badge && <span className="shrink-0">{opt.badge}</span>}

                      {!multiple && isSelected && (
                        <Check className="h-4 w-4 shrink-0 text-blue-600 stroke-[2.5] dark:text-indigo-400" />
                      )}
                    </button>
                  )
                })
              ) : (
                <div className="py-6 text-center text-xs font-medium text-slate-400 dark:text-slate-500">
                  {notFoundContent ??
                    (isVi ? 'Không có tùy chọn phù hợp' : 'No matching options')}
                </div>
              )}
            </div>
          </div>,
          document.body,
        )
      : null

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className={cn('relative inline-flex max-w-full', className)}
    >
      {name && !multiple && (
        <input type="hidden" name={name} value={value ?? ''} />
      )}
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={handleToggle}
        className={cn(
          'flex w-full min-w-[132px] items-center justify-between gap-2 border bg-surface dark:bg-card text-left shadow-2xs transition-all duration-200 select-none cursor-pointer outline-none',
          size === 'sm'
            ? 'h-9 rounded-full px-3.5 py-1 text-xs'
            : 'h-10 rounded-full px-4 py-2 text-[13px]',
          isOpen
            ? 'border-blue-500 bg-white ring-2 ring-blue-500/20 dark:border-indigo-400 dark:bg-slate-900 dark:ring-indigo-400/20'
            : 'border-border/90 hover:border-blue-400/80 dark:hover:border-indigo-500/70',
          disabled && 'cursor-not-allowed opacity-50',
          triggerClassName,
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2 truncate">
          {renderTriggerLabel()}
        </span>

        <span className="flex shrink-0 items-center gap-1.5">
          {showTriggerClear && (
            <span
              role="button"
              tabIndex={0}
              aria-label={isVi ? 'Xóa lựa chọn' : 'Clear selection'}
              onClick={handleClear}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  event.stopPropagation()
                  if (multiple) onValuesChange?.([])
                  else onChange?.(resolvedClearValue)
                }
              }}
              className="rounded-full p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown
            className={cn(
              'h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200',
              isOpen && 'rotate-180 text-blue-600 dark:text-indigo-400',
            )}
          />
        </span>
      </button>

      {popoverNode}
    </div>
  )
}

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
  SelectScrollUpButton,
  SelectScrollDownButton,
}
