// Tiện ích đọc và đồng bộ trạng thái bộ lọc đa giá trị trên URL cho trang Luyện Nghe.
import type { ListeningTabType } from '@/features/practice/types/listening-practice'

export const LISTENING_SUBTYPES: Record<
  ListeningTabType,
  { value: string; vi: string; en: string }[]
> = {
  PART_1: [
    { value: 'SINGLE_PERSON', vi: 'Một người', en: 'Single person' },
    { value: 'MULTIPLE_PEOPLE', vi: 'Nhiều người', en: 'Multiple people' },
    { value: 'OBJECT', vi: 'Đồ vật', en: 'Objects' },
    { value: 'SCENE', vi: 'Khung cảnh', en: 'Scenes' },
  ],
  PART_2: [
    { value: 'WH', vi: 'Câu hỏi Wh-', en: 'Wh- questions' },
    { value: 'YES_NO', vi: 'Câu hỏi Yes/No', en: 'Yes/No questions' },
    { value: 'CHOICE', vi: 'Câu hỏi lựa chọn', en: 'Choice questions' },
    { value: 'TAG', vi: 'Câu hỏi đuôi', en: 'Tag questions' },
    { value: 'REQUEST', vi: 'Yêu cầu / lời mời', en: 'Requests / invitations' },
    { value: 'SUGGEST', vi: 'Đề nghị', en: 'Suggestions' },
  ],
  PART_3: [
    { value: 'BUSINESS', vi: 'Công việc & Kinh doanh', en: 'Business' },
    { value: 'SOCIAL', vi: 'Giao tiếp xã hội', en: 'Social' },
    { value: 'SERVICE', vi: 'Dịch vụ & Mua sắm', en: 'Service' },
    { value: 'TECHNICAL', vi: 'Kỹ thuật', en: 'Technical' },
    { value: 'GENERAL', vi: 'Tổng hợp', en: 'General' },
  ],
  PART_4: [
    { value: 'ANNOUNCEMENT', vi: 'Thông báo', en: 'Announcements' },
    { value: 'NEWS_REPORT', vi: 'Bản tin', en: 'News reports' },
    { value: 'TALK_SPEECH', vi: 'Bài phát biểu', en: 'Speeches' },
    { value: 'ADVERTISEMENT', vi: 'Quảng cáo', en: 'Advertisements' },
    { value: 'INSTRUCTION', vi: 'Hướng dẫn', en: 'Instructions' },
  ],
  DICTATION: [],
}

const exerciseTabs: Record<string, ListeningTabType> = {
  PART_1: 'PART_1',
  LISTENING_PART_1: 'PART_1',
  TOEIC_PART_1: 'PART_1',
  PICTURE_DESCRIPTION: 'PART_1',
  PART_2: 'PART_2',
  LISTENING_PART_2: 'PART_2',
  TOEIC_PART_2: 'PART_2',
  QUESTION_RESPONSE: 'PART_2',
  PART_3: 'PART_3',
  LISTENING_PART_3: 'PART_3',
  TOEIC_PART_3: 'PART_3',
  CONVERSATION: 'PART_3',
  SHORT_CONVERSATION: 'PART_3',
  PART_4: 'PART_4',
  LISTENING_PART_4: 'PART_4',
  TOEIC_PART_4: 'PART_4',
  SHORT_TALK: 'PART_4',
  DICTATION: 'DICTATION',
}

const VALID_DIFFICULTIES = new Set(['EASY', 'MEDIUM', 'HARD'])
const VALID_CEFRS = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'])

export function listeningPracticeTab(exerciseType?: string, partNumber?: number): ListeningTabType | undefined {
  if (Number.isInteger(partNumber) && partNumber! >= 1 && partNumber! <= 4) return `PART_${partNumber}` as ListeningTabType
  return exerciseTabs[(exerciseType || '').trim().toUpperCase()]
}

function splitParam(raw: string | null): string[] {
  if (!raw) return []
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((item) => item.trim())
        .filter((item) => Boolean(item) && item.toUpperCase() !== 'ALL'),
    ),
  )
}

export interface ListeningCatalogState {
  tab: ListeningTabType
  contexts: string[]
  grammarIds: string[]
  difficulties: string[]
  cefrs: string[]
  subtypes: string[]
  page: number
}

export function readListeningCatalog(
  params: URLSearchParams,
): ListeningCatalogState {
  const requested = (
    params.get('tab') ||
    params.get('part') || params.get('kind') ||
    ''
  ).toUpperCase()
  const part = requested.replace(/^(?:PART_?)?([1-4])$/, 'PART_$1')
  const tab: ListeningTabType = Object.hasOwn(LISTENING_SUBTYPES, part)
    ? (part as ListeningTabType)
    : exerciseTabs[(params.get('exercise_type') || '').toUpperCase()] ||
      (params.get('context_id') || params.get('grammar_knowledge_id') ? 'PART_2' : 'PART_1')
  const page = Number(params.get('page') || '1')
  const validSubtypes = new Set(LISTENING_SUBTYPES[tab].map((item) => item.value))
  return {
    tab,
    contexts: splitParam(params.get('context_id')),
    grammarIds: splitParam(params.get('grammar_knowledge_id')),
    difficulties: splitParam(params.get('difficulty')).filter((item) =>
      VALID_DIFFICULTIES.has(item),
    ),
    cefrs: splitParam(params.get('cefr_level')).filter((item) =>
      VALID_CEFRS.has(item),
    ),
    subtypes: splitParam(params.get('subtype')).filter((item) =>
      validSubtypes.has(item),
    ),
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  }
}

export function listeningCatalogParams(
  current: URLSearchParams,
  patch: Partial<ListeningCatalogState>,
) {
  const next = { ...readListeningCatalog(current), ...patch }
  const params = new URLSearchParams(current)
  for (const key of [
    'tab',
    'part',
    'exercise_type',
    'topic_name',
    'context_id',
    'grammar_knowledge_id',
    'difficulty',
    'cefr_level',
    'subtype',
    'page',
  ])
    params.delete(key)
  params.set('tab', next.tab)
  if (next.contexts.length > 0) params.set('context_id', next.contexts.join(','))
  if (next.grammarIds.length > 0) params.set('grammar_knowledge_id', next.grammarIds.join(','))
  if (next.difficulties.length > 0) params.set('difficulty', next.difficulties.join(','))
  if (next.cefrs.length > 0) params.set('cefr_level', next.cefrs.join(','))
  const validSubtypes = new Set(LISTENING_SUBTYPES[next.tab].map((item) => item.value))
  const filteredSubtypes = next.subtypes.filter((item) => validSubtypes.has(item))
  if (filteredSubtypes.length > 0) params.set('subtype', filteredSubtypes.join(','))
  if (next.page > 1) params.set('page', String(next.page))
  return params
}
