// Chuyển đổi câu hỏi và đáp án bài thi khóa học sang cấu trúc ToeicQuestion để tái sử dụng giao diện thi chuẩn.
import {
  getCorrectOptionIndex,
  type CourseTestQuestion,
} from '@/features/courses/types/test.runner.types'
import type { ToeicQuestion } from '@/features/toeic/types/toeic'
import { resolveMediaUrl } from '@/utils/media.utils'

function isAudioUrl(url?: string): boolean {
  if (!url) return false
  return Boolean(
    url.match(/\.(mp3|wav|ogg|m4a|aac)(\?.*)?$/i) ||
      url.includes('audio') ||
      url.includes('quiz-audio'),
  )
}

function inferPartNumber(question: CourseTestQuestion): number | undefined {
  if (
    typeof question.part_number === 'number' &&
    question.part_number >= 1 &&
    question.part_number <= 7
  ) {
    return question.part_number
  }

  const text = question.question_text || ''
  const partMatch = text.match(/\bpart\s*([1-7])\b/i)
  if (partMatch) {
    return Number(partMatch[1])
  }

  return undefined
}

function inferSkillType(
  question: CourseTestQuestion,
  partNumber: number | undefined,
  hasAudio: boolean,
): 'LISTENING' | 'READING' | 'SPEAKING' | 'WRITING' {
  const raw = String(question.skill_type || '').toUpperCase()
  if (
    raw === 'LISTENING' ||
    raw === 'READING' ||
    raw === 'SPEAKING' ||
    raw === 'WRITING'
  ) {
    return raw
  }

  if (partNumber !== undefined) {
    return partNumber <= 4 ? 'LISTENING' : 'READING'
  }

  if (hasAudio || /listening|phần nghe|nghe/i.test(question.question_text || '')) {
    return 'LISTENING'
  }

  return 'READING'
}

export function mapCourseQuestionsToToeic(
  questions: CourseTestQuestion[],
): ToeicQuestion[] {
  return questions.map((question, index) => {
    const options = question.options ?? []
    const correctIdx = getCorrectOptionIndex(question, options)
    const mediaIsAudio = Boolean(
      question.audio_url || isAudioUrl(question.media_url),
    )
    const rawAudio =
      question.audio_url || (mediaIsAudio ? question.media_url : undefined)
    const rawImage =
      question.image_url || (!mediaIsAudio ? question.media_url : undefined)
    const audioMediaId = rawAudio ? resolveMediaUrl(rawAudio) : undefined
    const imageMediaId = rawImage ? resolveMediaUrl(rawImage) : undefined
    const partNumber = inferPartNumber(question)
    const skillType = inferSkillType(question, partNumber, Boolean(audioMediaId))

    return {
      id: question._id || question.id || `course-q-${index + 1}`,
      partNumber,
      questionNumber: index + 1,
      questionType: 'MULTIPLE_CHOICE',
      questionTextEn: question.question_text,
      options: options.map((text, optIdx) => ({
        key: String.fromCharCode(65 + optIdx),
        textEn: text,
      })),
      correctOption:
        correctIdx >= 0 ? String.fromCharCode(65 + correctIdx) : '',
      explanationEn: question.explanation,
      skillType,
      audioMediaId,
      imageMediaId,
      hasAudio: Boolean(audioMediaId),
      hasImage: Boolean(imageMediaId),
    }
  })
}

export function mapSelectedAnswersToToeic(
  selectedAnswers: Record<number, number>,
): Record<number, string> {
  const mapped: Record<number, string> = {}
  for (const [indexKey, optIndex] of Object.entries(selectedAnswers)) {
    const numIndex = Number(indexKey)
    if (Number.isInteger(numIndex) && typeof optIndex === 'number' && optIndex >= 0) {
      mapped[numIndex + 1] = String.fromCharCode(65 + optIndex)
    }
  }
  return mapped
}
