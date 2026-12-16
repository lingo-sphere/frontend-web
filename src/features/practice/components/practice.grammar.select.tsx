// Bộ lọc chủ điểm ngữ pháp dùng chung cho các trang luyện tập đồng bộ thiết kế AppSelect toàn hệ thống.
'use client'

import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BookMarked } from 'lucide-react'
import { AppSelect, type SelectOption } from '@/components/select'
import { api } from '@/services/api.client'

export interface PracticeGrammarKnowledgeOption {
  _id: string
  code?: string
  name_vi?: string
  name_en?: string
  cefr_level?: string
  status?: string
}

export function usePracticeGrammarKnowledgeQuery() {
  return useQuery<PracticeGrammarKnowledgeOption[]>({
    queryKey: ['practice-grammar-knowledge-list'],
    queryFn: async () => {
      const res = await api.get<PracticeGrammarKnowledgeOption[]>('/practice/grammar/topics')
      return Array.isArray(res) ? res : []
    },
    staleTime: 5 * 60 * 1000,
  })
}

export function matchesPracticeGrammar(
  item: {
    grammar_knowledge_id?: string | null
    target_grammar_knowledge_ids?: string[] | null
  },
  selectedGrammarFilter: string | string[],
): boolean {
  const selectedIds = (
    Array.isArray(selectedGrammarFilter)
      ? selectedGrammarFilter
      : selectedGrammarFilter
        ? selectedGrammarFilter.split(',')
        : []
  )
    .map((id) => id.trim())
    .filter((id) => Boolean(id) && id.toUpperCase() !== 'ALL')

  if (selectedIds.length === 0) return true

  const itemIds = new Set<string>()
  if (item.grammar_knowledge_id) {
    itemIds.add(String(item.grammar_knowledge_id).trim())
  }
  if (Array.isArray(item.target_grammar_knowledge_ids)) {
    for (const id of item.target_grammar_knowledge_ids) {
      if (id) itemIds.add(String(id).trim())
    }
  }

  return selectedIds.some((id) => itemIds.has(id))
}

interface PracticeGrammarSelectProps {
  isVietnamese: boolean
  multiple?: boolean
  value?: string
  onChange?: (grammarId: string) => void
  values?: string[]
  onValuesChange?: (grammarIds: string[]) => void
}

export function PracticeGrammarSelect({
  isVietnamese: vi,
  multiple = false,
  value = '',
  onChange,
  values,
  onValuesChange,
}: PracticeGrammarSelectProps) {
  const { data: grammarRows = [] } = usePracticeGrammarKnowledgeQuery()

  const options = useMemo<SelectOption[]>(() => {
    const cefrRank: Record<string, number> = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5, C2: 6 }
    const active = grammarRows
      .filter((row) => !row.status || row.status === 'ACTIVE')
      .slice()
      .sort((a, b) => {
        const rankDiff = (cefrRank[(a.cefr_level || '').toUpperCase()] ?? 99) - (cefrRank[(b.cefr_level || '').toUpperCase()] ?? 99)
        if (rankDiff !== 0) return rankDiff
        const la = (vi ? a.name_vi || a.name_en : a.name_en || a.name_vi) || ''
        const lb = (vi ? b.name_vi || b.name_en : b.name_en || b.name_vi) || ''
        return la.localeCompare(lb, vi ? 'vi' : 'en')
      })
    const mapped: SelectOption[] = active.map((row) => {
      const label =
        (vi ? row.name_vi || row.name_en : row.name_en || row.name_vi) ||
        (vi ? 'Chủ điểm ngữ pháp' : 'Grammar point')
      return {
        value: String(row._id),
        label: row.cefr_level ? `${label} (${row.cefr_level})` : label,
      }
    })
    if (multiple) {
      return mapped
    }
    return [
      {
        value: '',
        label: vi ? 'Tất cả chủ điểm ngữ pháp' : 'All grammar points',
      },
      ...mapped,
    ]
  }, [grammarRows, vi, multiple])

  const normalizedValues = useMemo(() => {
    if (Array.isArray(values)) return values.filter(Boolean)
    return value ? [value] : []
  }, [values, value])

  return (
    <div className="flex items-center gap-1.5 text-xs text-text-secondary">
      <BookMarked className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
      <AppSelect
        multiple={multiple}
        allowClear
        showSearch
        size="sm"
        ariaLabel={vi ? 'Lọc chủ điểm ngữ pháp' : 'Filter by grammar point'}
        placeholder={vi ? 'Chủ điểm ngữ pháp' : 'Grammar point'}
        searchPlaceholder={vi ? 'Tìm chủ điểm ngữ pháp...' : 'Search grammar point...'}
        value={multiple ? undefined : value}
        onChange={multiple ? undefined : onChange}
        values={multiple ? normalizedValues : undefined}
        onValuesChange={multiple ? onValuesChange : undefined}
        options={options}
        triggerClassName="min-w-[190px] max-w-[260px]"
      />
    </div>
  )
}
