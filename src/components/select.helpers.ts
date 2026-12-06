// Hàm tiện ích chuẩn hóa tìm kiếm tiếng Việt không dấu và lọc danh sách lựa chọn cho AppSelect.

import type * as React from 'react'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
  icon?: React.ReactNode
  badge?: React.ReactNode
  searchKeywords?: string
}

export function normalizeSelectSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim()
}

export function filterAppSelectOptions(
  options: SelectOption[],
  query: string,
  filterOption?: (input: string, option: SelectOption) => boolean,
): SelectOption[] {
  const normalized = normalizeSelectSearch(query)
  if (!normalized) return options

  return options.filter((opt) => {
    if (filterOption) return filterOption(query, opt)
    const haystack = normalizeSelectSearch(
      `${opt.label} ${opt.searchKeywords || ''} ${opt.value}`,
    )
    return haystack.includes(normalized)
  })
}
