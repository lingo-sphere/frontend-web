// Trang chi tiết kết quả bài kiểm tra và phân tích lời giải từng câu hỏi của học viên.
'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  FilterX,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { Button } from '@/components/button'
import { CustomAudioPlayer } from '@/components/custom.audio.player'
import { useLanguage } from '@/hooks/use.language'
import { useNavigate } from '@/lib/navigation'
import { SkillEvaluationFeedback } from '@/features/practice/components/skill.evaluation.feedback'
import { AttemptDetailHero } from '@/features/toeic/components/attempt.detail.hero'
import { AttemptSummaryCard } from '@/features/toeic/components/attempt.summary.card'
import {
  AttemptAnswerFilterBar,
  AttemptQuestionNavigator,
  type AnswerCounts,
  type QuestionNavItem,
} from '@/features/toeic/components/attempt.question.navigator'
import {
  CourseQuestionCard,
  ToeicQuestionCard,
} from '@/features/toeic/components/attempt.question.item'
import { useExamAttemptDetail } from '@/features/toeic/hooks/use.exam.attempt.detail'
import { CourseAttemptExtras } from '@/features/courses/components/course.attempt.extras'

function AttemptQuestionsSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="space-y-4 rounded-[24px] border border-border/80 bg-card p-5 animate-pulse"
        >
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <div className="h-7 w-16 rounded-lg bg-surface-subtle" />
              <div className="h-6 w-24 rounded-full bg-surface-subtle" />
            </div>
            <div className="h-6 w-20 rounded-md bg-surface-subtle" />
          </div>
          <div className="h-4 w-3/4 rounded bg-surface-subtle" />
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            <div className="h-12 rounded-xl bg-surface-subtle" />
            <div className="h-12 rounded-xl bg-surface-subtle" />
            <div className="h-12 rounded-xl bg-surface-subtle" />
            <div className="h-12 rounded-xl bg-surface-subtle" />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function ExamAttemptDetailPage() {
  const { isVietnamese: isVi } = useLanguage()
  const navigate = useNavigate()
  const {
    courseSkillScores,
    courseSkillSubmissions,
    isLoading,
    detailData,
    courseQuestions,
    filteredCourseQuestions,
    filterAnswerStatus,
    setFilterAnswerStatus,
    filteredToeicAnswers,
    title,
    scoreDisplay,
    totalQ,
    correctQ,
    isPassed,
    isPending,
    submittedAt,
    durationSeconds,
    formatDuration,
    formatDateTime,
    isCourseTest,
    isProfilePlacement,
    attemptId,
    courseId,
    testType,
    moduleId,
  } = useExamAttemptDetail()

  const { navItems, answerCounts } = useMemo<{
    navItems: QuestionNavItem[]
    answerCounts: AnswerCounts
  }>(() => {
    if (isCourseTest && courseQuestions.length > 0) {
      let correct = 0
      let incorrect = 0
      let skipped = 0

      const items: QuestionNavItem[] = courseQuestions.map((q) => {
        const isAnswered =
          (q.selected_index !== undefined && q.selected_index >= 0) ||
          Boolean(q.selected_option)
        if (q.is_correct === true) {
          correct += 1
          return { questionNumber: q.question_number, status: 'CORRECT' }
        }
        if (!isAnswered) {
          skipped += 1
          return { questionNumber: q.question_number, status: 'SKIPPED' }
        }
        incorrect += 1
        return { questionNumber: q.question_number, status: 'INCORRECT' }
      })

      return {
        navItems: items,
        answerCounts: {
          all: courseQuestions.length,
          correct,
          incorrect,
          skipped,
        },
      }
    }

    const answers = detailData?.answers ?? []
    let correct = 0
    let incorrect = 0
    let skipped = 0

    const items: QuestionNavItem[] = answers.map((ans) => {
      if (ans.is_correct) {
        correct += 1
        return { questionNumber: ans.question_number, status: 'CORRECT' }
      }
      if (ans.is_skipped || !ans.selected_option) {
        skipped += 1
        return { questionNumber: ans.question_number, status: 'SKIPPED' }
      }
      incorrect += 1
      return { questionNumber: ans.question_number, status: 'INCORRECT' }
    })

    return {
      navItems: items,
      answerCounts: {
        all: answers.length,
        correct,
        incorrect,
        skipped,
      },
    }
  }, [isCourseTest, courseQuestions, detailData?.answers])

  const handleRetry = () => {
    if (isCourseTest && courseId) {
      navigate(
        `/course/${courseId}/exam?type=${testType}${moduleId ? `&chapterId=${moduleId}` : ''}&retry=true`,
      )
      return
    }
    navigate(
      detailData?.attempt?.exam_id
        ? `/toeic/exam/${detailData.attempt.exam_id}`
        : '/toeic/exam/placement_2skills',
    )
  }

  const [activeQuestionNumber, setActiveQuestionNumber] = useState<number | null>(null)

  const handleJumpToQuestion = (questionNumber: number) => {
    setActiveQuestionNumber(questionNumber)
    const scrollTarget = () => {
      const target = document.getElementById(`question-${questionNumber}`)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }

    if (filterAnswerStatus !== 'ALL') {
      setFilterAnswerStatus('ALL')
      requestAnimationFrame(() => requestAnimationFrame(scrollTarget))
      return
    }

    scrollTarget()
  }

  const hasCourseQuestions = isCourseTest && courseQuestions.length > 0
  const hasToeicAnswers =
    !isCourseTest &&
    !isProfilePlacement &&
    Boolean(detailData?.answers && detailData.answers.length > 0)
  const hasReviewableQuestions = hasCourseQuestions || hasToeicAnswers

  const shownQuestionCount = hasCourseQuestions
    ? filteredCourseQuestions.length
    : filteredToeicAnswers.length

  useEffect(() => {
    if (!hasReviewableQuestions || navItems.length === 0) return
    const elements = navItems
      .map((item) => document.getElementById(`question-${item.questionNumber}`))
      .filter((el): el is HTMLElement => Boolean(el))
    if (elements.length === 0) return

    const visibleMap = new Map<number, number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const num = Number(entry.target.id.replace('question-', ''))
          if (!Number.isFinite(num)) continue
          if (entry.isIntersecting) {
            visibleMap.set(num, entry.boundingClientRect.top)
          } else {
            visibleMap.delete(num)
          }
        }
        if (visibleMap.size > 0) {
          const topVisible = Array.from(visibleMap.entries()).sort(
            (a, b) => Math.abs(a[1] - 96) - Math.abs(b[1] - 96),
          )[0]
          if (topVisible) {
            setActiveQuestionNumber(topVisible[0])
          }
        }
      },
      { rootMargin: '-96px 0px -55% 0px', threshold: 0 },
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [hasReviewableQuestions, navItems, filterAnswerStatus])

  return (
    <main className="w-full space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <AttemptDetailHero
        isPending={isPending}
        title={title}
        attemptId={attemptId}
        isCourseTest={isCourseTest}
        isProfilePlacement={isProfilePlacement}
        isPassed={isPassed}
        hasMistakes={totalQ > correctQ}
        onBack={() => navigate('/exam-history')}
        onReviewMistakes={() => navigate('/practice/mistakes')}
        onRetry={handleRetry}
      />

      <AttemptSummaryCard
        isPending={isPending}
        scoreDisplay={scoreDisplay}
        isPassed={isPassed}
        correctQ={correctQ}
        totalQ={totalQ}
        durationSeconds={durationSeconds}
        submittedAt={submittedAt}
        formatDuration={formatDuration}
        formatDateTime={formatDateTime}
        listeningScore={detailData?.attempt?.listening_scaled_score}
        readingScore={detailData?.attempt?.reading_scaled_score}
        speakingScore={detailData?.attempt?.speaking_scaled_score}
        writingScore={detailData?.attempt?.writing_scaled_score}
        teacherFeedback={detailData?.attempt?.teacher_feedback}
        isScoreManuallyEdited={detailData?.attempt?.is_score_manually_edited}
      />

      {isCourseTest && Object.keys(courseSkillScores).length > 0 && (
        <section className="space-y-4 rounded-[24px] border border-border/85 bg-card p-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-black tracking-tight text-text-primary sm:text-base">
              {isVi
                ? 'Kết quả 4 kỹ năng — điểm nội bộ khóa học'
                : '4-Skill Results — Course Internal Scores'}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Object.entries(courseSkillScores).map(([skill, score]) => (
              <div
                key={skill}
                className="rounded-2xl border border-indigo-200/70 bg-gradient-to-br from-indigo-50/60 via-card to-card p-3.5 dark:border-indigo-800/50 dark:from-indigo-950/30"
              >
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary">
                  {skill}
                </span>
                <div className="mt-1 flex items-baseline gap-1 tabular-nums">
                  <span className="text-xl font-black text-indigo-700 dark:text-indigo-300">
                    {score}
                  </span>
                  <span className="text-xs font-semibold text-text-tertiary">
                    / 100
                  </span>
                </div>
              </div>
            ))}
          </div>

          {courseSkillSubmissions.length > 0 && (
            <div className="space-y-2.5">
              {courseSkillSubmissions.map((submission) => (
                <details
                  key={submission._id}
                  className="rounded-2xl border border-border/80 bg-surface-subtle/40 p-3.5"
                >
                  <summary className="cursor-pointer text-xs font-extrabold text-text-primary sm:text-sm">
                    {isVi ? 'Phản hồi' : 'Feedback'} {submission.skill} —{' '}
                    {submission.final_score ?? submission.ai_score ?? 0}/100
                  </summary>
                  <div className="mt-3">
                    {submission.skill === 'SPEAKING' && (
                      <div className="mb-4">
                        {submission.audio_url ? (
                          <CustomAudioPlayer
                            src={submission.audio_url}
                            title={isVi ? 'Bản ghi âm của bạn' : 'Your recording'}
                            preload="none"
                          />
                        ) : (
                          <p className="text-sm text-text-secondary">
                            {isVi
                              ? 'Không có bản ghi âm cho câu trả lời này.'
                              : 'No recording is available for this response.'}
                          </p>
                        )}
                      </div>
                    )}
                    <SkillEvaluationFeedback
                      skill={submission.skill === 'SPEAKING' ? 'SPEAKING' : 'WRITING'}
                      evaluation={
                        submission.teacher_grading
                          ? { ...submission.ai_evaluation, ...submission.teacher_grading }
                          : submission.ai_evaluation
                      }
                    />
                  </div>
                </details>
              ))}
            </div>
          )}
        </section>
      )}

      {isCourseTest && courseId && !isLoading && !isPending && (
        <CourseAttemptExtras
          courseId={courseId}
          testType={testType}
          moduleId={moduleId}
          testTitle={title}
          isPassed={isPassed}
          totalQuestions={totalQ}
          questions={courseQuestions}
          skillScores={courseSkillScores}
        />
      )}

      {isLoading ? (
        <AttemptQuestionsSkeleton />
      ) : hasReviewableQuestions ? (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8 xl:col-span-9">
            <AttemptAnswerFilterBar
              activeFilter={filterAnswerStatus}
              counts={answerCounts}
              shownCount={shownQuestionCount}
              sectionTitle={
                hasCourseQuestions
                  ? (isVi ? 'Danh sách câu hỏi bài kiểm tra khóa học' : 'Course Test Question Breakdown')
                  : (isVi ? 'Phân tích chi tiết câu hỏi & Lời giải bài làm' : 'Question Analysis & Answer Explanations')
              }
              onChangeFilter={setFilterAnswerStatus}
            />

            {shownQuestionCount === 0 ? (
              <section className="flex flex-col items-center justify-center gap-3 rounded-[24px] border border-border/85 bg-card p-10 text-center shadow-2xs">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-text-tertiary">
                  <FilterX size={22} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-text-primary">
                    {isVi ? 'Không có câu hỏi nào trong mục lọc này' : 'No questions match this filter'}
                  </h3>
                  <p className="text-xs text-text-secondary">
                    {isVi
                      ? 'Chọn lại chế độ hiển thị Tất cả để xem đầy đủ lời giải chi tiết của bài làm.'
                      : 'Switch back to All to review every question and explanation in this attempt.'}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFilterAnswerStatus('ALL')}
                  className="rounded-xl text-xs font-bold cursor-pointer"
                >
                  {isVi
                    ? `Xem tất cả (${answerCounts.all} câu)`
                    : `Show All (${answerCounts.all} questions)`}
                </Button>
              </section>
            ) : hasCourseQuestions ? (
              <div className="space-y-4">
                {filteredCourseQuestions.map((q) => (
                  <CourseQuestionCard
                    key={q.question_number}
                    question={q}
                    courseTitle={title}
                    courseId={courseId}
                    testType={testType}
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredToeicAnswers.map((ans) => (
                  <ToeicQuestionCard
                    key={ans.question_number}
                    answer={ans}
                  />
                ))}
              </div>
            )}
          </div>

          <AttemptQuestionNavigator
            items={navItems}
            counts={answerCounts}
            activeQuestionNumber={activeQuestionNumber}
            className="lg:col-span-4 xl:col-span-3"
            onJumpToQuestion={handleJumpToQuestion}
          />
        </div>
      ) : isCourseTest ? (
        <section className="space-y-4 rounded-[28px] border border-border/85 bg-card p-8 text-center shadow-2xs">
          <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-br from-[#232DC4] to-[#4f46e5] text-white shadow-md shadow-indigo-600/20">
            <Trophy size={24} />
          </div>
          <div className="mx-auto max-w-md space-y-1">
            <h4 className="text-base font-black text-text-primary">
              {isVi ? 'Kết quả bài kiểm tra khóa học' : 'Course Test Result'}
            </h4>
            <p className="text-xs leading-relaxed text-text-secondary">
              {isVi ? (
                <>
                  Bạn đã hoàn thành bài kiểm tra với kết quả{' '}
                  <strong className="font-extrabold text-primary">
                    {scoreDisplay}
                  </strong>{' '}
                  (Đúng {correctQ}/{totalQ} câu hỏi).
                </>
              ) : (
                <>
                  You completed this test with a score of{' '}
                  <strong className="font-extrabold text-primary">
                    {scoreDisplay}
                  </strong>{' '}
                  ({correctQ}/{totalQ} correct).
                </>
              )}
            </p>
          </div>
          {courseId && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <Button
                onClick={handleRetry}
                className="rounded-xl bg-primary text-xs font-bold text-white hover:bg-primary-hover cursor-pointer"
              >
                <RotateCcw size={14} className="mr-1.5" />
                {isVi ? 'Làm lại bài kiểm tra' : 'Retake Test'}
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate(`/course/${courseId}`)}
                className="rounded-xl text-xs font-semibold cursor-pointer"
              >
                {isVi ? 'Vào khóa học' : 'Go to Course'}
              </Button>
            </div>
          )}
        </section>
      ) : isProfilePlacement ? (
        <section className="space-y-4 rounded-[28px] border border-border/85 bg-card p-8 text-center shadow-2xs">
          <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-500/20">
            <Sparkles size={24} />
          </div>
          <div className="mx-auto max-w-md space-y-1.5">
            <h4 className="text-base font-black text-text-primary">
              {isVi
                ? 'Đánh Giá Năng Lực Đầu Vào (Placement Test)'
                : 'Placement Test Assessment'}
            </h4>
            <p className="text-xs leading-relaxed text-text-secondary">
              {isVi ? (
                <>
                  Điểm xuất phát của bạn được ghi nhận là{' '}
                  <strong className="font-extrabold text-primary">
                    {scoreDisplay}
                  </strong>
                  . Hệ thống gợi ý các khóa học luyện thi TOEIC phù hợp tương ứng
                  với kết quả này.
                </>
              ) : (
                <>
                  Your baseline score has been recorded as{' '}
                  <strong className="font-extrabold text-primary">
                    {scoreDisplay}
                  </strong>
                  . We recommend TOEIC preparation courses tailored to this level.
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Button
              onClick={() => navigate('/courses')}
              className="rounded-xl bg-primary text-xs font-bold text-white hover:bg-primary-hover cursor-pointer"
            >
              {isVi ? 'Khám phá khóa học phù hợp' : 'Explore Recommended Courses'}
            </Button>
            <Button
              onClick={() => navigate('/toeic/exam/placement_2skills')}
              variant="outline"
              className="rounded-xl text-xs font-semibold cursor-pointer"
            >
              <RotateCcw size={14} className="mr-1.5" />
              {isVi ? 'Làm lại Test đầu vào' : 'Retake Placement Test'}
            </Button>
          </div>
        </section>
      ) : (
        <section className="space-y-2 rounded-[28px] border border-border/85 bg-card p-12 text-center text-xs text-text-secondary shadow-2xs">
          <AlertCircle size={28} className="mx-auto text-amber-500" />
          <h4 className="text-sm font-extrabold text-text-primary">
            {isVi ? 'Không có dữ liệu câu hỏi chi tiết' : 'No Detailed Question Data'}
          </h4>
          <p>
            {isVi
              ? 'Lần thi này chưa được lưu lại danh sách câu hỏi từng phần trong cơ sở dữ liệu.'
              : 'Question-by-question breakdown was not recorded for this attempt.'}
          </p>
        </section>
      )}
    </main>
  )
}
