// Bộ tính toán điểm số bài thi TOEIC, thống kê tỷ lệ đúng theo kỹ năng và ước lượng band điểm.

import type { ToeicQuestion } from '@/features/toeic/types/toeic'
import type { ExamResultMetrics } from '@/features/toeic/components/toeic.exam.result'
import type { AttemptAiFeedback } from '@/features/toeic/components/attempt.question.item'

export interface BackendToeicScores {
  total?: number
  listening?: number
  reading?: number
  speaking?: number
  writing?: number
  swTotal?: number
}

export function calculateToeicExamResults(
  allQuestions: ToeicQuestion[],
  answers: Record<number, string>,
  evaluatedAnswers: Record<
    number,
    {
      whisper_transcript?: string
      ai_score?: number
      ai_feedback?: AttemptAiFeedback
      is_correct?: boolean
    }
  > = {},
  scores?: BackendToeicScores,
): ExamResultMetrics {
  let correct = 0
  let listeningCorrect = 0
  let listeningTotal = 0
  let readingCorrect = 0
  let readingTotal = 0
  let speakingTotal = 0
  let speakingCompleted = 0
  let writingTotal = 0
  let writingCompleted = 0

  const partStats: Record<string, { correct: number; total: number }> = {}

  allQuestions.forEach((q) => {
    const isWriting =
      q.questionType === 'WRITING' ||
      q.skillType === 'WRITING' ||
      String(q.partNumber).toLowerCase().includes('writ')
    const isSpeaking =
      !isWriting &&
      (q.questionType === 'SPEAKING' ||
        q.skillType === 'SPEAKING' ||
        String(q.partNumber).toLowerCase().includes('speak'))

    const hasGenuinePart =
      typeof q.partNumber === 'number' &&
      q.partNumber >= 1 &&
      q.partNumber <= 7

    const partKey: string = isWriting
      ? 'writing'
      : isSpeaking
        ? 'speaking'
        : hasGenuinePart
          ? String(q.partNumber)
          : q.skillType === 'LISTENING'
            ? 'listening'
            : 'reading'

    if (!partStats[partKey]) {
      partStats[partKey] = { correct: 0, total: 0 }
    }
    partStats[partKey].total++

    if (isWriting) {
      writingTotal++
      const studentText = (answers[q.questionNumber] || '').trim()
      const wordCount = studentText.split(/\s+/).filter(Boolean).length
      const evalInfo = evaluatedAnswers[q.questionNumber]
      const isPass = evalInfo
        ? (evalInfo.is_correct ?? (typeof evalInfo.ai_score === 'number' && evalInfo.ai_score >= 50))
        : false

      if (wordCount > 0) {
        writingCompleted++
      }
      if (isPass) {
        correct++
        partStats[partKey].correct++
      }
    } else if (isSpeaking) {
      speakingTotal++
      const studentResponse = (answers[q.questionNumber] || '').trim()
      const evalInfo = evaluatedAnswers[q.questionNumber]
      const isPass = evalInfo
        ? (evalInfo.is_correct ?? (typeof evalInfo.ai_score === 'number' && evalInfo.ai_score >= 50))
        : false

      if (studentResponse.length > 0) {
        speakingCompleted++
      }
      if (isPass) {
        correct++
        partStats[partKey].correct++
      }
    } else {
      if (q.skillType === 'LISTENING') {
        listeningTotal++
      } else if (q.skillType === 'READING') {
        readingTotal++
      }

      const isCorrect = answers[q.questionNumber] === q.correctOption
      if (isCorrect) {
        correct++
        partStats[partKey].correct++
        if (q.skillType === 'LISTENING') {
          listeningCorrect++
        } else if (q.skillType === 'READING') {
          readingCorrect++
        }
      }
    }
  })

  const total = allQuestions.length || 1
  const percentage = Math.round((correct / total) * 100)

  // Conversion belongs to the backend shared by placement and course exams.
  const estimatedListening = scores?.listening ?? 0
  const estimatedReading = scores?.reading ?? 0
  const estimatedTotal = scores?.total ?? 0
  const estimatedSpeaking = scores?.speaking
  const estimatedWriting = scores?.writing
  const swTotalScaled = scores?.swTotal

  return {
    correct,
    total,
    percentage,
    listeningCorrect,
    listeningTotal,
    readingCorrect,
    readingTotal,
    estimatedListening,
    estimatedReading,
    estimatedTotal,
    partStats,
    speakingTotal,
    speakingCompleted,
    estimatedSpeaking,
    writingTotal,
    writingCompleted,
    estimatedWriting,
    swTotalScaled,
  }
}
