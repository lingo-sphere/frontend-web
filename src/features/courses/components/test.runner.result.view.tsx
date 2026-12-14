// Giao diện hiển thị kết quả kiểm tra khóa học, thống kê đúng sai và phân tích chi tiết.

'use client'

import { useState } from 'react'
import { MessageSquareQuote, PenTool, Volume2 } from 'lucide-react'
import type { Course } from '@/types/api.types'
import type { SpeakingSubmissionResponse } from '@/features/courses/services/course.service'
import type {
  WrongQuestionItem,
  AiExplanationsData,
} from '@/features/courses/types/test.runner.types'
import { CustomAudioPlayer } from '@/components/custom.audio.player'
import { resolveMediaUrl } from '@/utils/media.utils'
import { SkillEvaluationFeedback } from '@/features/practice/components/skill.evaluation.feedback'
import { TestRunnerResultHeader } from '@/features/courses/components/test.runner.result.header'
import { TestRunnerNextCourses } from '@/features/courses/components/test.runner.next.courses'
import { TestRunnerAiTutor } from '@/features/courses/components/test.runner.ai.tutor'
import { TestRunnerSkillReview } from '@/features/courses/components/test.runner.skill.review'
import { tUi } from '@/i18n/ui.text'

interface TestRunnerResultViewProps {
  scoreResult: {
    correctCount: number
    totalQuestions: number
    score: number
    isPassed: boolean
  }
  testType: string
  passingScore: number
  bestScore: number
  isNewHighScore: boolean
  progressionNote: string | null
  growthDiff: { scoreDiff: number; percent: number } | null
  wrongQuestionsList: WrongQuestionItem[]
  skillScores?: Record<string, number>
  skillSubmissions?: SpeakingSubmissionResponse[]
  minimumScores?: Record<string, number>
  is4Skills?: boolean
  isLoadingAi: boolean
  showAiDetails: boolean
  aiExplanations: AiExplanationsData | null
  attemptsCount: number
  recommendedNextCourses?: (Course & { recommendation_reason?: string; match_score?: number })[]
  onShowHistory: () => void
  onRetry: () => void
  onExplainMistakes: () => void
  onToggleAiDetails: () => void
  onBackToLessons?: () => void
  onNavigateCourse?: (slugOrId: string) => void
  onDrillTopic?: (topic: string) => void
  onPracticeTopic?: (item: WrongQuestionItem) => void
  onOpenMistakeVault?: () => void
}

export function TestRunnerResultView({
  scoreResult,
  testType,
  passingScore,
  bestScore,
  isNewHighScore,
  progressionNote,
  growthDiff,
  wrongQuestionsList,
  skillScores,
  skillSubmissions = [],
  minimumScores = {},
  is4Skills = false,
  isLoadingAi,
  showAiDetails,
  aiExplanations,
  attemptsCount,
  recommendedNextCourses = [],
  onShowHistory,
  onRetry,
  onExplainMistakes,
  onToggleAiDetails,
  onBackToLessons,
  onNavigateCourse,
  onDrillTopic,
  onPracticeTopic,
  onOpenMistakeVault,
}: TestRunnerResultViewProps) {
  const [audioSegments, setAudioSegments] = useState<
    Record<string, { offset: number; end?: number; take: number }>
  >({})

  const skillEntries = Object.entries(skillScores || {}).filter(
    ([, score]) => typeof score === 'number' && Number.isFinite(score)
  )

  return (
    <div className="space-y-3.5">
      <TestRunnerResultHeader
        scoreResult={scoreResult}
        testType={testType}
        passingScore={passingScore}
        bestScore={bestScore}
        isNewHighScore={isNewHighScore}
        attemptsCount={attemptsCount}
        progressionNote={progressionNote}
        growthDiff={growthDiff}
        onShowHistory={onShowHistory}
        onRetry={onRetry}
      />

      {skillEntries.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-black text-text-primary">
              {is4Skills ? tUi('Bảng điểm 4 kỹ năng (thang 0–100)') : tUi('Bảng điểm theo kỹ năng (thang 0–100)')}
            </h3>
            <span className="text-xs font-semibold text-text-secondary">
              {tUi('Ngưỡng đạt:')} {passingScore}/100
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {skillEntries.map(([skill, value]) => {
              const minFloor = minimumScores?.[skill]
              const meetsFloor = typeof minFloor === 'number' ? value >= minFloor : true
              return (
                <div
                  key={skill}
                  className="rounded-xl border border-border/80 bg-surface-subtle/50 p-3"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                    {skill}
                  </p>
                  <p className="mt-1 text-lg font-black text-text-primary">
                    {Math.round(value)}/100
                  </p>
                  {typeof minFloor === 'number' && minFloor > 0 && (
                    <p
                      className={`mt-0.5 text-[11px] font-semibold ${
                        meetsFloor ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {tUi('Sàn: ≥')} {minFloor}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {skillSubmissions.length > 0 && (
        <div className="space-y-2.5">
          {skillSubmissions.map((submission) => {
            const isSpeakingSubmission = submission.skill === 'SPEAKING'
            const evaluation = submission.teacher_grading
              ? { ...submission.ai_evaluation, ...submission.teacher_grading }
              : submission.ai_evaluation
            const segment = audioSegments[submission._id]
            const resolvedAudioUrl = submission.audio_url
              ? resolveMediaUrl(submission.audio_url)
              : ''
            const essayText = submission.essay_text?.trim() || ''
            const essayWordCount = essayText
              ? essayText.split(/\s+/).filter(Boolean).length
              : 0

            return (
              <details
                key={submission._id}
                className="rounded-2xl border border-border bg-card p-4 shadow-sm"
                open
              >
                <summary className="cursor-pointer text-xs font-extrabold text-text-primary sm:text-sm">
                  {tUi('Đánh giá AI')} {submission.skill} —{' '}
                  {submission.final_score ?? submission.ai_score ?? 0}/100
                </summary>
                <div className="mt-3 space-y-3">
                  {isSpeakingSubmission && resolvedAudioUrl && (
                    <CustomAudioPlayer
                      key={segment?.take || 0}
                      src={resolvedAudioUrl}
                      title={tUi('Bản ghi âm bài nói đã nộp')}
                      startTime={segment?.offset}
                      endTime={segment?.end}
                      autoPlay={Boolean(segment)}
                    />
                  )}

                  {isSpeakingSubmission && submission.whisper_transcript && (
                    <div className="space-y-1 rounded-xl border border-violet-200/70 bg-violet-50/50 p-3 dark:border-violet-800/50 dark:bg-violet-950/25">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-violet-700 dark:text-violet-300">
                        <Volume2 size={13} />
                        <span>{tUi('Nội dung bài nói đã nhận diện (Transcript)')}</span>
                      </div>
                      <p className="text-xs italic leading-relaxed text-text-primary">
                        &ldquo;{submission.whisper_transcript}&rdquo;
                      </p>
                    </div>
                  )}

                  {!isSpeakingSubmission && essayText && (
                    <div className="space-y-1.5 rounded-xl border border-border/80 bg-surface-subtle/50 p-3.5">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                        <span className="flex items-center gap-1.5">
                          <PenTool size={13} />
                          <span>{tUi('Bài viết đã nộp')}</span>
                        </span>
                        <span className="text-[11px] font-medium text-text-tertiary tabular-nums">
                          {essayWordCount} {tUi('từ')}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap rounded-lg border border-border bg-card p-3 text-xs leading-relaxed text-text-primary">
                        {submission.essay_text}
                      </p>
                    </div>
                  )}

                  {evaluation ? (
                    <SkillEvaluationFeedback
                      skill={isSpeakingSubmission ? 'SPEAKING' : 'WRITING'}
                      evaluation={evaluation}
                      onPlayIssue={
                        isSpeakingSubmission
                          ? (issue) =>
                              setAudioSegments((prev) => ({
                                ...prev,
                                [submission._id]: {
                                  offset: issue.offset_seconds || 0,
                                  end: issue.duration_seconds
                                    ? (issue.offset_seconds || 0) + issue.duration_seconds + 0.2
                                    : undefined,
                                  take: (prev[submission._id]?.take || 0) + 1,
                                },
                              }))
                          : undefined
                      }
                    />
                  ) : (
                    <p className="text-xs text-text-secondary">
                      {submission.grading_error || tUi('Bài làm đang được hệ thống xử lý.')}
                    </p>
                  )}

                  {submission.teacher_feedback && (
                    <div className="space-y-1 rounded-xl border border-indigo-200/80 bg-indigo-50/60 p-3.5 text-xs dark:border-indigo-800/50 dark:bg-indigo-950/30">
                      <div className="flex items-center gap-1.5 font-extrabold text-indigo-700 dark:text-indigo-300">
                        <MessageSquareQuote size={14} />
                        <span>{tUi('Nhận xét từ giáo viên')}</span>
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed text-text-secondary">
                        {submission.teacher_feedback}
                      </p>
                    </div>
                  )}
                </div>
              </details>
            )
          })}
        </div>
      )}

      <TestRunnerNextCourses
        isPassed={scoreResult.isPassed}
        passingScore={passingScore}
        testType={testType}
        recommendedNextCourses={recommendedNextCourses}
        onNavigateCourse={onNavigateCourse}
        onBackToLessons={onBackToLessons}
        onRetry={onRetry}
      />

      <TestRunnerSkillReview mistakes={wrongQuestionsList} scores={skillScores} targetScore={passingScore} onPractice={onPracticeTopic} />

      <TestRunnerAiTutor
        wrongQuestionsList={wrongQuestionsList}
        isLoadingAi={isLoadingAi}
        showAiDetails={showAiDetails}
        aiExplanations={aiExplanations}
        onExplainMistakes={onExplainMistakes}
        onToggleAiDetails={onToggleAiDetails}
        onDrillTopic={onDrillTopic}
        onPracticeTopic={onPracticeTopic}
        onOpenMistakeVault={onOpenMistakeVault}
      />
    </div>
  )
}
