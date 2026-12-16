// Màn hình điều phối không gian luyện tập Reading Practice và trang kết quả bài đọc.
'use client'

import { useRef, useState } from 'react'
import { PracticeKeyboard } from '@/features/practice/components/practice.keyboard'
import { runBypassingNavigationGuard, useNavigationGuard } from '@/lib/navigation.guard'
import { useReadingSession } from '@/features/practice/hooks/use.reading.session'
import { DictionaryModal } from '@/features/vocabulary/components/dictionary.modal'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { toast } from '@/store/toast.store'
import { PracticeExitConfirmModal } from '@/features/practice/components/practice.exit-confirm.modal'
import { ReadingWorkspaceHeader } from '@/features/practice/components/reading.workspace.header'
import { ReadingPassageViewer } from '@/features/practice/components/reading.passage.viewer'
import { ReadingQuestionPanel } from '@/features/practice/components/reading.question.panel'
import { ReadingResultView } from '@/features/practice/components/reading.result.view'
import type {
  ReadingAttemptResultEnhanced,
  ReadingPassage,
  ReadingQuestion,
  ReadingSession,
  ReadingType,
} from '@/features/practice/types/reading'
import { useLanguage } from '@/hooks/use.language'

interface ReadingWorkspaceProps {
  passage: ReadingPassage
  timeLimitSeconds: number | null
  session?: ReadingSession
  initialResult?: ReadingAttemptResultEnhanced
  onBack: () => void
  onComplete?: () => void
  onRetry?: () => void
  isRetrying?: boolean
}

export function ReadingWorkspace({
  passage,
  session,
  initialResult,
  onBack,
  onComplete,
  onRetry,
  isRetrying = false,
}: ReadingWorkspaceProps) {
  const { isVietnamese: isVi } = useLanguage()
  const readingType: ReadingType = passage.reading_type || 'PART_7'
  const questions: ReadingQuestion[] = passage.questions || []

  const state = useReadingSession(passage, session, initialResult)
  const {
    elapsedTime,
    userAnswers,
    isSubmitting,
    isSubmitted,
    attemptResult,
    aiExplanation,
    aiExplanationStatus,
  } = state
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0)
  const [showExit, setShowExit] = useState(false)
  const pendingNavigationRef = useRef<(() => void) | null>(null)
  const [lookupWord, setLookupWord] = useState('')
  const userId = useAuthStore((store) => store.user?.user_id)
  const answeredCount = Object.values(userAnswers).filter(Boolean).length

  const formatTime = (seconds: number) => {
    const safe = Math.max(0, seconds)
    return (
      Math.floor(safe / 60)
        .toString()
        .padStart(2, '0') +
      ':' +
      (safe % 60).toString().padStart(2, '0')
    )
  }

  const renderText = (text: string) =>
    text.split(/([A-Za-z][A-Za-z'-]+)/g).map((part, index) =>
      index % 2 ? (
        <button
          key={index}
          type="button"
          aria-label={(isVi ? 'Tra từ ' : 'Look up ') + part}
          onClick={() => setLookupWord(part)}
          className="inline cursor-help rounded hover:bg-primary/10 hover:text-primary"
        >
          {part}
        </button>
      ) : (
        part
      ),
    )

  useNavigationGuard({
    active: !isSubmitted,
    beforeUnload: false,
    onAttemptLeave: (proceed) => {
      pendingNavigationRef.current = proceed
      setShowExit(true)
    },
  })

  const back = () => {
    pendingNavigationRef.current = null
    if (isSubmitted) runBypassingNavigationGuard(onBack)
    else setShowExit(true)
  }

  const exit = async () => {
    await state.save()
    await state.persist()
    setShowExit(false)
    const proceed = pendingNavigationRef.current
    pendingNavigationRef.current = null
    if (proceed) proceed()
    else runBypassingNavigationGuard(onBack)
  }

  const handleSubmitAttempt = () => {
    void state.submit()
  }

  if (isSubmitted && attemptResult) {
    return (
      <ReadingResultView
        passage={passage}
        result={attemptResult}
        elapsedTime={elapsedTime}
        aiExplanation={aiExplanation}
        aiExplanationStatus={aiExplanationStatus}
        aiExplanationError={state.aiExplanationError}
        aiErrorCode={state.aiErrorCode}
        aiQuotaResetsAt={state.aiQuotaResetsAt}
        canRetryAi={state.canRetryAi}
        onRetryAi={() => void state.retryAi()}
        onBack={onBack}
        onComplete={onComplete}
        onRetry={onRetry}
        isRetrying={isRetrying}
        formatTime={formatTime}
        userId={userId}
      />
    )
  }

  return (
    <PracticeKeyboard
      features={['answers', 'navigate', 'save', 'submit']}
      className="flex min-h-[calc(100dvh-4rem)] w-full flex-col bg-background lg:h-[calc(100dvh-4rem)] lg:overflow-hidden"
    >
      <ReadingWorkspaceHeader
        passage={passage}
        readingType={readingType}
        questionsCount={questions.length}
        answeredCount={answeredCount}
        elapsedTime={elapsedTime}
        isReady={state.ready}
        isSubmitting={isSubmitting}
        isSubmitted={isSubmitted}
        isPending={state.pending}
        error={state.error}
        saveError={state.saveError}
        onBack={back}
        onSave={() => void state.save()}
        onSubmit={handleSubmitAttempt}
      />

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 p-3.5 sm:p-5 lg:grid-cols-12 lg:overflow-hidden">
        <ReadingPassageViewer
          passage={passage}
          readingType={readingType}
          questions={questions}
          activeQuestionIndex={activeQuestionIndex}
          userAnswers={userAnswers}
          isSubmitted={isSubmitted}
          renderText={renderText}
          onSelectQuestion={setActiveQuestionIndex}
        />

        <ReadingQuestionPanel
          questions={questions}
          activeQuestionIndex={activeQuestionIndex}
          userAnswers={userAnswers}
          answeredCount={answeredCount}
          isDisabled={
            isSubmitted || isSubmitting || state.pending || !state.ready
          }
          onSelectQuestion={setActiveQuestionIndex}
          onSelectOption={state.select}
        />
      </div>

      <DictionaryModal
        open={Boolean(lookupWord)}
        initialQuery={lookupWord}
        onOpenChange={(open) => {
          if (!open) setLookupWord('')
        }}
        onAction={(message) => {
          if (/không thể|thất bại|cần đăng nhập/i.test(message))
            toast.error(message)
          else toast.success(message)
        }}
        userId={userId}
      />

      <PracticeExitConfirmModal
        isOpen={showExit}
        onClose={() => {
          pendingNavigationRef.current = null
          setShowExit(false)
        }}
        onConfirmExit={() => void exit()}
        title={isVi ? 'Rời khỏi bài luyện đọc?' : 'Leave Reading Practice?'}
        description={
          isVi
            ? 'Bài đọc này chưa được nộp. Nếu thoát hoặc chuyển tab ngay bây giờ, bạn sẽ cần bắt đầu lượt mới khi quay lại.'
            : 'This reading passage has not been submitted yet. If you leave now, you will need to start a new attempt when you return.'
        }
        savedNotice={
          isVi
            ? 'Hãy nhấn Nộp bài trước khi rời đi để hệ thống chấm điểm và lưu kết quả vào Lịch sử làm bài.'
            : 'Submit your answers before leaving so your score is recorded in Attempt History.'
        }
        confirmText={isVi ? 'Thoát bài đọc' : 'Exit Reading'}
      />
    </PracticeKeyboard>
  )
}
