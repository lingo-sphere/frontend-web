// Tiện ích định dạng nhãn kỹ năng đọc hiểu, nhãn dạng bài và tách khối đa tài liệu Part 7.

import type {
  ReadingAttemptResultEnhanced,
  ReadingPassage,
  ReadingQuestion,
  ReadingType,
} from '@/features/practice/types/reading'

export interface ParsedDocumentSection {
  label: string
  title: string
  body: string
}

export interface ParsedMultiDocument {
  intro: string
  sections: ParsedDocumentSection[]
}

export const READING_SKILL_LABELS: Record<string, string> = {
  MAIN_IDEA: 'Ý chính',
  PURPOSE: 'Mục đích đoạn văn',
  DETAIL_INFORMATION: 'Thông tin chi tiết',
  SPECIFIC_INFORMATION: 'Thông tin cụ thể',
  SPECIFIC_DETAIL: 'Chi tiết cụ thể',
  SUMMARY: 'Tóm tắt',
  TITLE_SELECTION: 'Chọn tiêu đề',
  INFERENCE: 'Suy luận',
  IMPLIED_INFORMATION: 'Thông tin hàm ý',
  REFERENCE: 'Tham chiếu',
  VOCABULARY_IN_CONTEXT: 'Từ vựng theo ngữ cảnh',
  PARAPHRASE: 'Diễn giải lại',
  AUTHOR_ATTITUDE: 'Thái độ tác giả',
  CAUSE_AND_EFFECT: 'Nguyên nhân & Kết quả',
  SENTENCE_INSERTION: 'Chèn câu',
  SENTENCE_COMPLETION: 'Hoàn thành câu',
  SENTENCE_ORDERING: 'Sắp xếp câu',
  PARAGRAPH_ORDERING: 'Sắp xếp đoạn văn',
  TEXT_COMPLETION: 'Hoàn thành đoạn văn',
  TRUE_FALSE_NOT_GIVEN: 'Đúng / Sai / Không đề cập',
  MATCHING_INFORMATION: 'Nối thông tin',
  MATCHING_HEADINGS: 'Nối tiêu đề',
  MATCHING_PEOPLE: 'Nối nhân vật',
  PARTS_OF_SPEECH: 'Từ loại',
  VERB_TENSE: 'Thì động từ',
  TASK_CONSTRAINTS: 'Ràng buộc nhiệm vụ',
  READING_COMPREHENSION: 'Đọc hiểu',
  INFO_MATCHING: 'Nối thông tin',
  PARAGRAPH_MATCHING: 'Nối thông tin',
  PART_5: 'TOEIC Part 5 (Hoàn thành câu)',
  TOEIC_PART_5: 'TOEIC Part 5 (Hoàn thành câu)',
  TOEIC_EXAM: 'Đề thi TOEIC',
}

export const READING_SKILL_LABELS_EN: Record<string, string> = {
  MAIN_IDEA: 'Main Idea',
  PURPOSE: 'Author Purpose',
  DETAIL_INFORMATION: 'Detail Information',
  SPECIFIC_INFORMATION: 'Specific Information',
  SPECIFIC_DETAIL: 'Specific Detail',
  SUMMARY: 'Summary',
  TITLE_SELECTION: 'Title Selection',
  INFERENCE: 'Inference',
  IMPLIED_INFORMATION: 'Implied Information',
  REFERENCE: 'Reference',
  VOCABULARY_IN_CONTEXT: 'Vocabulary in Context',
  PARAPHRASE: 'Paraphrase',
  AUTHOR_ATTITUDE: 'Author Attitude',
  CAUSE_AND_EFFECT: 'Cause & Effect',
  SENTENCE_INSERTION: 'Sentence Insertion',
  SENTENCE_COMPLETION: 'Sentence Completion',
  SENTENCE_ORDERING: 'Sentence Ordering',
  PARAGRAPH_ORDERING: 'Paragraph Ordering',
  TEXT_COMPLETION: 'Text Completion',
  TRUE_FALSE_NOT_GIVEN: 'True / False / Not Given',
  MATCHING_INFORMATION: 'Matching Information',
  MATCHING_HEADINGS: 'Matching Headings',
  MATCHING_PEOPLE: 'Matching People',
  PARTS_OF_SPEECH: 'Parts of Speech',
  VERB_TENSE: 'Verb Tense',
  TASK_CONSTRAINTS: 'Task Constraints',
  READING_COMPREHENSION: 'Reading Comprehension',
  INFO_MATCHING: 'Information Matching',
  PARAGRAPH_MATCHING: 'Information Matching',
  PART_5: 'TOEIC Part 5 (Incomplete Sentences)',
  TOEIC_PART_5: 'TOEIC Part 5 (Incomplete Sentences)',
  TOEIC_EXAM: 'TOEIC Exam',
}

export const READING_TYPE_LABELS: Record<ReadingType, string> = {
  PART_6: 'TOEIC Part 6',
  PART_7: 'TOEIC Part 7',
  REAL_WORLD_TASK: 'Nhiệm vụ thực tế',
  INFO_MATCHING: 'Nối thông tin',
}

export const READING_TYPE_LABELS_EN: Record<ReadingType, string> = {
  PART_6: 'TOEIC Part 6',
  PART_7: 'TOEIC Part 7',
  REAL_WORLD_TASK: 'Real-World Task',
  INFO_MATCHING: 'Information Matching',
}

export function formatReadingSkillLabel(exerciseType?: string, isVi = true): string {
  if (!exerciseType) return isVi ? 'Câu hỏi đọc hiểu' : 'Reading Question'
  const normalized = exerciseType.trim().toUpperCase().replace(/[\s-]+/g, '_')
  const dict = isVi ? READING_SKILL_LABELS : READING_SKILL_LABELS_EN
  if (dict[normalized]) {
    return dict[normalized]
  }
  return exerciseType
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/^\w/, (char) => char.toUpperCase())
}

export function formatReadingTypeLabel(readingType?: string, isVi = true): string {
  if (!readingType) return 'Reading'
  const canonical = normalizeReadingTypeAlias(readingType)
  const dict = isVi ? READING_TYPE_LABELS : READING_TYPE_LABELS_EN
  if (canonical && canonical in dict) {
    return dict[canonical]
  }
  return readingType.replace(/_/g, ' ')
}

export function resolveReadingPassageQuestionCount(
  passage?: Pick<ReadingPassage, 'question_count' | 'questions'> | null,
): number {
  if (typeof passage?.question_count === 'number') {
    return passage.question_count
  }
  if (Array.isArray(passage?.questions)) {
    return passage.questions.length
  }
  return 4
}

export const READING_TYPE_VALUES: readonly ReadingType[] = [
  'PART_6',
  'PART_7',
  'REAL_WORLD_TASK',
  'INFO_MATCHING',
]

export function normalizeReadingTypeAlias(value: string | null | undefined): ReadingType | null {
  if (!value) return null
  const normalized = value.trim().toUpperCase().replace(/[\s-]+/g, '_')
  const stripped = normalized.replace(/^(?:TOEIC|READING)_/, '')
  const canonical = stripped === 'PARAGRAPH_MATCHING' ? 'INFO_MATCHING' : stripped
  return READING_TYPE_VALUES.includes(canonical as ReadingType)
    ? (canonical as ReadingType)
    : null
}

export function isValidReadingType(value: string | null | undefined): value is ReadingType {
  return Boolean(value && READING_TYPE_VALUES.includes(value as ReadingType))
}

export function resolveReadingTabFromSearch(search: {
  get: (key: string) => string | null
}): ReadingType {
  const candidates = [
    search.get('tab'),
    search.get('reading_type'),
    search.get('exercise_type'),
  ]
  for (const candidate of candidates) {
    const resolved = normalizeReadingTypeAlias(candidate)
    if (resolved) return resolved
  }
  return 'PART_7'
}

export function resolveReviewQuestionResolution(
  question: ReadingQuestion | undefined,
  questionIndex: number,
  result: Pick<ReadingAttemptResultEnhanced, 'answers' | 'wrong_answers'>,
) {
  if (!question) {
    return {
      userAnswer: '',
      correctAnswer: '',
      isCorrect: true,
      explanationVi: undefined as string | undefined,
      explanationEn: undefined as string | undefined,
    }
  }
  const qId = String(question._id || question.id || '')
  const qNumber = question.question_number || questionIndex + 1
  const matchedAnswer = result.answers?.find(
    (ans) => qId && String(ans.question_id) === qId,
  )
  const matchedWrong = result.wrong_answers?.find(
    (w) => w.question_number === qNumber,
  )

  const userAnswer =
    matchedAnswer?.user_answer ?? matchedWrong?.user_answer ?? ''
  const correctAnswer =
    matchedAnswer?.correct_answer ||
    matchedWrong?.correct_answer ||
    question.correct_answer ||
    question.question_data?.correct_answer ||
    ''
  const isCorrect =
    matchedAnswer?.is_correct !== undefined
      ? matchedAnswer.is_correct
      : !matchedWrong && (Boolean(correctAnswer) ? userAnswer === correctAnswer : true)
  const explanationVi =
    question.explanation_vi ||
    matchedWrong?.explanation_vi ||
    matchedWrong?.why_correct ||
    question.explanation ||
    matchedWrong?.explanation ||
    question.question_data?.explanation
  const explanationEn =
    question.explanation ||
    matchedWrong?.explanation ||
    matchedWrong?.why_correct ||
    question.question_data?.explanation ||
    question.explanation_vi ||
    matchedWrong?.explanation_vi

  return {
    userAnswer,
    correctAnswer,
    isCorrect,
    explanationVi,
    explanationEn,
  }
}

export function parseMultiDocumentSections(
  content: string,
): ParsedMultiDocument | null {
  if (!content) return null
  const lines = content.split(/\r?\n/)
  const introLines: string[] = []
  const sections: Array<{ label: string; title: string; bodyLines: string[] }> = []
  let activeSection: { label: string; title: string; bodyLines: string[] } | null = null

  for (const line of lines) {
    const trimmed = line.trim()
    const match = /^(DOCUMENT\s+\d+)\s*(?:[—–:\-]\s*(.*))?$/i.exec(trimmed)
    if (match) {
      activeSection = {
        label: match[1].toUpperCase(),
        title: (match[2] || '').trim(),
        bodyLines: [],
      }
      sections.push(activeSection)
    } else if (activeSection) {
      activeSection.bodyLines.push(line)
    } else {
      introLines.push(line)
    }
  }

  if (sections.length < 2) return null

  return {
    intro: introLines.join('\n').trim(),
    sections: sections.map((section) => ({
      label: section.label,
      title: section.title,
      body: section.bodyLines.join('\n').trim(),
    })),
  }
}
