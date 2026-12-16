// Không gian luyện tập ngữ pháp tương tác toàn chiều rộng và điều phối màn hình kết quả phiên luyện tập.
'use client'

import { useState, useMemo, useRef } from 'react'
import { PracticeKeyboard } from '@/features/practice/components/practice.keyboard'
import { runBypassingNavigationGuard, useNavigationGuard } from '@/lib/navigation.guard'
import { useGrammarSession } from '@/features/practice/hooks/use.grammar.session'
import { GrammarWorkspaceHeader } from '@/features/practice/components/grammar.workspace.header'
import { GrammarQuestionStage } from '@/features/practice/components/grammar.question.stage'
import { GrammarSessionSidebar } from '@/features/practice/components/grammar.session.sidebar'
import { GrammarResultView } from '@/features/practice/components/grammar.result.view'
import { PracticeExitConfirmModal } from '@/features/practice/components/practice.exit-confirm.modal'
import {
  cleanGrammarExplanation,
  tokenizeOrderingAnswer,
} from '@/features/practice/lib/grammar.result.helpers'
import { Button } from '@/components/button'
import type {
  GrammarSession,
  GrammarQuestionItem,
} from '@/features/practice/types/grammar-practice'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface GrammarWorkspaceProps {
  session: GrammarSession
  userId?: string
  onClose: () => void
  onRetry: () => void
  backLabel?: string
}

export function GrammarWorkspace({
  session,
  userId,
  onClose,
  onRetry,
  backLabel,
}: GrammarWorkspaceProps) {
  useUiLanguage()
  const state = useGrammarSession(session, userId)
  const {
    index: currentIndex,
    currentAnswer,
    result: sessionResult,
    submitting: isSubmitting,
  } = state
  const [showExitConfirm, setShowExitConfirm] = useState(false)
  const pendingNavigationRef = useRef<(() => void) | null>(null)
  const [exitError, setExitError] = useState('')
  const currentQuestion: GrammarQuestionItem | undefined =
    session.questions[currentIndex]
  const totalQuestions = session.total_questions
  const checkedState = {
    isChecked: Boolean(state.checked),
    isCorrect: state.checked?.is_correct || false,
  }
  const reorderSelectedWords = useMemo(
    () =>
      tokenizeOrderingAnswer(
        currentAnswer,
        currentQuestion?.ordering_items || [],
      ),
    [currentAnswer, currentQuestion?.ordering_items],
  )
  const locked =
    !state.ready ||
    state.checking ||
    isSubmitting ||
    state.pending ||
    checkedState.isChecked

  useNavigationGuard({
    active: !sessionResult,
    beforeUnload: false,
    onAttemptLeave: (proceed) => {
      pendingNavigationRef.current = proceed
      state.setPaused(true)
      setShowExitConfirm(true)
    },
  })

  const handleInitiateExit = () => {
    pendingNavigationRef.current = null
    if (sessionResult) runBypassingNavigationGuard(onClose)
    else {
      state.setPaused(true)
      setShowExitConfirm(true)
    }
  }

  const handleResume = () => {
    pendingNavigationRef.current = null
    state.setPaused(false)
    setShowExitConfirm(false)
  }

  const handleConfirmExit = async () => {
    try {
      await state.exit()
      setShowExitConfirm(false)
      const proceed = pendingNavigationRef.current
      pendingNavigationRef.current = null
      if (proceed) {
        proceed()
      } else {
        runBypassingNavigationGuard(onClose)
      }
    } catch {
      pendingNavigationRef.current = null
      setExitError(
        tUi('Chưa đồng bộ được bản nháp. Hãy thử lại hoặc tiếp tục làm bài.'),
      )
      setShowExitConfirm(false)
      state.setPaused(false)
    }
  }

  const handleSelectWord = (word: string) =>
    state.change([...reorderSelectedWords, word].join(' '))

  const handleRemoveWord = (index: number) =>
    state.change(
      reorderSelectedWords.filter((_word, i) => i !== index).join(' '),
    )

  const handleResetReorder = () => state.change('')

  const handleCheckAnswer = () => {
    void state.check()
  }

  const handleNextOrFinish = () => {
    if (currentIndex < totalQuestions - 1) state.next()
    else void state.submit()
  }

  if (!currentQuestion) {
    return (
      <p role="alert">
        {tUi('Phiên không có câu hỏi.')} <Button onClick={onClose}>{tUi('Quay lại')}</Button>
      </p>
    )
  }

  if (sessionResult) {
    return (
      <GrammarResultView
        session={session}
        result={sessionResult}
        totalSeconds={state.seconds}
        onRetry={onRetry}
        onClose={onClose}
        backLabel={backLabel}
      />
    )
  }

  const cleanedExplanation = cleanGrammarExplanation(
    state.checked?.explanation_vi || state.checked?.explanation,
    state.checked?.correct_answer,
  )

  const checkedList = Object.values(state.checkedMap)
  const correctCount = checkedList.filter((item) => item.is_correct).length
  const incorrectCount = checkedList.length - correctCount

  return (
    <PracticeKeyboard
      enterMode
      features={['answers', 'navigate', 'check', 'submit']}
      className="w-full space-y-5"
    >
      <GrammarWorkspaceHeader
        session={session}
        currentIndex={currentIndex}
        totalQuestions={totalQuestions}
        correctCount={correctCount}
        incorrectCount={incorrectCount}
        seconds={state.seconds}
        backLabel={backLabel}
        isExitDisabled={!state.ready || state.checking || isSubmitting}
        error={state.error || exitError}
        saveError={state.saveError}
        onExitClick={handleInitiateExit}
        onRetrySave={() => void state.save().catch(() => {})}
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <GrammarQuestionStage
          currentIndex={currentIndex}
          totalQuestions={totalQuestions}
          currentQuestion={currentQuestion}
          currentAnswer={currentAnswer}
          reorderSelectedWords={reorderSelectedWords}
          checked={state.checked}
          cleanedExplanation={cleanedExplanation}
          locked={locked}
          isReady={state.ready}
          isChecking={state.checking}
          isSubmitting={isSubmitting}
          isPending={state.pending}
          onChangeAnswer={state.change}
          onSelectWord={handleSelectWord}
          onRemoveWord={handleRemoveWord}
          onResetReorder={handleResetReorder}
          onCheckAnswer={handleCheckAnswer}
          onNextOrFinish={handleNextOrFinish}
          onRetrySubmit={() => void state.submit()}
        />

        <GrammarSessionSidebar
          session={session}
          currentIndex={currentIndex}
          currentQuestion={currentQuestion}
          checkedMap={state.checkedMap}
        />
      </div>

      <PracticeExitConfirmModal
        isOpen={showExitConfirm}
        onClose={handleResume}
        onConfirmExit={handleConfirmExit}
        title={tUi('Tạm dừng bài luyện ngữ pháp?')}
        description={tUi('Đồng hồ đếm thời gian đang được tạm ngưng. Bạn có chắc muốn dừng bài luyện tập ngữ pháp này?')}
        savedNotice={tUi('Đáp án và thời gian được lưu trên hệ thống — bạn có thể mở lại tại tab Lịch sử (Đang làm) để làm tiếp. Câu sai chỉ ghi vào Sổ tay lỗi sai sau khi nộp bài.')}
        confirmText={tUi('Lưu & Thoát')}
      />
    </PracticeKeyboard>
  )
}
