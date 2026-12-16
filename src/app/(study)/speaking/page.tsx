// Trang luyện nói tiếng Anh với phòng thu âm và phản hồi đánh giá AI.
'use client'
import { PracticeDailyLimitNotice } from '@/features/practice/components/practice.daily.limit.notice'

import { PracticeGradingJobs } from '@/features/practice/components/practice.grading.jobs'
import { useState, useCallback } from 'react'
import { useNavigate, useSearchParams } from '@/lib/navigation'
import { SpeakingExerciseList } from '@/features/practice/components/speaking.exercise.list'
import { SpeakingWorkspace } from '@/features/practice/components/speaking.workspace'
import { SpeakingResult } from '@/features/practice/components/speaking.result'
import { SpeakingHistory } from '@/features/practice/components/speaking.history'
import { useSpeakingWorkspace } from '@/features/practice/hooks/use.speaking.workspace'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/button'
import { TabIndicator, TabPanelContent } from '@/components/motion/tab.transition'
import { CardsGridSkeleton, TableListSkeleton } from '@/components/skeletons/page.skeleton'

export default function SpeakingAppPage() {
  const {
    pendingSpeaking, retryPendingSpeaking,
    view,
    exerciseList,
    selectedExercise,
    selectedTier,
    currentSubmission,
    paginatedHistoryAttempts,
    historyPage,
    historyTotal,
    historyTotalPages,
    historySort,
    handleHistoryPage,
    handleHistorySort,
    recordingState,
    setRecordingState,
    handleGoList,
    handleGoHistory,
    handleSelectExercise,
    handleViewSubmission,
    handleSubmitRecording,
    handleBackgroundExit,
    handlePracticeAgain,
    handleNextExercise,
    isSubmitting, gradingProgress,
    isLoadingExercises, exercisesError, refetchExercises,
    isLoadingHistory, historyError, refetchHistory,
  } = useSpeakingWorkspace()
  const { i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const [practiceFocus, setPracticeFocus] = useState('')
  const searchParams = useSearchParams()
  const navigate = useNavigate()
  const requestedExercise = searchParams?.get('exercise_id'), requestedFocus = searchParams?.get('focus')?.slice(0, 1500) || ''
  const requestedContextId = searchParams?.get('context_id') || ''
  const requestedGrammarId = searchParams?.get('grammar_knowledge_id') || ''
  const requestedExerciseType = searchParams?.get('exercise_type') || ''
  const requestedTopicName = searchParams?.get('topic_name') || ''

  const syncUrlFilters = useCallback((patch: {
    context_id?: string | null
    grammar_knowledge_id?: string | null
    exercise_type?: string | null
    topic_name?: string | null
  }) => {
    const next = new URLSearchParams(searchParams?.toString() || '')
    for (const [key, value] of Object.entries(patch)) {
      if (!value) next.delete(key)
      else next.set(key, value)
    }
    const qs = next.toString()
    navigate(qs ? `/speaking?${qs}` : '/speaking', { replace: true })
  }, [searchParams, navigate])

  if (view === 'home' || view === 'list' || view === 'history') {
    const history = view === 'history'
    const loading = history ? isLoadingHistory : isLoadingExercises
    const error = history ? historyError : exercisesError
    return (
      <main className="w-full space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">
          {vi ? 'Luyện nói' : 'Speaking'}
        </h1>
        <nav role="tablist" aria-label={vi ? 'Điều hướng Speaking' : 'Speaking navigation'} className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-border bg-surface p-1.5 shadow-2xs">
          <button
            type="button"
            role="tab"
            aria-selected={!history}
            onClick={handleGoList}
            className={`relative rounded-xl px-4 py-2 text-xs font-bold transition-colors duration-150 sm:text-sm cursor-pointer ${
              !history
                ? 'text-white'
                : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
            }`}
          >
            {!history && (
              <TabIndicator layoutId="speaking-view-tab" className="bg-primary shadow-xs" />
            )}
            <span className="relative z-10">{vi ? 'Danh sách bài nói' : 'Speaking exercises'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={history}
            onClick={handleGoHistory}
            className={`relative rounded-xl px-4 py-2 text-xs font-bold transition-colors duration-150 sm:text-sm cursor-pointer ${
              history
                ? 'text-white'
                : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
            }`}
          >
            {history && (
              <TabIndicator layoutId="speaking-view-tab" className="bg-primary shadow-xs" />
            )}
            <span className="relative z-10">{vi ? 'Lịch sử làm bài' : 'Submission history'}</span>
          </button>
        </nav>
        <PracticeDailyLimitNotice skill="SPEAKING" />
        <PracticeGradingJobs skill="SPEAKING" />
        <TabPanelContent activeKey={history ? 'history' : 'list'}>
        <div aria-live="polite" aria-busy={loading}>
          {loading ? (history ? <TableListSkeleton rows={5} /> : <CardsGridSkeleton count={6} />) : error ? (
            <div role="alert" className="space-y-3 rounded-xl border border-border p-4">
              <p>{error.message}</p>
              <Button variant="outline" onClick={() => void (history ? refetchHistory() : refetchExercises())}>{vi ? 'Thử lại' : 'Retry'}</Button>
            </div>
          ) : history ? (
            <SpeakingHistory
              embedded
              attempts={paginatedHistoryAttempts}
              exercises={exerciseList}
              onBack={handleGoList}
              onViewAttempt={handleViewSubmission}
              sortBy={historySort}
              onSortChange={handleHistorySort}
              serverPagination={{
                currentPage: historyPage,
                totalPages: historyTotalPages,
                totalItems: historyTotal,
                onPageChange: handleHistoryPage,
              }}
            />
          ) : (
            <div className="space-y-4">
              {(requestedContextId || requestedGrammarId) && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm">
                  <span>
                    {exerciseList.length > 0
                      ? (vi ? `Đang lọc ${exerciseList.length} bài nói phù hợp${requestedTopicName ? ` (${requestedTopicName})` : ''}.` : `Showing ${exerciseList.length} matching speaking exercises${requestedTopicName ? ` (${requestedTopicName})` : ''}.`)
                      : (vi ? `Chưa có bài nói nào khớp bộ lọc${requestedTopicName ? ` (${requestedTopicName})` : ''}.` : `No speaking exercises match the selected filters${requestedTopicName ? ` (${requestedTopicName})` : ''}.`)}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => syncUrlFilters({ context_id: null, grammar_knowledge_id: null, exercise_type: null, topic_name: null })}
                  >
                    {vi ? 'Xem tất cả' : 'Show all'}
                  </Button>
                </div>
              )}
              <SpeakingExerciseList
                embedded
                exercises={exerciseList}
                initialContextId={requestedContextId}
                initialGrammarId={requestedGrammarId}
                initialTypeFilter={requestedExerciseType}
                onUrlFiltersChange={syncUrlFilters}
                onSelectExercise={(exercise) => {
                  setPracticeFocus(requestedExercise === exercise.id ? requestedFocus : '')
                  handleSelectExercise(exercise)
                }}
                onBack={handleGoList}
              />
            </div>
          )}
        </div>
        </TabPanelContent>
      </main>
    )
  }

  switch (view) {
    case 'workspace':
      if (!selectedExercise) return null
      return (
        <div className="space-y-4">
        {practiceFocus && <aside className="mx-4 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm"><strong>{vi ? 'Trọng tâm ôn tập của bạn: ' : 'Your review focus: '}</strong>{practiceFocus}<p className="mt-2 text-text-secondary">{vi ? 'Luyện riêng phần này trước, sau đó thu lại bài theo đề để hệ thống kiểm tra tiến bộ.' : 'Practice this point first, then record the original task again to check progress.'}</p></aside>}
        <SpeakingWorkspace
          exercise={selectedExercise}
          initialTier={selectedTier}
          recordingState={recordingState}
          onUpdateRecording={setRecordingState}
          onSubmit={handleSubmitRecording}
          onBack={handleGoList}
          onBackgroundExit={handleBackgroundExit}
          isSubmitting={isSubmitting}
          gradingProgress={gradingProgress}
        />
        </div>
      )

    case 'result':
      if (!currentSubmission || !selectedExercise) return null
      return (
        <SpeakingResult
          submission={currentSubmission}
          exercise={selectedExercise}
          onBack={handleGoList}
          onPracticeAgain={handlePracticeAgain}
          onPracticeIssue={issue => { setPracticeFocus(issue.practice); handlePracticeAgain() }}
          onNextExercise={handleNextExercise}
        />
      )

    default:
      return null
  }
}
