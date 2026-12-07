// Bộ tính toán điểm số bài thi TOEIC, thống kê tỷ lệ đúng theo kỹ năng và ước lượng band điểm.

import type { ToeicQuestion } from '@/features/toeic/types/toeic'
import type { ExamResultMetrics } from '@/features/toeic/components/toeic.exam.result'
import type { AttemptAiFeedback } from '@/features/toeic/components/attempt.question.item'

export function calculateToeicSwScaledScore(rawPercentScore: number): number {
  if (!Number.isFinite(rawPercentScore)) return 0
  const clamped = Math.max(0, Math.min(100, rawPercentScore))
  return Math.min(200, Math.max(0, Math.round((clamped / 100) * 20) * 10))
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
  > = {}
): ExamResultMetrics {
  let correct = 0
  let listeningCorrect = 0
  let listeningTotal = 0
  let readingCorrect = 0
  let readingTotal = 0
  let speakingTotal = 0
  let speakingCompleted = 0
  let speakingGradedCount = 0
  let speakingAiFailedCount = 0
  let speakingRawPercentSum = 0
  let writingTotal = 0
  let writingCompleted = 0
  let writingGradedCount = 0
  let writingAiFailedCount = 0
  let writingRawPercentSum = 0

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
      const hasAiEvaluation = evalInfo && typeof evalInfo.ai_score === 'number'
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
      if (hasAiEvaluation) {
        writingGradedCount++
        writingRawPercentSum += Math.max(0, Math.min(100, evalInfo.ai_score || 0))
      } else if (wordCount > 0 && evalInfo?.ai_feedback?.evaluation_failed) {
        writingAiFailedCount++
      }
    } else if (isSpeaking) {
      speakingTotal++
      const studentResponse = (answers[q.questionNumber] || '').trim()
      const evalInfo = evaluatedAnswers[q.questionNumber]
      const hasAiEvaluation = evalInfo && typeof evalInfo.ai_score === 'number'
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
      if (hasAiEvaluation) {
        speakingGradedCount++
        speakingRawPercentSum += Math.max(0, Math.min(100, evalInfo.ai_score || 0))
      } else if (studentResponse.length > 0 && evalInfo?.ai_feedback?.evaluation_failed) {
        speakingAiFailedCount++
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

  const estimatedListening =
    listeningTotal > 0
      ? Math.min(495, Math.max(5, Math.round(((listeningCorrect / listeningTotal) * 495) / 5) * 5))
      : 0
  const estimatedReading =
    readingTotal > 0
      ? Math.min(495, Math.max(5, Math.round(((readingCorrect / readingTotal) * 495) / 5) * 5))
      : 0
  const estimatedTotal =
    estimatedListening > 0 || estimatedReading > 0
      ? estimatedListening + estimatedReading
      : Math.min(990, Math.max(10, Math.round(((percentage / 100) * 990) / 5) * 5))

  const estimatedSpeaking =
    speakingTotal > 0
      ? speakingCompleted > 0 && speakingGradedCount === 0 && speakingAiFailedCount > 0
        ? undefined
        : calculateToeicSwScaledScore(speakingRawPercentSum / speakingTotal)
      : undefined

  const estimatedWriting =
    writingTotal > 0
      ? writingCompleted > 0 && writingGradedCount === 0 && writingAiFailedCount > 0
        ? undefined
        : calculateToeicSwScaledScore(writingRawPercentSum / writingTotal)
      : undefined

  const swTotalScaled =
    estimatedSpeaking !== undefined || estimatedWriting !== undefined
      ? (estimatedSpeaking ?? 0) + (estimatedWriting ?? 0)
      : undefined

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
