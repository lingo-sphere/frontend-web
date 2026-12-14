import type { GrammarTopicItem } from '@/features/practice/types/grammar-practice'

export const MIN_GRAMMAR_TOPIC_QUESTIONS = 6

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i

export interface GrammarTopicAvailability {
  questionCount: number
  isUnlocked: boolean
  hasEnoughQuestions: boolean
  canStart: boolean
  reason: string | null
}

/**
 * Extract option letter (e.g. "A") from backend correct_answer formats such as:
 * "A", "A. goes", "A) goes", "A: goes", "A - goes".
 */
export function extractGrammarOptionKey(correctAnswer?: string | null): string {
  const raw = (correctAnswer || '').trim()
  if (!raw) return ''
  const singleKeyMatch = raw.match(/^([A-Z])$/i)
  if (singleKeyMatch) return singleKeyMatch[1].toUpperCase()
  const prefixedKeyMatch = raw.match(/^([A-Z])\s*[.):\-]\s+/i)
  if (prefixedKeyMatch) return prefixedKeyMatch[1].toUpperCase()
  return ''
}

export function isGrammarOptionCorrect(
  correctAnswer: string | undefined | null,
  option: { key: string; text: string },
): boolean {
  const raw = (correctAnswer || '').trim()
  if (!raw) return false

  const extractedKey = extractGrammarOptionKey(raw)
  if (extractedKey) {
    return extractedKey === option.key.trim().toUpperCase()
  }

  return raw.toLowerCase() === option.text.trim().toLowerCase()
}

export function getGrammarTopicAvailability(
  topic: Pick<GrammarTopicItem, 'is_unlocked' | 'total_questions' | 'cefr_level'>,
  isVietnamese = true,
): GrammarTopicAvailability {
  const questionCount = Math.max(0, Number(topic.total_questions ?? 0))
  const isUnlocked = topic.is_unlocked !== false
  const hasEnoughQuestions = questionCount >= MIN_GRAMMAR_TOPIC_QUESTIONS
  const canStart = isUnlocked && hasEnoughQuestions

  let reason: string | null = null
  if (!isUnlocked) {
    reason = isVietnamese
      ? `Cấp độ ${topic.cefr_level || ''} chưa được mở khóa`
      : `Level ${topic.cefr_level || ''} is locked`
  } else if (!hasEnoughQuestions) {
    reason = isVietnamese
      ? `Cần tối thiểu ${MIN_GRAMMAR_TOPIC_QUESTIONS} câu hỏi (hiện có ${questionCount})`
      : `Needs at least ${MIN_GRAMMAR_TOPIC_QUESTIONS} questions (${questionCount} available)`
  }

  return {
    questionCount,
    isUnlocked,
    hasEnoughQuestions,
    canStart,
    reason,
  }
}

export function getPreviousGrammarLevel(cefrLevel?: string | null): string {
  const upper = (cefrLevel || '').trim().toUpperCase()
  if (upper === 'A2') return 'A1'
  if (upper === 'B1') return 'A2'
  if (upper === 'B2') return 'B1'
  if (upper === 'C1') return 'B2'
  return ''
}

export function buildLockedGrammarUnlockMessage(
  topic: Pick<GrammarTopicItem, 'name_vi' | 'name_en' | 'cefr_level'>,
  isVietnamese = true,
): string {
  const level = (topic.cefr_level || '').trim().toUpperCase()
  const prevLevel = getPreviousGrammarLevel(level)
  const name = (isVietnamese ? topic.name_vi || topic.name_en : topic.name_en || topic.name_vi) || ''
  if (isVietnamese) {
    return `Chủ điểm ngữ pháp "${name}"${level ? ` (cấp độ ${level})` : ''} chưa được mở khóa. Bạn cần học và hoàn thành ít nhất 80% chủ điểm cùng 80% độ chính xác ở ${prevLevel ? `cấp độ ${prevLevel}` : 'cấp độ trước đó'} để mở khóa luyện tập.`
  }
  return `Grammar topic "${name}"${level ? ` (${level})` : ''} is locked. Study and complete at least 80% of topics with 80% accuracy in ${prevLevel ? `level ${prevLevel}` : 'the previous level'} to unlock it for practice.`
}

export function buildGrammarPracticeUrl(params: {
  grammarKnowledgeId?: string | null
  topicCode?: string | null
  cefrLevel?: string | null
  topicName?: string | null
}): string {
  const query = new URLSearchParams()
  const id = (params.grammarKnowledgeId || '').trim()
  const code = (params.topicCode || '').trim()
  const level = (params.cefrLevel || '').trim().toUpperCase()
  const name = (params.topicName || '').trim()

  if (id && OBJECT_ID_REGEX.test(id)) {
    query.set('grammar_knowledge_id', id)
  } else if (code) {
    query.set('topic', code)
  } else if (id) {
    query.set('topic', id)
  }

  if (['A1', 'A2', 'B1', 'B2', 'C1'].includes(level)) {
    query.set('level', level)
  }
  if (name) {
    query.set('topic_name', name)
  }

  const qs = query.toString()
  return qs ? `/grammar?${qs}` : '/grammar'
}

export function resolveTargetGrammarTopic(
  topics: GrammarTopicItem[],
  target: {
    grammarKnowledgeId?: string | null
    topicCode?: string | null
    topicName?: string | null
  },
): GrammarTopicItem | undefined {
  const id = (target.grammarKnowledgeId || '').trim()
  if (id) {
    const byId = topics.find((t) => t._id === id)
    if (byId) return byId
  }

  const code = (target.topicCode || '').trim().toLowerCase()
  if (code) {
    const byCode = topics.find(
      (t) =>
        (t.code || '').trim().toLowerCase() === code ||
        t._id.toLowerCase() === code,
    )
    if (byCode) return byCode
  }

  const name = (target.topicName || '').trim().toLowerCase()
  if (name) {
    return topics.find(
      (t) =>
        (t.name_vi || '').trim().toLowerCase() === name ||
        (t.name_en || '').trim().toLowerCase() === name,
    )
  }

  return undefined
}
