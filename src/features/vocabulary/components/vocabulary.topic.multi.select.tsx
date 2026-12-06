// Ô chọn nhiều chủ đề từ vựng dùng AppSelect thống nhất hỗ trợ tìm kiếm không dấu, chọn tất cả và bỏ chọn.
'use client'

import { useMemo } from 'react'
import { AppSelect } from '@/components/select'
import type { BackendTopic } from '@/features/vocabulary/schemas/vocabulary.schema'

export interface VocabularyTopicMultiSelectProps {
  topics: BackendTopic[]
  selectedTopicIds: string[]
  onChange: (nextSelectedIds: string[]) => void
  isVietnamese: boolean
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
        const label = isVietnamese
          ? topic.name_vi || topic.name_en
          : topic.name_en || topic.name_vi
        return {
          value: String(topic._id),
          label,
          searchKeywords: `${topic.name_vi || ''} ${topic.name_en || ''}`,
        }
      }),
    [topics, isVietnamese],
  )

  return (
    <AppSelect
      multiple
      allowClear
      showSearch
      size="default"
      values={selectedTopicIds}
      onValuesChange={onChange}
      options={options}
      placeholder={isVietnamese ? 'Chủ đề từ vựng' : 'Vocabulary topics'}
      searchPlaceholder={
        isVietnamese ? 'Tìm chủ đề từ vựng...' : 'Search vocabulary topics...'
      }
      notFoundContent={
        isVietnamese ? 'Không tìm thấy chủ đề phù hợp' : 'No matching topics'
      }
      className="min-w-[220px] max-w-full sm:min-w-[260px]"
      ariaLabel={
        isVietnamese ? 'Chọn nhiều chủ đề từ vựng' : 'Select multiple topics'
      }
    />
  )
}
