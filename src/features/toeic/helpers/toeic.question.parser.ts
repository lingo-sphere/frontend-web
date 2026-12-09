// Bộ phân tích và chuẩn hóa danh sách câu hỏi từ dữ liệu đề thi TOEIC sang định dạng hiển thị.

import type { BackendToeicExam } from '@/features/toeic/services/exam.service'
import type { ToeicQuestion } from '@/features/toeic/types/toeic'
import { resolveMediaUrl } from '@/utils/media.utils'

const READ_ALOUD_SPEAKING_RE =
  /^\[?\s*read a text aloud\b|\bread the following\b[^.\n]{0,80}\baloud\b/i

function inferExamWritingMinWords(prompt: string, explicitMin?: unknown): number {
  const num = Number(explicitMin)
  if (Number.isFinite(num) && num > 0) return Math.round(num)
  const text = (prompt || '').trim()
  if (/^\[?\s*write a sentence based on a picture\b|\bwrite one complete sentence\b/i.test(text)) {
    return 5
  }
  const match = text.match(
    /(?:at least|minimum(?:\s+of)?|no fewer than|tối thiểu)\s+(\d{2,3})\s*(?:words|từ)|(\d{2,3})\s*[-–]\s*\d{2,3}\s*(?:words|từ)/i,
  )
  const parsed = Number(match?.[1] || match?.[2] || 0)
  if (Number.isFinite(parsed) && parsed >= 5 && parsed <= 600) return parsed
  if (/\b(write\s+an?\s+(email|e-mail|letter|reply|response)|respond\s+to\s+(the\s+|this\s+|a\s+)?(email|written\s+request|internal\s+request))\b/i.test(text)) {
    return 80
  }
  return 100
}

function inferExamSpeakingTimings(
  prompt: string,
  explicitPrep?: unknown,
  explicitResp?: unknown,
): { prepTimeSeconds: number; responseTimeSeconds: number } {
  const text = (prompt || '').trim()
  const prepNum = Number(explicitPrep)
  const respNum = Number(explicitResp)
  const prepMatch = text.match(/(\d{1,3})\s*seconds?\s+to\s+prepare/i)
  const respMatch = text.match(
    /(\d{1,3})\s*seconds?\s+to\s+(?:speak|read|respond)|respond\s+in\s+(\d{1,3})\s*seconds?/i,
  )
  const parsedPrep = prepMatch ? Number(prepMatch[1]) : undefined
  const parsedResp = respMatch ? Number(respMatch[1] || respMatch[2]) : undefined
  const responseTimeSeconds =
    Number.isFinite(respNum) && respNum > 0
      ? Math.round(respNum)
      : parsedResp && Number.isFinite(parsedResp) && parsedResp > 0
        ? parsedResp
        : 45
  const prepTimeSeconds =
    Number.isFinite(prepNum) && prepNum > 0
      ? Math.round(prepNum)
      : parsedPrep && Number.isFinite(parsedPrep) && parsedPrep > 0
        ? parsedPrep
        : responseTimeSeconds <= 30
          ? 3
          : 45
  return { prepTimeSeconds, responseTimeSeconds }
}

export function parseQuestionsFromExamData(examData: BackendToeicExam, parts: number[]): ToeicQuestion[] {
  if (examData.questions && Array.isArray(examData.questions) && examData.questions.length > 0) {
    const questions: ToeicQuestion[] = []
    let qIndex = 1

    examData.questions.forEach((rawQ, idx) => {
      const q = rawQ as Record<string, unknown>
      const rawPart = q.part_number
      const isPartNumeric = typeof rawPart === 'number' || (typeof rawPart === 'string' && /^\d+$/.test(rawPart))
      const numericPartVal = isPartNumeric ? Number(rawPart) : undefined
      const hasGenuinePart =
        numericPartVal !== undefined &&
        numericPartVal >= 1 &&
        numericPartVal <= 7

      const rawOptions = Array.isArray(q.options) ? q.options : []
      const areAllOptionsEmpty =
        rawOptions.length === 0 ||
        rawOptions.every((opt: unknown) => {
          if (typeof opt === 'string') return !opt.trim()
          if (typeof opt === 'object' && opt !== null) {
            const o = opt as Record<string, unknown>
            return !String(o.text || o.textEn || '').trim()
          }
          return true
        })

      const qText = String(q.question_text || '')
      const isWritingPrompt = /write\s+an?\s+(email|essay|letter|paragraph)|at\s+least\s+\d+\s+words/i.test(qText)
      const isSpeakingPrompt = /describe\s+a\s+time|speak\s+about|pronounce|recording/i.test(qText)

      const isWriting =
        q.question_type === 'WRITING' ||
        q.skill_type === 'WRITING' ||
        String(rawPart).toLowerCase().includes('writ') ||
        (areAllOptionsEmpty && isWritingPrompt)

      const isSpeaking =
        !isWriting &&
        (q.question_type === 'SPEAKING' ||
          q.skill_type === 'SPEAKING' ||
          String(rawPart).toLowerCase().includes('speak') ||
          (areAllOptionsEmpty && isSpeakingPrompt))

      const shouldInclude =
        parts.length === 0 ||
        parts.length >= 7 ||
        (isSpeaking && parts.includes(8)) ||
        (isWriting && parts.includes(9)) ||
        (!isWriting && !isSpeaking && (!hasGenuinePart || (numericPartVal !== undefined && parts.includes(numericPartVal))))

      if (shouldInclude) {
        const optionKeys = ['A', 'B', 'C', 'D']
        const mappedOptions = isWriting || isSpeaking
          ? []
          : rawOptions
              .map((opt: unknown, optIdx: number) => {
                if (typeof opt === 'string') {
                  return { key: optionKeys[optIdx] || String.fromCharCode(65 + optIdx), textEn: opt }
                }
                if (typeof opt === 'object' && opt !== null) {
                  const o = opt as Record<string, unknown>
                  return {
                    key: String(o.key || optionKeys[optIdx] || 'A'),
                    textEn: String(o.text || o.textEn || ''),
                  }
                }
                return { key: optionKeys[optIdx] || 'A', textEn: String(opt) }
              })
              .filter((opt) => Boolean(opt.textEn.trim()))

        const questionOwnAudio = String(q.audio_url || q.media_url || '').trim()
        const rawSkillType = String(q.skill_type || '').trim().toUpperCase()

        const finalSkillType: 'LISTENING' | 'READING' | 'SPEAKING' | 'WRITING' = isWriting
          ? 'WRITING'
          : isSpeaking
            ? 'SPEAKING'
            : rawSkillType === 'READING'
              ? 'READING'
              : rawSkillType === 'LISTENING'
                ? 'LISTENING'
                : hasGenuinePart && numericPartVal !== undefined
                  ? numericPartVal <= 4
                    ? 'LISTENING'
                    : 'READING'
                  : questionOwnAudio
                    ? 'LISTENING'
                    : 'READING'

        const hideReadAloudSampleAudio =
          finalSkillType === 'SPEAKING' && READ_ALOUD_SPEAKING_RE.test(qText)
        const rawAudio =
          finalSkillType === 'LISTENING'
            ? questionOwnAudio || examData.audio_full_url || examData.audio_url
            : finalSkillType === 'READING' || hideReadAloudSampleAudio
              ? undefined
              : questionOwnAudio || undefined
        const rawImage = (q.image_url || '') as string
        const audioUrl = rawAudio ? resolveMediaUrl(rawAudio) : undefined
        const imageUrl = rawImage ? resolveMediaUrl(rawImage) : ''

        const finalQuestionType = isWriting
          ? 'WRITING'
          : isSpeaking
            ? 'SPEAKING'
            : 'MULTIPLE_CHOICE'

        const speakingTimings = isSpeaking
          ? inferExamSpeakingTimings(
              qText,
              q.prep_time_seconds ?? q.preparation_time_seconds,
              q.response_time_seconds,
            )
          : undefined

        questions.push({
          id: String(q.id || `q-${idx + 1}`),
          examId: examData._id,
          partId: hasGenuinePart && numericPartVal ? `part-${numericPartVal}` : `skill-${finalSkillType.toLowerCase()}`,
          partNumber: isWriting ? 'writing' : isSpeaking ? 'speaking' : hasGenuinePart && numericPartVal ? numericPartVal : undefined,
          questionNumber: Number(q.question_number) || qIndex,
          questionType: finalQuestionType,
          questionTextEn: qText || `Question ${qIndex}`,
          options: mappedOptions,
          correctOption:
            typeof q.correct_answer === 'string' && q.correct_answer.trim()
              ? q.correct_answer.trim().toUpperCase()
              : typeof q.correct_option === 'string' && q.correct_option.trim()
                ? q.correct_option.trim().toUpperCase()
                : '',
          explanationEn: typeof q.explanation === 'string' ? q.explanation : undefined,
          imageMediaId: imageUrl || undefined,
          audioMediaId: audioUrl || undefined,
          hasImage: Boolean(imageUrl),
          hasAudio: Boolean(audioUrl),
          difficultyLevel: (q.difficulty_level as 'EASY' | 'MEDIUM' | 'HARD') || 'MEDIUM',
          skillType: finalSkillType,
          hasPassage: !isWriting && !isSpeaking && hasGenuinePart && numericPartVal !== undefined && numericPartVal >= 6,
          status: 'PUBLISHED',
          minWords: isWriting ? inferExamWritingMinWords(qText, q.min_words) : undefined,
          prepTimeSeconds: speakingTimings?.prepTimeSeconds,
          responseTimeSeconds: speakingTimings?.responseTimeSeconds,
        })
        qIndex++
      }
    })

    if (questions.length > 0) {
      return questions
    }
  }

  if (examData.parts && Array.isArray(examData.parts)) {
    const questions: ToeicQuestion[] = []
    examData.parts.forEach((p) => {
      if (parts.includes(p.part_number) || parts.length === 0) {
        p.questions.forEach((q) => {
          questions.push({
            id: `p${p.part_number}-q${q.question_number}`,
            examId: examData._id,
            partId: `part-${p.part_number}`,
            partNumber: p.part_number,
            questionNumber: q.question_number,
            questionType: 'MULTIPLE_CHOICE',
            questionTextEn: q.question_text || `Question ${q.question_number}`,
            options: q.options.map((opt) => ({ key: opt.key, textEn: opt.text })),
            correctOption:
              typeof q.correct_answer === 'string' && q.correct_answer.trim()
                ? q.correct_answer.trim().toUpperCase()
                : '',
            explanationEn: q.explanation,
            imageMediaId: q.image_url ? resolveMediaUrl(q.image_url) : undefined,
            audioMediaId: p.part_number <= 4 && q.audio_url ? resolveMediaUrl(q.audio_url) : undefined,
            hasImage: Boolean(q.image_url),
            hasAudio: p.part_number <= 4 && Boolean(q.audio_url),
            difficultyLevel: 'MEDIUM',
            skillType: p.part_number <= 4 ? 'LISTENING' : 'READING',
            hasPassage: p.part_number >= 6,
            status: 'PUBLISHED',
          })
        })
      }
    })
    return questions
  }

  return []
}
