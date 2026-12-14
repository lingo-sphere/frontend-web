// Hàm tiện ích xử lý hiển thị đáp án, giải thích, thống kê dạng bài và thang điểm cho màn hình kết quả Ngữ pháp.

import type {
  GrammarQuestionItem,
  GrammarSession,
  GrammarSessionResult,
} from '@/features/practice/types/grammar-practice'
import { extractGrammarOptionKey } from '@/features/practice/lib/grammar.helpers'
import { tUi } from '@/i18n/ui.text'

export interface GrammarScorePalette {
  stroke: string
  pillClass: string
  statusLabel: string
  statusSubtitle: string
}

export interface GrammarQuestionTypeStat {
  type: GrammarQuestionItem['question_type']
  label: string
  total: number
  correct: number
  percent: number
}

const QUESTION_TYPE_LABELS: Record<GrammarQuestionItem['question_type'], string> = {
  get MULTIPLE_CHOICE() { return tUi('Trắc nghiệm') },
  get FILL_BLANK() { return tUi('Điền vào chỗ trống') },
  get ORDERING() { return tUi('Sắp xếp câu') },
  get SHORT_ANSWER() { return tUi('Trả lời ngắn') },
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function getGrammarQuestionTypeLabel(
  type?: GrammarQuestionItem['question_type'],
): string {
  if (!type) return tUi('Ngữ pháp')
  return QUESTION_TYPE_LABELS[type] || tUi('Ngữ pháp')
}

export function getGrammarCefrBadgeClass(level?: string): string {
  const normalized = (level || '').trim().toUpperCase()
  if (normalized === 'A1' || normalized === 'A2') {
    return 'bg-emerald-600 text-white'
  }
  if (normalized === 'B1' || normalized === 'B2') {
    return 'bg-indigo-600 text-white'
  }
  return 'bg-violet-600 text-white'
}

export function resolveGrammarScorePalette(score: number): GrammarScorePalette {
  if (score >= 80) {
    return {
      stroke: '#10b981',
      pillClass:
        'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300',
      statusLabel: tUi('Đạt yêu cầu'),
      statusSubtitle: tUi('Nắm vững cấu trúc ngữ pháp của chủ đề này'),
    }
  }
  if (score >= 50) {
    return {
      stroke: '#f59e0b',
      pillClass:
        'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300',
      statusLabel: tUi('Khá tốt'),
      statusSubtitle: tUi('Nên rà soát kỹ các câu sai để củng cố quy tắc'),
    }
  }
  return {
    stroke: '#f43f5e',
    pillClass:
      'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300',
    statusLabel: tUi('Cần ôn thêm'),
    statusSubtitle: tUi('Xem kỹ giải thích từng câu và luyện lại chủ đề'),
  }
}

export function cleanGrammarExplanation(
  raw?: string,
  correctAnswer?: string,
): string {
  if (!raw) return ''
  let text = raw.trim()
  if (!text) return ''

  text = text
    .replace(
      /^(?:đáp án(?:\s+đúng)?|câu trả lời(?:\s+đúng)?|answer|correct\s+answer)\s*[:：\-]\s*/i,
      '',
    )
    .trim()

  if (correctAnswer) {
    const normalizedAnswer = correctAnswer.trim()
    const answerWithoutKey = normalizedAnswer
      .replace(/^[A-D]\s*[.):\-]\s*/i, '')
      .trim()
    const candidates = Array.from(
      new Set([normalizedAnswer, answerWithoutKey].filter(Boolean)),
    )

    for (const candidate of candidates) {
      const prefixPattern = new RegExp(
        `^${escapeRegExp(candidate)}(?:\\s*[.;:!?\\-–—]\\s*|\\s+$)`,
        'i',
      )
      if (prefixPattern.test(text)) {
        text = text.replace(prefixPattern, '').trim()
        break
      }
    }
  }

  return text
}

export function formatGrammarOptionAnswer(
  answer: string | undefined,
  question?: GrammarQuestionItem,
): string {
  const trimmed = (answer || '').trim()
  if (!trimmed) return tUi('(Bỏ qua)')

  if (question?.question_type === 'MULTIPLE_CHOICE' && question.options?.length) {
    if (/^[A-D]\.\s+/i.test(trimmed)) return trimmed
    const matched = question.options.find(
      (opt) => opt.key.trim().toUpperCase() === trimmed.toUpperCase(),
    )
    if (matched) {
      return `${matched.key}. ${matched.text}`
    }
  }

  return trimmed
}

export function extractInlineBlankFill(
  correctAnswer: string | undefined,
  question?: GrammarQuestionItem,
): string {
  const trimmed = (correctAnswer || '').trim()
  if (!trimmed) return ''

  if (question?.question_type === 'MULTIPLE_CHOICE' && question.options?.length) {
    const key = extractGrammarOptionKey(trimmed)
    if (key) {
      const matched = question.options.find(
        (opt) => opt.key.trim().toUpperCase() === key,
      )
      if (matched?.text) return matched.text.trim()
    }
    return trimmed.replace(/^[A-D]\s*[.):\-]\s*/i, '').trim()
  }

  return trimmed
}

export function tokenizeOrderingAnswer(answer: string, bank: string[]): string[] {
  const trimmed = answer.trim()
  if (!trimmed) return []
  if (!bank.length) return trimmed.split(/\s+/)

  const sortedBank = [...bank]
    .map((item, idx) => ({ item: item.trim(), idx }))
    .filter((entry) => entry.item.length > 0)
    .sort((a, b) => b.item.length - a.item.length)

  const usedIndices = new Set<number>()
  const result: string[] = []
  let cursor = trimmed

  while (cursor.length > 0) {
    let matched: { item: string; idx: number } | undefined
    for (const candidate of sortedBank) {
      if (usedIndices.has(candidate.idx)) continue
      if (
        cursor === candidate.item ||
        cursor.startsWith(`${candidate.item} `)
      ) {
        matched = candidate
        break
      }
    }

    if (matched) {
      usedIndices.add(matched.idx)
      result.push(matched.item)
      cursor = cursor.slice(matched.item.length).trimStart()
    } else {
      const spaceIdx = cursor.indexOf(' ')
      if (spaceIdx === -1) {
        result.push(cursor)
        break
      }
      result.push(cursor.slice(0, spaceIdx))
      cursor = cursor.slice(spaceIdx + 1).trimStart()
    }
  }

  return result
}

export function formatGrammarDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds || 0))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function formatAvgTimePerQuestion(
  totalSeconds: number,
  totalQuestions: number,
): string {
  if (!totalQuestions || totalQuestions <= 0) return '—'
  const avg = Math.max(0, Math.round((totalSeconds || 0) / totalQuestions))
  if (avg >= 60) {
    const mins = Math.floor(avg / 60)
    const secs = avg % 60
    return tUi('~{{v0}}p {{v1}}s / câu', { v0: mins, v1: String(secs).padStart(2, '0') })
  }
  return tUi('~{{v0}} giây / câu', { v0: avg })
}

export function computeQuestionTypeStats(
  session: GrammarSession,
  result: GrammarSessionResult,
): GrammarQuestionTypeStat[] {
  const buckets = new Map<
    GrammarQuestionItem['question_type'],
    { total: number; correct: number }
  >()

  for (const detail of result.details) {
    const question = session.questions[detail.question_index]
    const qType = question?.question_type
    if (!qType) continue
    const current = buckets.get(qType) || { total: 0, correct: 0 }
    current.total += 1
    if (detail.is_correct) current.correct += 1
    buckets.set(qType, current)
  }

  return Array.from(buckets.entries()).map(([type, stat]) => ({
    type,
    label: getGrammarQuestionTypeLabel(type),
    total: stat.total,
    correct: stat.correct,
    percent: stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0,
  }))
}
