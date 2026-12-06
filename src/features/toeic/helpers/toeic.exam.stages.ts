// Phân loại và xây dựng lộ trình 1 chiều chuẩn ETS TOEIC (Listening -> Reading -> Speaking -> Writing).

import type { ToeicQuestion } from '@/features/toeic/types/toeic'

export type ToeicExamStageKey = 'LISTENING' | 'READING' | 'SPEAKING' | 'WRITING'

export interface ToeicExamStage {
  key: ToeicExamStageKey
  order: number
  labelVi: string
  labelEn: string
  subtitleVi: string
  subtitleEn: string
  tipsVi: string[]
  tipsEn: string[]
  questionIndices: number[]
  firstIndex: number
  lastIndex: number
}

export const TOEIC_EXAM_STAGE_SEQUENCE: readonly ToeicExamStageKey[] = [
  'LISTENING',
  'READING',
  'SPEAKING',
  'WRITING',
] as const

const STAGE_SORT_RANK: Record<ToeicExamStageKey, number> = {
  LISTENING: 0,
  READING: 1,
  SPEAKING: 2,
  WRITING: 3,
}

interface StageMetadata {
  labelVi: string
  labelEn: string
  subtitleVi: string
  subtitleEn: string
  tipsVi: string[]
  tipsEn: string[]
}

const STAGE_METADATA: Record<ToeicExamStageKey, StageMetadata> = {
  LISTENING: {
    labelVi: 'Listening',
    labelEn: 'Listening',
    subtitleVi: 'Kỹ năng Nghe hiểu (Parts 1–4)',
    subtitleEn: 'Listening Comprehension (Parts 1–4)',
    tipsVi: [
      'Bạn có thể phát lại audio của từng câu hỏi trong thời gian làm phần Listening.',
      'Hãy đánh dấu (cờ) các câu chưa chắc chắn để rà soát nhanh trước khi chuyển phần.',
      'Lưu ý khóa 1 chiều: sau khi chuyển sang phần tiếp theo, bạn không thể quay lại sửa phần Listening.',
    ],
    tipsEn: [
      'Audio replay is allowed for each question while you remain in the Listening section.',
      'Flag uncertain items to review quickly before moving to the next section.',
      'One-way stage lock: once you advance, you cannot return to modify Listening answers.',
    ],
  },
  READING: {
    labelVi: 'Reading',
    labelEn: 'Reading',
    subtitleVi: 'Kỹ năng Đọc hiểu (Parts 5–7)',
    subtitleEn: 'Reading Comprehension (Parts 5–7)',
    tipsVi: [
      'Phân bổ thời gian hợp lý giữa câu hỏi ngữ pháp ngắn và các đoạn đọc hiểu dài.',
      'Bạn có thể di chuyển tự do giữa mọi câu hỏi trong phần Reading trước khi chuyển bước.',
      'Lưu ý khóa 1 chiều: sau khi rời phần Reading, đáp án sẽ được khóa theo chuẩn thi ETS.',
    ],
    tipsEn: [
      'Pace yourself across short grammar items and longer reading passages.',
      'You may move freely across all questions within Reading before advancing.',
      'One-way stage lock: once you leave Reading, your answers are locked per ETS rules.',
    ],
  },
  SPEAKING: {
    labelVi: 'Speaking',
    labelEn: 'Speaking',
    subtitleVi: 'Kỹ năng Nói (Ghi âm trực tiếp)',
    subtitleEn: 'Speaking Section (Live Recording)',
    tipsVi: [
      'Mỗi câu có đồng hồ đếm ngược thời gian chuẩn bị và thời gian trả lời riêng theo chuẩn ETS.',
      'Bạn có thể bấm "Bắt đầu nói ngay" để bỏ qua thời gian chuẩn bị, hoặc nghe lại và "Thu âm lại" nếu cần.',
      'Đảm bảo micro đã được cấp quyền; phần Speaking sẽ được khóa một chiều sau khi chuyển bước.',
    ],
    tipsEn: [
      'Each prompt has dedicated ETS preparation and response countdown timers.',
      'Click "Start Speaking Now" to skip prep, and replay or "Re-record" your response if needed.',
      'Ensure microphone access is enabled; Speaking locks one-way once you advance.',
    ],
  },
  WRITING: {
    labelVi: 'Writing',
    labelEn: 'Writing',
    subtitleVi: 'Kỹ năng Viết luận',
    subtitleEn: 'Writing Section (Essay & Response)',
    tipsVi: [
      'Đọc kỹ đề bài, triển khai bố cục rõ ràng và đảm bảo đạt tối thiểu số từ yêu cầu.',
      'Bài viết được đồng bộ tự động và chấm điểm chi tiết bằng AI sau khi bạn nộp bài.',
      'Kiểm tra kỹ ngữ pháp và chính tả trước khi nhấn "Nộp bài thi" để hoàn tất.',
    ],
    tipsEn: [
      'Read each prompt carefully, organize your response clearly, and meet the minimum word count.',
      'Your essays sync automatically and are evaluated in detail by AI after submission.',
      'Proofread grammar and spelling before clicking "Submit Exam" to finish.',
    ],
  },
}

export function isToeicAnswerFilled(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0
}

export function classifyQuestionStage(q: ToeicQuestion): ToeicExamStageKey {
  const partStr = String(q.partNumber ?? '').toLowerCase()
  const numericPart =
    typeof q.partNumber === 'number'
      ? q.partNumber
      : typeof q.partNumber === 'string' && /^\d+$/.test(q.partNumber.trim())
        ? Number(q.partNumber.trim())
        : Number.NaN

  if (
    q.questionType === 'SPEAKING' ||
    q.skillType === 'SPEAKING' ||
    numericPart === 8 ||
    partStr.includes('speak')
  ) {
    return 'SPEAKING'
  }

  if (
    q.questionType === 'WRITING' ||
    q.questionType === 'ESSAY' ||
    q.skillType === 'WRITING' ||
    numericPart === 9 ||
    partStr.includes('writ')
  ) {
    return 'WRITING'
  }

  if (
    q.skillType === 'LISTENING' ||
    (typeof q.partNumber === 'number' && q.partNumber >= 1 && q.partNumber <= 4) ||
    (!Number.isNaN(numericPart) && numericPart >= 1 && numericPart <= 4)
  ) {
    return 'LISTENING'
  }

  return 'READING'
}

export function sortQuestionsByStageOrder(questions: ToeicQuestion[]): ToeicQuestion[] {
  return questions
    .map((question, originalIndex) => ({
      question,
      originalIndex,
      stageRank: STAGE_SORT_RANK[classifyQuestionStage(question)],
    }))
    .sort((a, b) => {
      if (a.stageRank !== b.stageRank) return a.stageRank - b.stageRank
      if (a.question.questionNumber !== b.question.questionNumber) {
        return a.question.questionNumber - b.question.questionNumber
      }
      return a.originalIndex - b.originalIndex
    })
    .map((entry) => entry.question)
}

export function buildToeicExamStages(questions: ToeicQuestion[]): ToeicExamStage[] {
  const buckets: Record<ToeicExamStageKey, number[]> = {
    LISTENING: [],
    READING: [],
    SPEAKING: [],
    WRITING: [],
  }

  questions.forEach((question, index) => {
    const stageKey = classifyQuestionStage(question)
    buckets[stageKey].push(index)
  })

  const stages: ToeicExamStage[] = []
  TOEIC_EXAM_STAGE_SEQUENCE.forEach((key) => {
    const indices = buckets[key]
    if (indices.length === 0) return

    const meta = STAGE_METADATA[key]
    stages.push({
      key,
      order: stages.length + 1,
      labelVi: meta.labelVi,
      labelEn: meta.labelEn,
      subtitleVi: meta.subtitleVi,
      subtitleEn: meta.subtitleEn,
      tipsVi: meta.tipsVi,
      tipsEn: meta.tipsEn,
      questionIndices: indices,
      firstIndex: indices[0],
      lastIndex: indices[indices.length - 1],
    })
  })

  return stages
}

export function countAnsweredInStage(
  stage: ToeicExamStage,
  questions: ToeicQuestion[],
  answers: Record<number, string>
): number {
  let count = 0
  for (const idx of stage.questionIndices) {
    const question = questions[idx]
    if (question && isToeicAnswerFilled(answers[question.questionNumber])) {
      count++
    }
  }
  return count
}

export function resolveInitialStageIndex(
  stages: ToeicExamStage[],
  questions: ToeicQuestion[],
  restoredAnswers: Record<number, string>
): number {
  if (stages.length === 0) return 0

  for (let stageIdx = stages.length - 1; stageIdx >= 0; stageIdx--) {
    const stage = stages[stageIdx]
    const hasAnswerInStage = stage.questionIndices.some((qIdx) => {
      const q = questions[qIdx]
      return Boolean(q && isToeicAnswerFilled(restoredAnswers[q.questionNumber]))
    })
    if (hasAnswerInStage) {
      return stageIdx
    }
  }

  return 0
}
