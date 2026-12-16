// Service xử lý các logic nghiệp vụ chính cho dịch vụ từ vựng.
import { api } from '@/services/api.client'
import { getQueryClient } from '@/config/query.config'
import type { SpeakingVocabularySource } from '@/features/vocabulary/types/vocabulary-source'
import type { VocabularyItem } from '@/features/vocabulary/types/vocabulary.learn'
import type { VocabularyDashboardOverview } from '@/features/vocabulary/types/vocabulary.dashboard'
import { API_CONFIG } from '@/config/api.config'
import { WrongWordSchema, type WrongWord } from '@/features/vocabulary/schemas/wrong-word.schema'
import {
  DeckSchema,
  DeckListSchema,
  BackendTopicSchema,
  BackendTopicListSchema,
  BackendIpaSymbolListSchema,
  BackendGrammarPointSchema,
  BackendGrammarPointListSchema,
  LookupResponseSchema,
  SearchHistoryResponseSchema,
  type Deck,
  type BackendTopic,
  type BackendIpaSymbol,
  type BackendGrammarPoint,
  type LookupResponse,
  type SearchHistoryResponse,
} from '@/features/vocabulary/schemas/vocabulary.schema'

export type { Deck, BackendTopic, BackendIpaSymbol, BackendGrammarPoint, LookupResponse, SearchHistoryResponse }

export interface SavedVocabularyRealtimeDetail {
  saved_count?: number
  action?: 'SAVED' | 'UNSAVED' | 'PACKAGED_REMOVED'
  saved_id?: string
  lexical_item_id?: string
  meaning_index?: number
  removed_ids?: string[]
  source?: 'local' | 'sse'
  timestamp?: number
}

export function syncSavedVocabularyCache(
  userId?: string,
  savedCount?: number,
  detail?: SavedVocabularyRealtimeDetail,
): void {
  const qc = getQueryClient()
  if (typeof savedCount === 'number' && Number.isFinite(savedCount)) {
    const safeCount = Math.max(0, savedCount)
    if (userId) {
      qc.setQueryData(['vocabulary', 'saved', 'count', userId], safeCount)
    }
    qc.setQueriesData({ queryKey: ['vocabulary', 'saved', 'count'] }, safeCount)
  }
  void qc.invalidateQueries({ queryKey: ['vocabulary', 'saved'] })
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<SavedVocabularyRealtimeDetail>('lingosphere:vocab_saved_updated', {
        detail: {
          ...detail,
          ...(typeof savedCount === 'number' ? { saved_count: Math.max(0, savedCount) } : {}),
          timestamp: detail?.timestamp ?? Date.now(),
        },
      }),
    )
  }
}

export const vocabularyService = {
  async getPublicDecks(params?: { cefr_level?: string; search?: string }): Promise<Deck[]> {
    return api.get<Deck[]>(
      API_CONFIG.ENDPOINTS.VOCABULARY.PUBLIC_DECKS,
      params as Record<string, unknown>,
      DeckListSchema
    )
  },

  async getAllDecks(params?: { topicId?: string; cefrLevel?: string }): Promise<Deck[]> {
    return api.get<Deck[]>(
      API_CONFIG.ENDPOINTS.VOCABULARY.DECKS,
      params as Record<string, unknown>,
      DeckListSchema
    )
  },

  async getDeckById(deckId: string): Promise<Deck> {
    return api.get<Deck>(API_CONFIG.ENDPOINTS.VOCABULARY.DECK_BY_ID(deckId), undefined, DeckSchema)
  },

  async getTopics(params?: { cefr_level?: string }): Promise<BackendTopic[]> {
    return api.get<BackendTopic[]>(API_CONFIG.ENDPOINTS.VOCABULARY.TOPICS, params as Record<string, unknown>, BackendTopicListSchema)
  },

  async getTopicById(id: string): Promise<BackendTopic> {
    return api.get<BackendTopic>(API_CONFIG.ENDPOINTS.VOCABULARY.TOPIC_BY_ID(id), undefined, BackendTopicSchema)
  },

  async getIpaSymbols(symbolType?: string): Promise<BackendIpaSymbol[]> {
    return api.get<BackendIpaSymbol[]>(
      API_CONFIG.ENDPOINTS.VOCABULARY.IPA_SYMBOLS,
      symbolType ? { symbol_type: symbolType } : undefined,
      BackendIpaSymbolListSchema
    )
  },

  async getGrammarPoints(params?: { grammarType?: string; cefrLevel?: string }): Promise<BackendGrammarPoint[]> {
    return api.get<BackendGrammarPoint[]>(
      API_CONFIG.ENDPOINTS.VOCABULARY.GRAMMAR_POINTS,
      params as Record<string, unknown>,
      BackendGrammarPointListSchema
    )
  },

  async getGrammarPointById(id: string): Promise<BackendGrammarPoint> {
    return api.get<BackendGrammarPoint>(
      API_CONFIG.ENDPOINTS.VOCABULARY.GRAMMAR_POINT_BY_ID(id),
      undefined,
      BackendGrammarPointSchema
    )
  },

  async lookup(query: string, limit: number = 8): Promise<LookupResponse> {
    return api.get<LookupResponse>(
      API_CONFIG.ENDPOINTS.VOCABULARY.LOOKUP,
      { q: query, limit },
      LookupResponseSchema
    )
  },

  async getSearchHistory(userId: string, limit: number = 10): Promise<SearchHistoryResponse> {
    return api.get<SearchHistoryResponse>(
      API_CONFIG.ENDPOINTS.VOCABULARY.SEARCH_HISTORY,
      { userId, limit },
      SearchHistoryResponseSchema
    )
  },

  async saveSearchHistory(userId: string, data: {
    vocabularyId?: string
    searchQuery?: string
    searchType?: string
  }): Promise<{ success: boolean; id?: string }> {
    return api.post(
      `${API_CONFIG.ENDPOINTS.VOCABULARY.SEARCH_HISTORY}?userId=${userId}`,
      data
    )
  },

  async deleteSearchHistory(userId: string, historyId: string): Promise<{ success: boolean }> {
    return api.delete(
      `${API_CONFIG.ENDPOINTS.VOCABULARY.SEARCH_HISTORY}/${historyId}?userId=${userId}`
    )
  },

  async clearSearchHistory(userId: string): Promise<{ success: boolean }> {
    return api.delete(
      `${API_CONFIG.ENDPOINTS.VOCABULARY.SEARCH_HISTORY}/clear?userId=${userId}`
    )
  },

  async getMyVocabProgress(): Promise<Record<string, unknown>> {
    return api.get<Record<string, unknown>>(API_CONFIG.ENDPOINTS.VOCABULARY.MY_PROGRESS)
  },

  async getLearningSettings(): Promise<{ daily_new_cards_limit?: number; daily_goal?: number } | null> {
    return api.get(API_CONFIG.ENDPOINTS.VOCABULARY.SETTINGS)
  },

  async updateLearningSettings(data: { daily_goal?: number; daily_new_cards_limit?: number }): Promise<Record<string, unknown>> {
    return api.put(API_CONFIG.ENDPOINTS.VOCABULARY.SETTINGS, data)
  },

  async getDailyProgress(): Promise<{
    date: string
    daily_goal: number
    words_reviewed_today: number
    correct_count_today: number
    accuracy_today: number | null
    total_sessions_today: number
    is_goal_met: boolean
  } | null> {
    return api.get(API_CONFIG.ENDPOINTS.VOCABULARY.DAILY_PROGRESS)
  },

  async getFreeDeckLimits(): Promise<{ free_owned_decks_limit: number; free_saved_decks_limit: number }> {
    try {
      const data = await api.get<{ free_owned_decks_limit?: number; free_saved_decks_limit?: number }>(
        '/vocabulary/flashcards/decks/free-limits',
      )
      return {
        free_owned_decks_limit: Math.max(1, Number(data?.free_owned_decks_limit) || 2),
        free_saved_decks_limit: Math.max(1, Number(data?.free_saved_decks_limit) || 3),
      }
    } catch {
      return { free_owned_decks_limit: 2, free_saved_decks_limit: 3 }
    }
  },

  async getMyEnrollments(): Promise<Deck[]> {
      const raw = await api.get<any[]>(
        API_CONFIG.ENDPOINTS.VOCABULARY.MY_ENROLLMENTS
      )
      if (!Array.isArray(raw)) return []
      return raw.map((item: any) => {
        if (item && item.deck_id && typeof item.deck_id === 'object') {
          const deck = item.deck_id
          return {
            ...deck,
            _id: deck._id || deck.id,
            enrollment_id: item._id,
            learning_count: item.learning_count ?? 0,
            mastered_count: item.mastered_count ?? 0,
            progress_percent: item.progress_percent ?? 0,
          }
        }
        return item
      })
  },

  async enrollDeck(deckId: string): Promise<{ message: string }> {
    return api.post(API_CONFIG.ENDPOINTS.VOCABULARY.ENROLL_DECK(deckId))
  },

  async startReviewSession(deckId: string): Promise<Record<string, unknown>> {
    return api.post(API_CONFIG.ENDPOINTS.VOCABULARY.REVIEW_START, { deck_id: deckId })
  },

  async createDeck(data: {
    name: string
    name_vi?: string
    description?: string
    description_vi?: string
    tags?: string[]
    visibility?: 'PUBLIC' | 'PRIVATE'
    settings?: {
      target_band?: string
      exam_part?: string
    }
  }): Promise<Deck> {
    return api.post<Deck>(API_CONFIG.ENDPOINTS.VOCABULARY.DECKS, data)
  },

  async updateDeck(
    deckId: string,
    data: {
      name?: string
      description?: string
      visibility?: 'PUBLIC' | 'PRIVATE'
      tags?: string[]
    }
  ): Promise<Deck> {
    return api.put<Deck>(`/vocabulary/flashcards/decks/${deckId}`, data)
  },

  async deleteDeck(deckId: string): Promise<{ message: string }> {
    return api.delete(`/vocabulary/flashcards/decks/${deckId}`)
  },

  async unenrollDeck(deckId: string): Promise<{ message: string }> {
    return api.delete(`/vocabulary/flashcards/decks/${deckId}/enroll`)
  },

  async getDeckSaversCount(deckId: string): Promise<{ deck_id: string; savers_count: number }> {
    return api.get<{ deck_id: string; savers_count: number }>(`/vocabulary/flashcards/decks/${deckId}/savers-count`)
  },

  async addCardToDeck(
    deckId: string,
    data: {
      lexical_item_id: string
      meaning_index?: number
      front_text?: string
      back_text?: string
      user_notes?: string
    }
  ): Promise<Record<string, unknown>> {
    return api.post(`/vocabulary/flashcards/decks/${deckId}/cards`, data)
  },

  async submitReviewSession(sessionId: string, items: Array<{ card_id: string; quality: number }>): Promise<Record<string, unknown>> {
    return api.post(API_CONFIG.ENDPOINTS.VOCABULARY.SUBMIT_REVIEW(sessionId), { items })
  },

  async saveVocabulary(
    userId: string,
    lexicalItemId: string,
    meaningIndex: number,
  ): Promise<{ success: boolean; saved_id?: string; saved_count?: number }> {
    const res = await api.post<{ success: boolean; saved_id?: string; saved_count?: number }>(
      `${API_CONFIG.ENDPOINTS.VOCABULARY.SAVED}?user_id=${userId}`,
      {
        lexical_item_id: lexicalItemId,
        meaning_index: meaningIndex,
      },
    )
    syncSavedVocabularyCache(userId, res?.saved_count, {
      action: 'SAVED',
      saved_id: res?.saved_id,
      lexical_item_id: lexicalItemId,
      meaning_index: meaningIndex,
      source: 'local',
    })
    return res
  },

  async unsaveVocabulary(
    userId: string,
    lexicalItemId: string,
    meaningIndex: number,
  ): Promise<{ success: boolean; saved_count?: number }> {
    const res = await api.delete<{ success: boolean; saved_count?: number }>(
      `${API_CONFIG.ENDPOINTS.VOCABULARY.SAVED}/${lexicalItemId}/${meaningIndex}?user_id=${userId}`,
    )
    syncSavedVocabularyCache(userId, res?.saved_count, {
      action: 'UNSAVED',
      lexical_item_id: lexicalItemId,
      meaning_index: meaningIndex,
      source: 'local',
    })
    return res
  },

  async getSavedVocabulary(params?: { page?: number; limit?: number; search?: string }): Promise<{
    items: Array<{
      saved_id: string
      lexical_item_id: string
      word: string
      ipa?: string
      part_of_speech: string
      cefr?: string
      meaning_index: number
      meaning: string
      examples: Array<{ en: string; vi?: string }>
      audio_us?: string
      audio_uk?: string
      saved_at: string
      speaking_sources?: SpeakingVocabularySource[]
    }>
    pagination: {
      page: number
      limit: number
      total: number
      total_pages: number
    }
  }> {
    return api.get(API_CONFIG.ENDPOINTS.VOCABULARY.SAVED, params as Record<string, unknown>)
  },

  async checkVocabularySaved(lexicalItemId: string, meaningIndex: number): Promise<boolean> {
    const result = await api.get<boolean>(`${API_CONFIG.ENDPOINTS.VOCABULARY.SAVED}/check`, {
      lexical_item_id: lexicalItemId,
      meaning_index: meaningIndex,
    })
    return result
  },

  async getSavedMeaningIndices(userId: string, lexicalItemId: string): Promise<number[]> {
    return api.get<number[]>(`${API_CONFIG.ENDPOINTS.VOCABULARY.SAVED}/indices?user_id=${userId}`, {
      lexical_item_id: lexicalItemId,
    })
  },

  async autoGenerateAudio(data: {
    lexical_item_id?: string
    word?: string
    accent?: 'us' | 'uk'
    cefr_level?: string
  }): Promise<{ success: boolean; audio_url_us?: string; audio_url_uk?: string }> {
    try {
      return await api.post('/vocabulary/audio/auto-generate', data)
    } catch {
      return { success: false }
    }
  },

  // ==================== ADAPTIVE LEARNING ENGINE ====================

  async startLearningSession(data: {
    source_type: 'DECK' | 'TOPIC' | 'WRONG_WORDS' | 'DUE_SRS'
    source_id?: string
    session_mode?: string
    session_type?: 'LEARN_NEW' | 'REVIEW'
    session_size?: number
    session_key?: string
  }): Promise<{ session_id: string; total_items: number; session_type: string; session_mode: string }> {
    return api.post('/vocabulary/learning-sessions', data)
  },

  async getNextLearningQuestion(sessionId: string, mode?: string, vocabId?: string): Promise<{
    is_completed: boolean
    question_id?: string
    queue_item_id?: string
    meaning_index?: number
    revision?: number
    notice?: string
    session_id?: string
    lexical_item_id?: string
    mode?: string
    progress?: {
      resolved: number;
      total: number;
      current_index?: number;
      is_relearning?: boolean;
      unresolved_count?: number;
    }
    prompt?: {
      word?: string
      part_of_speech?: string
      ipa?: string
      meaning_vi?: string
      audio_url?: string
      audio_url_us?: string
      audio_url_uk?: string
      examples?: Array<{ e: string; v: string }>
      first_letter_hint?: string
      word_length?: number
      context_sentence_en?: string
      context_sentence_vi?: string
    }
    options?: Array<{ id: string; text: string; word?: string; meaning_vi?: string }>
  }> {
    const params = new URLSearchParams({ t: Date.now().toString() })
    if (mode) params.append('mode', mode)
    if (vocabId) params.append('vocabId', vocabId)
    return api.get(`/vocabulary/learning-sessions/${sessionId}/next?${params.toString()}`)
  },

  async submitLearningAnswer(
    sessionId: string,
    data: {
      lexical_item_id?: string
      question_id: string
      request_key: string
      mode?: string
      answer_raw: string
      time_spent_seconds?: number
    }
  ): Promise<{
    revision: number
    result: 'CORRECT' | 'NEAR_CORRECT' | 'INCORRECT'
    is_correct: boolean
    is_near_correct: boolean
    correct_answer: string
    meaning_vi?: string
    message?: string
    is_recovery?: boolean
    is_recovered?: boolean
    progress: {
      resolved: number
      total: number
      is_relearning?: boolean
      is_recovery?: boolean
      unresolved_count?: number
      recovery_total?: number
      recovery_resolved?: number
    }
  }> {
    return api.post(`/vocabulary/learning-sessions/${sessionId}/answers`, data)
  },

  async completeLearningSession(sessionId: string): Promise<{
    session_id: string
    session_type: string
    duration_seconds: number
    learning_time_seconds: number
    review_time_seconds: number
    total_words: number
    correct_count: number
    first_try_correct_count?: number
    recovered_count?: number
    near_correct_count: number
    accuracy_percent: number | null
    total_items: number
    assessment_type: 'TESTED' | 'SELF_REPORTED'
    skill_breakdown: { meaning: number | null; spelling: number | null; listening: number | null; context: number | null }
    weak_words: VocabularyItem[]
  }> {
    return api.post(`/vocabulary/learning-sessions/${sessionId}/complete`, {})
  },

  async listLearningSessions(): Promise<{ items: Array<{ session_id: string; title?: string; source_type: string; source_id?: string; status: string; total_items: number; resolved: number }> }> { return api.get('/vocabulary/learning-sessions') },
  async readLearningSession(sessionId: string): Promise<any> { return api.get(`/vocabulary/learning-sessions/${sessionId}`) },
  async saveLearningSession(sessionId: string, data: { action: 'SAVE' | 'PAUSE' | 'RESUME'; expected_revision: number; draft?: Record<string, unknown> }): Promise<{ revision: number; elapsed_seconds?: number }> { return api.put(`/vocabulary/learning-sessions/${sessionId}`, data) },
  async checkPackageDecks(
    words: Array<{ lexical_item_id: string; meaning_index: number }>,
  ): Promise<{
    quota: {
      is_premium: boolean
      owned_count: number
      owned_limit: number | null
      saved_count: number
      saved_limit: number | null
    }
    decks: Array<{
      deck_id: string
      name: string
      name_vi?: string
      creator_type: 'USER' | 'SYSTEM'
      is_owner: boolean
      requires_fork: boolean
      card_count: number
      max_cards: number
      remaining_slots: number
      existing_count: number
      new_count: number
      existing_keys: string[]
      locked: boolean
      lock_reason: 'ALL_DUPLICATE' | 'DECK_FULL' | 'DECK_OVERFLOW' | 'FREE_FORK_LIMIT' | null
    }>
  }> {
    return api.post('/vocabulary/flashcards/package/check-decks', { words })
  },
  async packageSavedWords(data: {
    operation_id: string
    deck_id?: string
    deck_ids?: string[]
    name?: string
    description?: string
    visibility?: string
    settings?: Record<string, unknown>
    words: Array<{ lexical_item_id: string; meaning_index: number }>
    remove_after_add: boolean
  }): Promise<{
    deck_id: string
    name?: string
    visibility?: string
    card_count?: number
    removed_ids: string[]
    added_count?: number
    skipped_count?: number
    forked?: boolean
    forked_count?: number
    target_decks_count?: number
    saved_count?: number
    results?: Array<{
      deck_id: string
      source_deck_id: string | null
      name: string
      visibility: string
      card_count: number
      added_count: number
      skipped_count: number
      forked: boolean
    }>
  }> {
    const res = await api.post<{
      deck_id: string
      name?: string
      visibility?: string
      card_count?: number
      removed_ids: string[]
      added_count?: number
      skipped_count?: number
      forked?: boolean
      forked_count?: number
      target_decks_count?: number
      saved_count?: number
      results?: Array<{
        deck_id: string
        source_deck_id: string | null
        name: string
        visibility: string
        card_count: number
        added_count: number
        skipped_count: number
        forked: boolean
      }>
    }>('/vocabulary/flashcards/package', data)
    if (res?.removed_ids?.length > 0 || typeof res?.saved_count === 'number') {
      syncSavedVocabularyCache(undefined, res?.saved_count, {
        action: 'PACKAGED_REMOVED',
        removed_ids: res?.removed_ids,
        source: 'local',
      })
    }
    return res
  },

  async getWrongWords(params?: { status?: string; page?: number; limit?: number; search?: string }): Promise<{
    items: WrongWord[]
    pagination: {
      page: number
      limit: number
      total: number
      total_pages: number
      quota_used: number
      max_quota: number
    }
  }> {
    const response = await api.get<{
      items: unknown[]
      pagination: { page: number; limit: number; total: number; total_pages: number; quota_used: number; max_quota: number }
    }>('/vocabulary/wrong-words', params as Record<string, unknown>)
    return { ...response, items: response.items.map(item => WrongWordSchema.parse(item)) }
  },

  async getDashboardOverview(period = '30d'): Promise<VocabularyDashboardOverview> {
    return api.get<VocabularyDashboardOverview>('/vocabulary/dashboard/overview', { period })
  },
}
