import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import { syncSavedVocabularyCache } from '@/features/vocabulary/services/vocabulary.service'
import type {
  SpeakingWordTarget,
  SpeakingWordSource,
  SpeakingSavedWord,
  SaveSpeakingWordResult,
  SpeakingWordDetail,
} from '@/features/practice/types/speaking-vocabulary'

const sourcePath = (target: SpeakingWordTarget) =>
  `/practice/${target.source_kind === 'WRITING' ? 'writing/submissions' : 'speaking/attempts'}/${encodeURIComponent(target.attempt_id)}`
export const speakingVocabularyService = {
  source(target: SpeakingWordTarget) {
    return api.get<SpeakingWordSource>(`${sourcePath(target)}/vocabulary-source`, {
      word: target.word,
      turn_number: String(target.turn_number),
    })
  },
  async save(
    target: SpeakingWordTarget,
    lexicalItemId: string,
    meaningIndex: number,
    confirmWord: boolean,
  ) {
    const res = await api.post<SaveSpeakingWordResult & { saved_count?: number }>(
      `${sourcePath(target)}/vocabulary`,
      {
        word: target.word,
        turn_number: target.turn_number,
        lexical_item_id: lexicalItemId,
        meaning_index: meaningIndex,
        confirm_word: confirmWord,
      },
    )
    syncSavedVocabularyCache(undefined, res?.saved_count, {
      action: 'SAVED',
      lexical_item_id: lexicalItemId,
      meaning_index: meaningIndex,
      source: 'local',
    })
    return res
  },
  async status(sourceKeys: string[]) {
    const batches: string[][] = []
    for (let i = 0; i < sourceKeys.length; i += 100) batches.push(sourceKeys.slice(i, i + 100))
    return (
      await Promise.all(
        batches.map((source_keys) =>
          api.post<SpeakingSavedWord[]>('/vocabulary/saved/speaking-status', { source_keys }),
        ),
      )
    ).flat()
  },
  detail(id: string) {
    return api.get<SpeakingWordDetail>(API_CONFIG.ENDPOINTS.VOCABULARY.ITEM_BY_ID(id))
  },
  contribute(payload: {
    word: string
    lexical_type: string
    cefr_level: string
    pronunciation?: string
    meanings: Array<{
      part_of_speech: string
      definition_vi: string
      short_meaning_vi?: string
      synonyms?: string[]
      antonyms?: string[]
      collocations?: string[]
      examples?: Array<{ sentence_en: string; sentence_vi: string }>
    }>
  }) {
    return api.post<SpeakingWordDetail>('/vocabulary/contribute', payload)
  },
}
