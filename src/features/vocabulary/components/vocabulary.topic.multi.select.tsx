// Ô chọn nhiều chủ đề từ vựng bằng Ant Design Select hỗ trợ tìm kiếm không dấu trên trang Từ vựng Web.
'use client'

import { useMemo } from 'react'
import { Select } from 'antd'
import type { BackendTopic } from '@/features/vocabulary/schemas/vocabulary.schema'

export interface VocabularyTopicMultiSelectProps {
  topics: BackendTopic[]
  selectedTopicIds: string[]
  onChange: (nextSelectedIds: string[]) => void
  isVietnamese: boolean
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function VocabularyTopicMultiSelect({
  topics,
  selectedTopicIds,
  onChange,
  isVietnamese,
}: VocabularyTopicMultiSelectProps) {
  const options = useMemo(
    () =>
      topics.map((topic) => {
        const label = isVietnamese ? topic.name_vi || topic.name_en : topic.name_en || topic.name_vi
        const searchKeywords = `${topic.name_vi || ''} ${topic.name_en || ''}`
        return {
          value: String(topic._id),
          label,
          searchKeywords: normalizeSearchText(searchKeywords),
        }
      }),
    [topics, isVietnamese],
  )

  return (
    <Select<string[]>
      mode="multiple"
      allowClear
      showSearch
      value={selectedTopicIds}
      onChange={onChange}
      options={options}
      placeholder={isVietnamese ? 'Chọn thêm nhiều chủ đề...' : 'Select more topics...'}
      notFoundContent={
        <div className="py-3 text-center text-[12px] text-text-tertiary">
          {isVietnamese ? 'Không tìm thấy chủ đề phù hợp' : 'No matching topics'}
        </div>
      }
      filterOption={(input, option) => {
        const normalizedInput = normalizeSearchText(input)
        if (!normalizedInput) return true
        const keywords = option?.searchKeywords || normalizeSearchText(String(option?.label || ''))
        return keywords.includes(normalizedInput)
      }}
      className="min-w-[260px] max-w-full sm:min-w-[320px]"
      popupMatchSelectWidth={false}
      styles={{
        popup: {
          root: {
            minWidth: 280,
            borderRadius: 14,
            padding: 4,
          },
        },
      }}
      aria-label={isVietnamese ? 'Chọn nhiều chủ đề khác' : 'Select multiple topics'}
    />
  )
}
