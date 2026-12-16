// Trang luyện viết tiếng Anh với chủ đề đa dạng, lưu bản nháp và chấm điểm bài luận AI.
'use client'
import { PracticeDailyLimitNotice } from '@/features/practice/components/practice.daily.limit.notice'

import { useCallback, useEffect, useRef, useState } from 'react'
import { PracticeGradingJobs } from '@/features/practice/components/practice.grading.jobs'
import { WritingExerciseList } from '@/features/practice/components/writing.exercise.list'
import { WritingExerciseDetail } from '@/features/practice/components/writing.exercise.detail'
import { WritingWorkspace } from '@/features/practice/components/writing.workspace'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { WritingResult } from '@/features/practice/components/writing.result'
import { WritingHistory } from '@/features/practice/components/writing.history'
import { useWritingWorkspace } from '@/features/practice/hooks/use.writing.workspace'
import {
  WRITING_DRAFT_EVENT,
  getWritingDraftLimit,
  isWritingVipUser,
  listWritingDrafts,
  removeWritingDraftMeta,
  type WritingDraftSummary,
} from '@/features/practice/lib/writing-drafts'
import { useTranslation } from 'react-i18next'
import { AlertCircle, X, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/button'
import { TabIndicator, TabPanelContent } from '@/components/motion/tab.transition'
import { PageContentSkeleton, TableListSkeleton } from '@/components/skeletons/page.skeleton'
import { useNavigate, useSearchParams } from '@/lib/navigation'

function LoadingState() {
  return <PageContentSkeleton />
}

function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'

  return (
    <div className="flex h-[60vh] w-full items-center justify-center">
      <div className="flex flex-col items-center gap-4 text-center">
        <AlertCircle className="h-10 w-10 text-red-500" />
        <p className="text-[14px] text-text-secondary">{message}</p>
        {onRetry && (
          <Button onClick={onRetry} className="bg-primary hover:bg-primary-hover">
            {isVietnamese ? 'Thử lại' : 'Retry'}
          </Button>
        )}
      </div>
    </div>
  )
}

export default function WritingAppPage() {
  const authUser = useAuthStore(state => state.user)
  const draftOwner = authUser?.user_id
  const isVipUser = isWritingVipUser(authUser)
  const draftLimit = getWritingDraftLimit(authUser)
  const {
    reviewSessionId,
    currentView,
    exerciseList,
    selectedExercise,
    currentSubmission,
    historySubmissions,
    historyPage,
    historyTotal,
    historyTotalPages,
    historyStandard,
    historyLevel,
    historySort,
    handleHistoryStandardChange,
    handleHistoryLevelChange,
    handleHistorySortChange,
    isLoadingHistory,
    historyError,
    refetchHistory,
    draftContent,
    attemptId,
    draftVersion,
    timeSeconds,
    isLoading,
    error,
    handleGoHome,
    handleGoExercises,
    handleGoHistory,
    handleHistoryPage,
    handleBackFromResult,
    handleSelectExercise,
    handleStartWriting,
    handleSaveDraft,
    handleSubmitWriting,
    handleBackgroundExit,
    handleViewSubmission,
    handlePracticeAgain,
    handleNextExercise,
  } = useWritingWorkspace()
  const { i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const searchParams = useSearchParams()
  const navigate = useNavigate()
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
    navigate(qs ? `/writing?${qs}` : '/writing', { replace: true })
  }, [searchParams, navigate])
  const [drafts, setDrafts] = useState<WritingDraftSummary[]>([])
  const draftScrollRef = useRef<HTMLDivElement | null>(null)
  const exerciseListRef = useRef(exerciseList)
  exerciseListRef.current = exerciseList
  const exerciseIdsKey = exerciseList.map((item) => item.id).join(',')

  const scrollDrafts = (direction: 'left' | 'right') => {
    const el = draftScrollRef.current
    if (!el) return
    el.scrollBy({ left: direction === 'left' ? -300 : 300, behavior: 'smooth' })
  }

  useEffect(() => {
    const syncDrafts = () => {
      const next = listWritingDrafts(draftOwner, exerciseListRef.current, draftLimit)
      setDrafts((prev) => {
        if (
          prev.length === next.length &&
          prev.every(
            (item, idx) =>
              item.key === next[idx].key &&
              item.wordCount === next[idx].wordCount &&
              item.updatedAt === next[idx].updatedAt,
          )
        ) {
          return prev
        }
        return next
      })
    }
    syncDrafts()
    window.addEventListener('storage', syncDrafts)
    window.addEventListener(WRITING_DRAFT_EVENT, syncDrafts)
    return () => {
      window.removeEventListener('storage', syncDrafts)
      window.removeEventListener(WRITING_DRAFT_EVENT, syncDrafts)
    }
  }, [draftOwner, draftLimit, exerciseIdsKey])

  if (error) {
    return <ErrorState message={error} onRetry={handleGoHome} />
  }

  if (isLoading) {
    return <LoadingState />
  }

  if (currentView === 'exercises' || currentView === 'history' || currentView === 'home') {
    const history = currentView === 'history'
    return (
      <main className="w-full space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">
          {vi ? 'Luyện viết' : 'Writing'}
        </h1>
        <nav role="tablist" aria-label={vi ? 'Điều hướng Writing' : 'Writing navigation'} className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-border bg-surface p-1.5 shadow-2xs">
          <button
            type="button"
            role="tab"
            aria-selected={!history}
            onClick={handleGoExercises}
            className={`relative rounded-xl px-4 py-2 text-xs font-bold transition-colors duration-150 sm:text-sm cursor-pointer ${
              !history
                ? 'text-white'
                : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
            }`}
          >
            {!history && (
              <TabIndicator layoutId="writing-view-tab" className="bg-primary shadow-xs" />
            )}
            <span className="relative z-10">{vi ? 'Danh sách bài viết' : 'Writing exercises'}</span>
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
              <TabIndicator layoutId="writing-view-tab" className="bg-primary shadow-xs" />
            )}
            <span className="relative z-10">{vi ? 'Lịch sử làm bài' : 'Submission history'}</span>
          </button>
        </nav>
        <PracticeDailyLimitNotice skill="WRITING" />
        <PracticeGradingJobs skill="WRITING" />
        <TabPanelContent activeKey={history ? 'history' : 'exercises'}>
        {history ? (
          <div aria-live="polite" aria-busy={isLoadingHistory}>
            {isLoadingHistory ? (
              <TableListSkeleton rows={5} />
            ) : historyError ? (
              <div role="alert" className="space-y-3 rounded-xl border border-border p-4">
                <p>{historyError}</p>
                <Button variant="outline" onClick={() => void refetchHistory()}>{vi ? 'Thử lại' : 'Retry'}</Button>
              </div>
            ) : (
              <WritingHistory
                embedded
                submissions={historySubmissions}
                exercises={exerciseList}
                onBack={handleGoExercises}
                onViewSubmission={handleViewSubmission}
                standardFilter={historyStandard}
                onStandardFilterChange={handleHistoryStandardChange}
                levelFilter={historyLevel}
                onLevelFilterChange={handleHistoryLevelChange}
                sortBy={historySort}
                onSortChange={handleHistorySortChange}
                serverPagination={{
                  currentPage: historyPage,
                  totalPages: historyTotalPages,
                  totalItems: historyTotal,
                  onPageChange: handleHistoryPage,
                }}
              />
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {(requestedContextId || requestedGrammarId) && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm">
                <span>
                  {exerciseList.length > 0
                    ? (vi ? `Đang lọc ${exerciseList.length} bài viết phù hợp${requestedTopicName ? ` (${requestedTopicName})` : ''}.` : `Showing ${exerciseList.length} matching writing exercises${requestedTopicName ? ` (${requestedTopicName})` : ''}.`)
                    : (vi ? `Chưa có bài viết nào khớp bộ lọc${requestedTopicName ? ` (${requestedTopicName})` : ''}.` : `No writing exercises match the selected filters${requestedTopicName ? ` (${requestedTopicName})` : ''}.`)}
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
            {drafts.length > 0 && (
              <section aria-label={vi ? 'Phiên Writing đang làm' : 'In-progress writing drafts'} className="rounded-xl border border-border bg-card p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-text-primary">
                      {vi ? 'Tiếp tục phiên đang làm' : 'Continue unfinished writing'}
                    </h2>
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                      {drafts.length}/{draftLimit}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-text-tertiary">
                      {isVipUser
                        ? (vi ? `VIP · Tối đa ${draftLimit} bản nháp` : `VIP · Max ${draftLimit} drafts`)
                        : (vi ? `Miễn phí · Tối đa ${draftLimit} bài (VIP: 10)` : `Free · Max ${draftLimit} (VIP: 10)`)}
                    </span>
                    {drafts.length >= 4 && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={vi ? 'Cuộn trái' : 'Scroll left'}
                          onClick={() => scrollDrafts('left')}
                          className="rounded-md border border-border bg-surface-subtle p-1 text-text-secondary hover:border-primary/40 hover:text-primary cursor-pointer"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={vi ? 'Cuộn phải' : 'Scroll right'}
                          onClick={() => scrollDrafts('right')}
                          className="rounded-md border border-border bg-surface-subtle p-1 text-text-secondary hover:border-primary/40 hover:text-primary cursor-pointer"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <div
                  ref={draftScrollRef}
                  className="flex flex-nowrap gap-2.5 overflow-x-auto scroll-smooth pb-1"
                >
                  {drafts.map((draft) => {
                    const savedDate = new Date(draft.updatedAt)
                    const timeStr = savedDate.toLocaleTimeString(vi ? 'vi-VN' : 'en-US', { hour: '2-digit', minute: '2-digit' })
                    const dateStr = savedDate.toLocaleDateString(vi ? 'vi-VN' : 'en-US', { day: '2-digit', month: '2-digit' })
                    return (
                      <div
                        key={draft.key}
                        className="group flex w-[260px] sm:w-[290px] shrink-0 items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-2 transition-colors hover:border-primary/40 hover:bg-primary/5"
                      >
                        <button
                          type="button"
                          onClick={() => navigate(draft.url)}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <p className="truncate text-xs font-semibold text-text-primary group-hover:text-primary">
                            {draft.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-text-tertiary">
                            {[draft.level, `${draft.wordCount} ${vi ? 'từ' : 'words'}`, `${timeStr} · ${dateStr}`]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </button>
                        <button
                          type="button"
                          aria-label={vi ? `Xóa bản nháp ${draft.title}` : `Discard draft ${draft.title}`}
                          onClick={() => removeWritingDraftMeta(draft.key)}
                          className="shrink-0 rounded p-1 text-text-tertiary hover:bg-error/10 hover:text-error cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}
            <WritingExerciseList
              embedded
              exercises={exerciseList}
              initialContextId={requestedContextId}
              initialGrammarId={requestedGrammarId}
              initialTypeFilter={requestedExerciseType}
              onUrlFiltersChange={syncUrlFilters}
              onSelectExercise={handleSelectExercise}
              onBack={handleGoHome}
            />
          </div>
        )}
        </TabPanelContent>
      </main>
    )
  }

  switch (currentView) {

    case 'detail':
      if (!selectedExercise) {
        return <LoadingState />
      }
      return (
        <WritingExerciseDetail
          exercise={selectedExercise}
          onStart={(timeSecs) => handleStartWriting(selectedExercise, timeSecs)}
          onBack={handleGoExercises}
        />
      )

    case 'workspace':
      if (!selectedExercise) {
        return <LoadingState />
      }
      return (
        <WritingWorkspace
          key={`${draftOwner}:${selectedExercise.id}:${reviewSessionId || attemptId || 'practice'}`}
          attemptId={attemptId}
          exercise={selectedExercise}
          reviewSessionId={reviewSessionId}
          initialContent={draftContent}
          versionNumber={draftVersion}
          timeLimitSeconds={timeSeconds}
          onSaveDraft={handleSaveDraft}
          onSubmit={handleSubmitWriting}
          onBack={handleGoExercises}
          onBackgroundExit={handleBackgroundExit}
        />
      )

    case 'result':
      if (!currentSubmission || !selectedExercise) {
        return <LoadingState />
      }
      return (
        <WritingResult
          submission={currentSubmission}
          exercise={selectedExercise}
          onBack={handleBackFromResult}
          onTryAgain={handlePracticeAgain}
          onNextExercise={handleNextExercise}
          onViewHistory={handleGoHistory}
        />
      )

    default:
      return null
  }
}
