// Custom hook quản lý hạn ngạch và tương tác dịch vụ AI qua TanStack Query.
'use client'

import { useQuery } from '@tanstack/react-query'
import {
  aiService,
  type UserAiQuotaSummary,
  type AiTranslationHistoryItem,
} from '@/features/ai-learning/services/ai.service'
import { aiKeys } from '@/features/ai-learning/keys/ai.keys'

export function useAiQuotaQuery(enabled = true) {
  return useQuery<UserAiQuotaSummary>({
    queryKey: aiKeys.quota(),
    queryFn: () => aiService.getAiQuota(),
    refetchOnWindowFocus: true,
    refetchInterval: query => Math.min(60000, Math.max(1000, Date.parse(query.state.data?.resets_at || "") - Date.now() + 250)) || 60000,
    enabled,
    staleTime: 30 * 1000,
  })
}

export function useAiTranslationsQuery(enabled = true) {
  return useQuery<AiTranslationHistoryItem[]>({
    queryKey: aiKeys.translations(),
    queryFn: () => aiService.getMyTranslations(),
    enabled,
    staleTime: 30 * 1000,
  })
}
