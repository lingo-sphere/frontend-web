// Custom hook quản lý truy vấn từ vựng bằng TanStack Query.
'use client'

import { useAuthStore } from '@/features/auth/store/auth.store'
import { useQuery } from '@tanstack/react-query'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { vocabularyKeys } from '@/features/vocabulary/keys/vocabulary.keys'
import type {
  Deck,
  BackendTopic,
  BackendIpaSymbol,
  BackendGrammarPoint,
} from '@/features/vocabulary/schemas/vocabulary.schema'

export function usePublicDecksQuery(params?: { cefr_level?: string; search?: string }, enabled = true) {
  return useQuery<Deck[]>({
    queryKey: vocabularyKeys.publicDecks(params),
    queryFn: () => vocabularyService.getPublicDecks(params),
    enabled,
    staleTime: 15 * 1000,
    refetchOnWindowFocus: true,
  })
}

export function useMyVocabularyEnrollmentsQuery(enabled = true) {
  const userId = useAuthStore(state => state.user?.user_id)
  return useQuery<Deck[]>({
    queryKey: [...vocabularyKeys.myEnrollments(), userId],
    queryFn: () => vocabularyService.getMyEnrollments(),
    enabled: enabled && Boolean(userId),
    staleTime: 15 * 1000,
    refetchOnWindowFocus: true,
  })
}

export function useFreeDeckLimitsQuery() {
  return useQuery({
    queryKey: ['vocabulary', 'free-deck-limits'],
    queryFn: () => vocabularyService.getFreeDeckLimits(),
    staleTime: 60 * 1000,
    placeholderData: { free_owned_decks_limit: 2, free_saved_decks_limit: 3 },
  })
}

export function useDeckDetailQuery(deckId: string, enabled = true) {
  const userId = useAuthStore(state => state.user?.user_id)
  return useQuery<Deck | null>({
    queryKey: [...vocabularyKeys.deck(deckId), userId || 'anonymous'],
    queryFn: () => vocabularyService.getDeckById(deckId),
    enabled: Boolean(deckId) && enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function useTopicsQuery(params?: { cefr_level?: string }, enabled = true) {
  return useQuery<BackendTopic[]>({
    queryKey: vocabularyKeys.topics(params),
    queryFn: () => vocabularyService.getTopics(params),
    enabled,
    staleTime: 10 * 60 * 1000,
  })
}

export function useIpaSymbolsQuery(symbolType?: string, enabled = true) {
  return useQuery<BackendIpaSymbol[]>({
    queryKey: vocabularyKeys.ipaSymbols(symbolType),
    queryFn: () => vocabularyService.getIpaSymbols(symbolType),
    enabled,
    staleTime: 15 * 60 * 1000,
  })
}

export function useGrammarPointsQuery(
  params?: { grammarType?: string; cefrLevel?: string },
  enabled = true
) {
  return useQuery<BackendGrammarPoint[]>({
    queryKey: vocabularyKeys.grammarPoints(params),
    queryFn: () => vocabularyService.getGrammarPoints(params),
    enabled,
    staleTime: 15 * 60 * 1000,
  })
}

