// Không gian làm bài thi khóa học đồng bộ giao diện bài thi đầu vào TOEIC và chặn mở đề trước khi xác nhận.
'use client'

import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, BookOpen, Mic, PenTool, RotateCcw } from 'lucide-react'
import { Button } from '@/components/button'
import { useNavigate } from '@/lib/navigation'
import { courseService } from '@/features/courses/services/course.service'
import { courseSkillPracticeUrl } from '@/features/courses/lib/mistake-domain'
import {
  mapCourseQuestionsToToeic,
  mapSelectedAnswersToToeic,
} from '@/features/courses/helpers/course.test.toeic.adapter'
import { resolveMediaUrl } from '@/utils/media.utils'
import type { Course } from '@/types/api.types'
import type { Chapter } from '@/features/courses/types/course'
import { ToeicExamHeader } from '@/features/toeic/components/toeic.exam.header'
import { ToeicQuestionCard } from '@/features/toeic/components/toeic.question.card'
import { ToeicQuestionNav } from '@/features/toeic/components/toeic.question.nav'
import { PART_TIMINGS, PART_TIPS } from '@/features/toeic/components/toeic.constants'
import { TestRunnerAudioPlayer } from '@/features/courses/components/test.runner.audio.player'
import { TestRunnerQuestionItem } from '@/features/courses/components/test.runner.question.item'
import { TestRunnerSidebar } from '@/features/courses/components/test.runner.sidebar'
import { TestRunnerResultView } from '@/features/courses/components/test.runner.result.view'
import { TestRunnerSpeakingSection } from '@/features/courses/components/test.runner.speaking.section'
import { TestRunnerWritingSection } from '@/features/courses/components/test.runner.writing.section'
import { TestRunnerHistoryModal } from '@/features/courses/components/test.runner.history.modal'
import {
  TestRunnerExitConfirmModal,
  TestRunnerStartConfirmModal,
  TestRunnerSubmitConfirmModal,
} from '@/features/courses/components/test.runner.confirm.modal'
import { TopicDrillModal } from '@/features/practice/components/topic.drill.modal'
import { useCourseTestRunner } from '@/features/courses/hooks/use.course.test.runner'
import type {
  CourseTestQuestion,
  TestAttemptItem,
} from '@/features/courses/types/test.runner.types'

export type { CourseTestQuestion, TestAttemptItem }

export interface CourseTestRunnerWorkspaceProps {
  courseId: string
  courseTitle?: string
  chapter: Chapter | null
  testType: 'challenge' | 'exercise' | 'post-mini' | 'final-test'
  durationMinutes?: number
  isRetry?: boolean
  finalTestQuestions?: CourseTestQuestion[]
  finalTestAudioUrl?: string
  speakingPrompt?: string
  speakingFileUrl?: string
  writingPrompt?: string
  writingFileUrl?: string
  category?: string
  skills?: string[]
  highestScore?: number
  previousAttempts?: TestAttemptItem[]
  courseTargetScore?: number
  onClose: () => void
  onComplete?: (score: number, isPassed: boolean, resultData?: unknown) => void
}

export function CourseTestRunnerWorkspace({
  courseId,
  courseTitle,
  chapter,
  testType,
  durationMinutes,
  isRetry,
  finalTestQuestions,
  finalTestAudioUrl,
  speakingPrompt,
  speakingFileUrl,
  writingPrompt,
  writingFileUrl,
  category,
  skills,
  highestScore = 0,
  previousAttempts = [],
  onClose,
  onComplete,
}: CourseTestRunnerWorkspaceProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'
  const navigate = useNavigate()

  const [hasStarted, setHasStarted] = useState(false)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [flaggedQuestions, setFlaggedQuestions] = useState<number[]>([])
  const [drillTopic, setDrillTopic] = useState<string | null>(null)
  const [isExiting, setIsExiting] = useState(false)
  const [nextCourses, setNextCourses] = useState<
    (Course & { recommendation_reason?: string; match_score?: number })[]
  >([])

  const {
    sessionId,
    isStartingSession,
    sessionInitDone,
    effectiveDurationMinutes,
    skillSubmissions,
    setSkillSubmissions,
    awaitingGrading,
    skillScores,
    missingSkills,
    skillProfiles,
    is4Skills,
    effectiveSpeakingPrompt,
    effectiveSpeakingFileUrl,
    effectiveWritingPrompt,
    effectiveWritingFileUrl,
    showHistoryModal,
    setShowHistoryModal,
    attemptsList,
    bestScore,
    isNewHighScore,
    activeSection,
    setActiveSection,
    selectedAnswers,
    isSubmitted,
    scoreResult,
    isSaving,
    progressionNote,
    growthDiff,
    isLoadingAi,
    showAiDetails,
    setShowAiDetails,
    aiExplanations,
    wrongQuestionsList,
    showExitConfirm,
    setShowExitConfirm,
    showSubmitConfirm,
    setShowSubmitConfirm,
    rawQuestions,
    testAudioUrl,
    passingScore,
    testTitle,
    timeLeft,
    formatTime,
    handleSelectOption,
    handleRetry,
    handleSubmitTest,
  } = useCourseTestRunner({
    isOpen: hasStarted,
    courseId,
    chapter,
    testType,
    durationMinutes,
    isRetry,
    finalTestQuestions,
    finalTestAudioUrl,
    speakingPrompt,
    speakingFileUrl,
    writingPrompt,
    writingFileUrl,
    category,
    skills,
    highestScore,
    previousAttempts,
    onComplete,
  })

  const toeicQuestions = useMemo(
    () => mapCourseQuestionsToToeic(rawQuestions),
    [rawQuestions],
  )
  const toeicAnswers = useMemo(
    () => mapSelectedAnswersToToeic(selectedAnswers),
    [selectedAnswers],
  )

  const answeredCount =
    Object.keys(selectedAnswers).length + skillSubmissions.length

  const safeQuestionIndex =
    toeicQuestions.length > 0
      ? Math.min(currentQuestionIndex, toeicQuestions.length - 1)
      : 0

  const handleGoToQuestion = (index: number) => {
    if (index < 0 || index >= toeicQuestions.length) return
    setCurrentQuestionIndex(index)
  }

  const handleToggleFlag = (questionNumber: number) => {
    setFlaggedQuestions((prev) =>
      prev.includes(questionNumber)
        ? prev.filter((item) => item !== questionNumber)
        : [...prev, questionNumber],
    )
  }

  const handleRetryExam = () => {
    setCurrentQuestionIndex(0)
    setFlaggedQuestions([])
    setActiveSection('QUIZ')
    handleRetry()
  }

  const handleConfirmExit = async () => {
    if (isExiting) return
    if (answeredCount === 0) {
      setShowExitConfirm(false)
      onClose()
      return
    }
    setIsExiting(true)
    try {
      await handleSubmitTest(false, true)
      setShowExitConfirm(false)
      onClose()
    } catch {
      setIsExiting(false)
    }
  }

  useEffect(() => {
    if (testType !== 'final-test' || !isSubmitted || !scoreResult?.isPassed) {
      return
    }
    let isMounted = true
    courseService
      .getRecommendedCourses({
        current_course_id: courseId,
        category,
      })
      .then((res) => {
        if (isMounted && res?.recommendations) {
          setNextCourses(res.recommendations)
        }
      })
      .catch(() => {
        if (isMounted) setNextCourses([])
      })
    return () => {
      isMounted = false
    }
  }, [testType, isSubmitted, scoreResult?.isPassed, courseId, category])

  const isWaitingSessionInit =
    hasStarted && testType !== 'exercise' && !sessionId && !sessionInitDone

  if ((!hasStarted || isWaitingSessionInit) && !isSubmitted) {
    return (
      <div className="min-h-screen bg-surface-secondary">
        <TestRunnerStartConfirmModal
          isOpen
          title={testTitle}
          description={
            courseTitle
              ? `${courseTitle} • Điểm đạt yêu cầu: ${passingScore}%`
              : `Điểm đạt yêu cầu: ${passingScore}%`
          }
          durationMinutes={effectiveDurationMinutes}
          totalQuestions={rawQuestions.length}
          is4Skills={is4Skills}
          isLoading={isStartingSession || isWaitingSessionInit}
          skillsText={
            is4Skills
              ? '4 Kỹ năng (Nghe, Đọc, Nói, Viết)'
              : '2 Kỹ năng (Nghe & Đọc)'
          }
          onCancel={onClose}
          onConfirmStart={() => setHasStarted(true)}
        />
      </div>
    )
  }

  if (isSubmitted) {
    return (
      <div className="flex min-h-screen flex-col bg-surface-secondary text-text-primary antialiased">
        <header className="sticky top-0 z-40 flex w-full shrink-0 items-center justify-between border-b border-border bg-surface/95 px-4 py-3.5 shadow-xs backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              className="gap-2 rounded-xl font-semibold hover:bg-surface-subtle cursor-pointer"
            >
              <ArrowLeft size={16} />
              <span>Quay lại khóa học</span>
            </Button>
            <div>
              <h1 className="text-sm font-bold text-text-primary sm:text-base">
                {testTitle}
              </h1>
              <p className="text-xs text-text-secondary">
                {rawQuestions.length} câu hỏi • Điểm đạt yêu cầu:{' '}
                <span className="font-bold text-text-primary">
                  {passingScore}%
                </span>
              </p>
            </div>
          </div>

          <Button
            onClick={handleRetryExam}
            className="gap-2 rounded-xl bg-primary font-bold text-white shadow-md hover:bg-primary/90 cursor-pointer"
          >
            <RotateCcw size={14} />
            <span>Làm lại bài thi</span>
          </Button>
        </header>

        <main className="flex w-full flex-1 flex-col gap-6 overflow-hidden px-4 py-6 sm:px-6 lg:flex-row lg:px-8">
          <div className="flex-1 space-y-6 overflow-y-auto pr-0 lg:pr-2">
            {scoreResult && (
              <TestRunnerResultView
                scoreResult={scoreResult}
                testType={testType}
                passingScore={passingScore}
                bestScore={bestScore}
                isNewHighScore={isNewHighScore}
                progressionNote={progressionNote}
                growthDiff={growthDiff}
                wrongQuestionsList={wrongQuestionsList}
                skillScores={skillScores}
                isLoadingAi={isLoadingAi}
                showAiDetails={showAiDetails}
                aiExplanations={aiExplanations}
                attemptsCount={attemptsList.length}
                recommendedNextCourses={nextCourses}
                onShowHistory={() => setShowHistoryModal(true)}
                onRetry={handleRetryExam}
                onExplainMistakes={() => {}}
                onToggleAiDetails={() => setShowAiDetails(!showAiDetails)}
                onBackToLessons={onClose}
                onNavigateCourse={(slugOrId) =>
                  navigate(
                    slugOrId.startsWith('/') ? slugOrId : `/course/${slugOrId}`,
                  )
                }
                onDrillTopic={(topic) => setDrillTopic(topic)}
                onPracticeTopic={(item) =>
                  navigate(courseSkillPracticeUrl(item))
                }
                onOpenMistakeVault={() => navigate('/practice/mistakes')}
              />
            )}

            {rawQuestions.map((q, idx) => (
              <TestRunnerQuestionItem
                key={q.id || idx}
                question={q}
                index={idx}
                chosenIdx={selectedAnswers[idx]}
                isSubmitted
                isLocked
                testAudioUrl={testAudioUrl}
                chapterTitle={chapter?.title}
                matchingAiExp={aiExplanations?.explanations?.find(
                  (exp) => exp.question_number === idx + 1,
                )}
                isLoadingAi={isLoadingAi}
                onSelectOption={handleSelectOption}
              />
            ))}
          </div>

          <div className="w-full shrink-0 lg:w-80 xl:w-88">
            <TestRunnerSidebar
              questions={rawQuestions}
              selectedAnswers={selectedAnswers}
              isSubmitted
              isSaving={isSaving}
              isWaiting={awaitingGrading}
              correctCount={scoreResult?.correctCount || 0}
              wrongCount={wrongQuestionsList.length}
              onQuestionClick={(idx: number) => {
                document
                  .getElementById(`question-card-${idx}`)
                  ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
              }}
              onSubmitClick={() => setShowSubmitConfirm(true)}
              onRetryClick={handleRetryExam}
            />
          </div>
        </main>

        <TestRunnerHistoryModal
          isOpen={showHistoryModal}
          testTitle={testTitle}
          attemptsList={attemptsList}
          bestScore={bestScore}
          passingScore={passingScore}
          totalQuestionsCount={rawQuestions.length}
          onClose={() => setShowHistoryModal(false)}
        />

        {drillTopic && (
          <TopicDrillModal
            open={Boolean(drillTopic)}
            onClose={() => setDrillTopic(null)}
            topicTag={drillTopic}
          />
        )}
      </div>
    )
  }

  const currentToeicQuestion = toeicQuestions[safeQuestionIndex]
  const hasExplicitPart =
    typeof currentToeicQuestion?.partNumber === 'number' &&
    currentToeicQuestion.partNumber >= 1 &&
    currentToeicQuestion.partNumber <= 7
  const currentPart = hasExplicitPart
    ? (currentToeicQuestion.partNumber as number)
    : undefined
  const partName = currentPart ? `Part ${currentPart}` : undefined
  const partTip = currentPart ? PART_TIPS[currentPart] : undefined
  const partTiming = currentPart ? PART_TIMINGS[currentPart] : undefined

  const resolvedSharedAudioUrl = testAudioUrl
    ? resolveMediaUrl(testAudioUrl)
    : ''
  const shouldShowSharedAudio = Boolean(
    resolvedSharedAudioUrl &&
      currentToeicQuestion?.skillType !== 'READING' &&
      currentToeicQuestion?.audioMediaId !== resolvedSharedAudioUrl,
  )

  return (
    <div className="min-h-screen bg-surface-secondary text-text-primary antialiased">
      <ToeicExamHeader
        title={testTitle}
        currentQuestionIndex={safeQuestionIndex}
        totalQuestions={toeicQuestions.length}
        timedMode
        timeRemaining={timeLeft}
        isVietnamese={isVietnamese}
        onBackToModeSelect={() => setShowExitConfirm(true)}
        onSubmit={() => setShowSubmitConfirm(true)}
      />

      {is4Skills && (
        <div className="flex shrink-0 items-center gap-2 border-b border-border/80 bg-surface px-4 py-2.5 shadow-2xs sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setActiveSection('QUIZ')}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              activeSection === 'QUIZ'
                ? 'bg-primary text-white shadow-xs'
                : 'bg-surface-subtle text-text-secondary hover:text-text-primary'
            }`}
          >
            <BookOpen size={14} />
            <span>Trắc nghiệm ({rawQuestions.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('SPEAKING')}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              activeSection === 'SPEAKING'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
            }`}
          >
            <Mic size={14} />
            <span>Luyện Nói (Speaking)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('WRITING')}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              activeSection === 'WRITING'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400'
            }`}
          >
            <PenTool size={14} />
            <span>Viết luận (Writing)</span>
          </button>
        </div>
      )}

      {(awaitingGrading || Object.keys(skillScores).length > 0) && (
        <div
          className="mx-4 mt-4 space-y-2 rounded-2xl border border-border bg-surface p-4 text-sm sm:mx-6 lg:mx-8"
          role="status"
        >
          {awaitingGrading && (
            <>
              <p className="font-semibold">
                Đã nộp bài — đang chờ kết quả chấm
              </p>
              <p className="text-xs text-text-secondary">
                Bài thi được giữ ở trạng thái chờ cho đến khi Speaking và
                Writing có điểm hợp lệ. Kết quả tổng sẽ tự cập nhật khi đủ điểm.
              </p>
              {missingSkills.length > 0 && (
                <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                  Phần chưa có kết quả: {missingSkills.join(', ')}
                </p>
              )}
              {skillSubmissions.some((item) =>
                ['REVIEW_REQUIRED', 'WAITING_TEACHER', 'TEACHER_GRADING'].includes(
                  item.status,
                ),
              ) && (
                <p className="text-xs text-text-secondary">
                  Một phần bài nộp đã chuyển sang giáo viên chấm. Bạn có thể rời
                  trang và sẽ nhận thông báo khi có đủ điểm.
                </p>
              )}
            </>
          )}
          <div className="flex flex-wrap gap-4">
            {Object.entries(skillScores).map(([skill, score]) => (
              <span key={skill}>
                {skill}: <strong>{score}/100</strong>
              </span>
            ))}
          </div>
          <p className="text-xs text-text-secondary">
            Điểm đánh giá nội bộ khóa học, chưa quy đổi sang điểm TOEIC chính
            thức.
          </p>
        </div>
      )}

      {activeSection === 'QUIZ' && (
        <div className="grid w-full gap-6 p-4 sm:p-6 lg:grid-cols-[1fr_320px] lg:p-8">
          <div className="space-y-4">
            {shouldShowSharedAudio && (
              <TestRunnerAudioPlayer audioUrl={testAudioUrl} />
            )}

            {currentToeicQuestion && (
              <ToeicQuestionCard
                question={currentToeicQuestion}
                currentPart={currentPart}
                partName={partName}
                partTip={partTip}
                selectedOption={toeicAnswers[currentToeicQuestion.questionNumber]}
                isFlagged={flaggedQuestions.includes(
                  currentToeicQuestion.questionNumber,
                )}
                showAnswer={false}
                isSubmitted={awaitingGrading || timeLeft <= 0}
                currentIndex={safeQuestionIndex}
                totalQuestions={toeicQuestions.length}
                onSelectAnswer={(letter) => {
                  const optIdx = letter.charCodeAt(0) - 65
                  if (optIdx >= 0) {
                    handleSelectOption(safeQuestionIndex, optIdx)
                  }
                }}
                onToggleFlag={() =>
                  handleToggleFlag(currentToeicQuestion.questionNumber)
                }
                onPrev={() => handleGoToQuestion(safeQuestionIndex - 1)}
                onNext={() => handleGoToQuestion(safeQuestionIndex + 1)}
              />
            )}
          </div>

          <ToeicQuestionNav
            questions={toeicQuestions}
            answers={toeicAnswers}
            flagged={flaggedQuestions}
            currentIndex={safeQuestionIndex}
            currentPart={currentPart}
            partTiming={partTiming}
            onGoToQuestion={handleGoToQuestion}
          />
        </div>
      )}

      {is4Skills && sessionId && (
        <div className="w-full p-4 sm:p-6 lg:p-8" hidden={activeSection === 'QUIZ'}>
          <div hidden={activeSection !== 'SPEAKING'}>
            <TestRunnerSpeakingSection
              key={`speaking:${sessionId}`}
              courseId={courseId}
              sessionId={sessionId}
              moduleId={chapter?.id}
              testType={testType}
              prompt={effectiveSpeakingPrompt}
              fileUrl={
                skillProfiles.speaking?.prompt_file_url ||
                effectiveSpeakingFileUrl
              }
              profile={skillProfiles.speaking}
              inputLocked={isSubmitted || awaitingGrading || timeLeft <= 0}
              initialResult={skillSubmissions.find(
                (item) => item.skill === 'SPEAKING',
              )}
              onResult={(result) =>
                setSkillSubmissions((previous) => [
                  ...previous.filter((item) => item.skill !== 'SPEAKING'),
                  result,
                ])
              }
            />
          </div>
          <div hidden={activeSection !== 'WRITING'}>
            <TestRunnerWritingSection
              key={`writing:${sessionId}`}
              courseId={courseId}
              sessionId={sessionId}
              moduleId={chapter?.id}
              testType={testType}
              prompt={effectiveWritingPrompt}
              fileUrl={
                skillProfiles.writing?.prompt_file_url ||
                effectiveWritingFileUrl
              }
              profile={skillProfiles.writing}
              inputLocked={isSubmitted || awaitingGrading || timeLeft <= 0}
              initialResult={skillSubmissions.find(
                (item) => item.skill === 'WRITING',
              )}
              onResult={(result) =>
                setSkillSubmissions((previous) => [
                  ...previous.filter((item) => item.skill !== 'WRITING'),
                  result,
                ])
              }
            />
          </div>
        </div>
      )}

      <TestRunnerExitConfirmModal
        isOpen={showExitConfirm}
        isSaving={isExiting}
        answeredCount={answeredCount}
        onCancel={() => {
          if (!isExiting) setShowExitConfirm(false)
        }}
        onConfirmExit={handleConfirmExit}
      />

      <TestRunnerSubmitConfirmModal
        isOpen={showSubmitConfirm}
        totalQuestions={rawQuestions.length}
        answeredCount={Object.keys(selectedAnswers).length}
        unansweredCount={Math.max(
          0,
          rawQuestions.length - Object.keys(selectedAnswers).length,
        )}
        timeLeftFormatted={formatTime(timeLeft)}
        isSaving={isSaving}
        onCancel={() => setShowSubmitConfirm(false)}
        onConfirmSubmit={() => handleSubmitTest(false)}
      />
    </div>
  )
}
