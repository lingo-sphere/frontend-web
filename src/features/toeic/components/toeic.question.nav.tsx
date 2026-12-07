// Component giao diện React ToeicQuestionNav hiển thị danh sách điều hướng câu hỏi cho học viên.

import { useTranslation } from 'react-i18next'
import { Card, CardContent } from '@/components/card'
import { Progress } from '@/components/progress'
import { isToeicAnswerFilled } from '@/features/toeic/helpers/toeic.exam.stages'
import type { ToeicQuestion } from '@/features/toeic/types/toeic'

interface ToeicQuestionNavProps {
  questions: ToeicQuestion[]
  stageQuestionIndices?: number[]
  stageLabel?: string
  answers: Record<number, string>
  flagged: number[]
  currentIndex: number
  currentPart?: number | string
  partTiming?: { questions: number; description: string }
  onGoToQuestion: (index: number) => void
}

export function ToeicQuestionNav({
  questions,
  stageQuestionIndices,
  stageLabel,
  answers,
  flagged,
  currentIndex,
  currentPart,
  partTiming,
  onGoToQuestion,
}: ToeicQuestionNavProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'

  const stageQuestions =
    Array.isArray(stageQuestionIndices) && stageQuestionIndices.length > 0
      ? stageQuestionIndices
          .map((globalIndex) => ({ question: questions[globalIndex], globalIndex }))
          .filter((entry): entry is { question: ToeicQuestion; globalIndex: number } =>
            Boolean(entry.question)
          )
      : questions.map((question, globalIndex) => ({ question, globalIndex }))

  const stageTotal = stageQuestions.length
  const answeredInStage = stageQuestions.reduce(
    (acc, entry) => acc + (isToeicAnswerFilled(answers[entry.question.questionNumber]) ? 1 : 0),
    0
  )

  const totalQuestions = questions.length
  const totalAnswered = questions.reduce(
    (acc, q) => acc + (isToeicAnswerFilled(answers[q.questionNumber]) ? 1 : 0),
    0
  )
  const overallProgressPercent =
    totalQuestions > 0 ? Math.min(100, (totalAnswered / totalQuestions) * 100) : 0
  const stageProgressPercent =
    stageTotal > 0 ? Math.min(100, (answeredInStage / stageTotal) * 100) : 0

  return (
    <div className="space-y-4">
      <Card className="dashboard-card">
        <CardContent className="p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-semibold text-text-primary">
              {stageLabel
                ? isVietnamese
                  ? `Phần ${stageLabel} (${answeredInStage}/${stageTotal})`
                  : `${stageLabel} (${answeredInStage}/${stageTotal})`
                : isVietnamese
                  ? 'Câu hỏi'
                  : 'Questions'}
            </h3>
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {stageQuestions.map(({ question: q, globalIndex }) => {
              const isAnswered = isToeicAnswerFilled(answers[q.questionNumber])
              const isFlagged = flagged.includes(q.questionNumber)
              const isCurrent = globalIndex === currentIndex

              return (
                <button
                  type="button"
                  key={q.id}
                  onClick={() => onGoToQuestion(globalIndex)}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg text-[11px] font-medium tabular-nums transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-primary text-white'
                      : isFlagged
                        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                        : isAnswered
                          ? 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                          : 'bg-surface-subtle text-text-secondary hover:bg-surface-hover'
                  }`}
                >
                  {q.questionNumber}
                </button>
              )
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-3 text-[11px]">
            <div className="flex items-center gap-1">
              <div className="h-3 w-3 rounded bg-indigo-100 dark:bg-indigo-950/60" />
              <span>{isVietnamese ? 'Đã trả lời' : 'Answered'}</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="h-3 w-3 rounded bg-surface-subtle" />
              <span>{isVietnamese ? 'Chưa trả lời' : 'Unanswered'}</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="h-3 w-3 rounded bg-amber-100 dark:bg-amber-950/60" />
              <span>{isVietnamese ? 'Đánh dấu' : 'Flagged'}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="dashboard-card">
        <CardContent className="p-4">
          <h3 className="mb-3 text-[13px] font-semibold text-text-primary">
            {isVietnamese ? 'Tiến độ bài thi' : 'Exam Progress'}
          </h3>
          <div className="space-y-3">
            {stageLabel && stageTotal > 0 && stageTotal < totalQuestions && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-[12px]">
                  <span className="text-text-secondary">
                    {isVietnamese ? `Phần ${stageLabel}` : `${stageLabel} stage`}
                  </span>
                  <span className="font-semibold tabular-nums text-primary">
                    {answeredInStage}/{stageTotal}
                  </span>
                </div>
                <Progress value={stageProgressPercent} />
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex justify-between text-[12px]">
                <span className="text-text-secondary">
                  {isVietnamese ? 'Tổng tiến độ:' : 'Overall progress:'}
                </span>
                <span className="font-medium tabular-nums text-indigo-600 dark:text-indigo-400">
                  {totalAnswered}/{totalQuestions}
                </span>
              </div>
              <Progress value={overallProgressPercent} />
            </div>
          </div>
        </CardContent>
      </Card>

      {typeof currentPart === 'number' && partTiming && (
        <Card className="dashboard-card">
          <CardContent className="p-4">
            <h3 className="mb-3 text-[13px] font-semibold text-text-primary">Part {currentPart} Info</h3>
            <div className="space-y-2 text-[12px]">
              <div className="flex justify-between">
                <span className="text-text-secondary">{isVietnamese ? 'Số câu' : 'Questions'}</span>
                <span className="font-medium">{partTiming.questions || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">{isVietnamese ? 'Thời gian' : 'Time'}</span>
                <span className="font-medium">{partTiming.description}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
