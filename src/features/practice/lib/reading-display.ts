// Tiện ích định dạng nhãn kỹ năng đọc hiểu, nhãn dạng bài và tách khối đa tài liệu Part 7.

import type { ReadingType } from '@/features/practice/types/reading'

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
}

export const READING_TYPE_LABELS: Record<ReadingType, string> = {
  PART_6: 'TOEIC Part 6',
  PART_7: 'TOEIC Part 7',
  REAL_WORLD_TASK: 'Nhiệm vụ thực tế',
  INFO_MATCHING: 'Nối thông tin',
}

export function formatReadingSkillLabel(exerciseType?: string): string {
  if (!exerciseType) return 'Câu hỏi đọc hiểu'
  if (READING_SKILL_LABELS[exerciseType]) {
    return READING_SKILL_LABELS[exerciseType]
  }
  return exerciseType
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/^\w/, (char) => char.toUpperCase())
}

export function formatReadingTypeLabel(readingType?: string): string {
  if (!readingType) return 'Reading'
  if (readingType in READING_TYPE_LABELS) {
    return READING_TYPE_LABELS[readingType as ReadingType]
  }
  return readingType.replace(/_/g, ' ')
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
