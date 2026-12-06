import type {
  ChronicPhonemeWeakness,
  PhonemeMasteryResponse,
  PhonemeSkillItem,
  PronunciationAnalyticsResponse,
} from '@/features/practice/services/pronunciation.service'

export type PhonemeStatus = PhonemeSkillItem['status']

export function stripPhonemeSlashes(symbol?: string | null): string {
  return (symbol || '').trim().replace(/^\/+|\/+$/g, '').trim()
}

export function normalizePhonemeSymbol(symbol?: string | null): string {
  const clean = stripPhonemeSlashes(symbol)
  return clean ? `/${clean}/` : ''
}

export function buildIpaPracticeUrl(phoneme?: string | null): string {
  const clean = stripPhonemeSlashes(phoneme)
  if (!clean) return '/ipa'
  return `/ipa?phoneme=${encodeURIComponent(clean)}&action=practice`
}

export function resolvePhonemeStatus(
  skillData?: Pick<PhonemeSkillItem, 'status' | 'mastery_score'> | null,
): PhonemeStatus {
  if (!skillData) return 'NOT_STARTED'
  if (skillData.status) return skillData.status
  const score = skillData.mastery_score ?? 0
  if (score >= 85) return 'MASTERED'
  if (score >= 70) return 'STRONG'
  if (score >= 30) return 'DEVELOPING'
  if (score > 0) return 'WEAK'
  return 'NOT_STARTED'
}

export function classifyPhonemeTier(
  skillData?: Pick<PhonemeSkillItem, 'status' | 'mastery_score'> | null,
): 'MASTERED' | 'STRONG' | 'DEVELOPING' | 'WEAK' | 'NOT_STARTED' {
  const status = resolvePhonemeStatus(skillData)
  const score = skillData?.mastery_score ?? 0

  if (status === 'MASTERED' || score >= 85) return 'MASTERED'
  if (status === 'STRONG' || score >= 70) return 'STRONG'
  if (status === 'DEVELOPING' || score >= 30) return 'DEVELOPING'
  if (status === 'CRITICAL' || status === 'WEAK' || score > 0) return 'WEAK'
  return 'NOT_STARTED'
}

export function getEffectiveChronicPhonemes(
  analytics?: PronunciationAnalyticsResponse | null,
  mastery?: PhonemeMasteryResponse | null,
  period?: string,
): ChronicPhonemeWeakness[] {
  if (analytics?.chronic_phonemes && analytics.chronic_phonemes.length > 0) {
    return analytics.chronic_phonemes
  }
  const allowAllTimeFallback = !period || period === 'all'
  if (
    allowAllTimeFallback &&
    mastery?.top_chronic_phonemes &&
    mastery.top_chronic_phonemes.length > 0
  ) {
    return mastery.top_chronic_phonemes.map((item) => ({
      expected: item.expected_phoneme,
      actual: item.actual_phoneme,
      frequency: item.frequency,
      last_occurred_at: '',
    }))
  }
  return []
}

export function getPronunciationExerciseTypeLabel(
  exerciseType?: string | null,
  isVietnamese = true,
): string {
  switch ((exerciseType || '').toUpperCase()) {
    case 'MINIMAL_PAIR_LISTEN':
      return isVietnamese ? 'Cặp âm đối lập' : 'Minimal Pair'
    case 'WORD_TRANSCRIPTION':
      return isVietnamese ? 'Chữ -> Phiên âm' : 'Word Transcription'
    case 'WORD_CHOOSE_IPA':
      return isVietnamese ? 'Chọn phiên âm IPA' : 'Choose IPA'
    case 'CONFUSING_WORDS_LISTEN':
      return isVietnamese ? 'Từ dễ nghe nhầm' : 'Confusing Words'
    case 'WORD_STRESS_IDENTIFY':
      return isVietnamese ? 'Nhận diện trọng âm' : 'Word Stress'
    case 'ODD_SOUND_OUT':
      return isVietnamese ? 'Tìm âm khác biệt' : 'Odd Sound Out'
    case 'SOUND_IN_CONTEXT':
      return isVietnamese ? 'Âm trong ngữ cảnh' : 'Sound in Context'
    case 'PHONEME_RECORD':
    case 'WORD_RECORD':
    case 'SENTENCE_RECORD':
      return isVietnamese ? 'Ghi âm phát âm' : 'Speech Recording'
    case 'PHONEME_LISTEN':
    default:
      return isVietnamese ? 'Nhận diện âm IPA' : 'Sound Perception'
  }
}
