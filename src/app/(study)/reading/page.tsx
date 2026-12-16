// Màn hình chính phân hệ Reading Practice với 4 danh mục phụ và danh sách bài đọc hỗ trợ đa ngôn ngữ.
'use client'
import { PracticeDailyLimitNotice } from '@/features/practice/components/practice.daily.limit.notice'

import { Suspense, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { CheckCircle2, Sparkles, X } from 'lucide-react'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/button'
import { AppSelect } from '@/components/select'
import { Pagination } from '@/components/pagination'
import { TabIndicator, TabPanelContent } from '@/components/motion/tab.transition'
import { CardsGridSkeleton, PageContentSkeleton } from '@/components/skeletons/page.skeleton'
import { ReadingPassageCard } from '@/features/practice/components/reading.passage.card'
import { ReadingModeCards } from '@/features/practice/components/reading.mode.cards'
import { PracticeFilterBar } from '@/features/practice/components/practice.filter.bar'
import { ReadingWorkspace } from '@/features/practice/components/reading.workspace'
import {
  PracticeHistorySection,
  PracticeHistoryItemCard,
  resolveHistoryScoreTone,
} from '@/features/practice/components/practice.history.shared'
import {
  formatReadingSkillLabel,
  formatReadingTypeLabel,
  normalizeReadingTypeAlias,
  resolveReadingTabFromSearch,
} from '@/features/practice/lib/reading-display'
import { formatDimensionName } from '@/features/progress/components/progress.helpers'
import { readingPracticeService } from '@/features/practice/services/reading-practice.service'
import { useLanguage } from '@/hooks/use.language'
import { toast } from '@/store/toast.store'
import type {
  ReadingHistorySort,
  ReadingPassage,
  ReadingType,
  TimerPresetMode,
} from '@/features/practice/types/reading'

const ITEMS_PER_PAGE = 9
const HISTORY_PAGE_SIZE = 10
const CEFR_OPTIONS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
const DIFFICULTY_OPTIONS = ['EASY', 'MEDIUM', 'HARD'] as const

export default function ReadingPracticePage() {
  return (
    <Suspense fallback={<PageContentSkeleton />}>
      <ReadingPractice />
    </Suspense>
  )
}

function ReadingPractice() {
  const params = useSearchParams()
  const queryClient = useQueryClient()
  const { isVietnamese } = useLanguage()
  const isVi = isVietnamese

  const userId = useAuthStore((state) => state.user?.user_id)
  const activeTab: ReadingType = resolveReadingTabFromSearch(params)
  const selectedContextId = params.get('context_id') || null
  const selectedGrammarId = params.get('grammar_knowledge_id') || null
  const cefrFilterParam = params.get('cefr_level') || 'all'
  const cefrFilter = CEFR_OPTIONS.includes(cefrFilterParam as (typeof CEFR_OPTIONS)[number])
    ? cefrFilterParam
    : 'all'
  const difficultyFilterParam = (params.get('difficulty_level') || 'all').toUpperCase()
  const difficultyFilter = DIFFICULTY_OPTIONS.includes(difficultyFilterParam as (typeof DIFFICULTY_OPTIONS)[number])
    ? difficultyFilterParam
    : 'all'
  const topicNameParam = params.get('topic_name') || ''
  const skillFilterParam = params.get('exercise_type') || ''
  const isSkillTabAlias = Boolean(normalizeReadingTypeAlias(skillFilterParam))
  const formattedTopicBannerName = topicNameParam
    ? formatDimensionName(topicNameParam, isVi)
    : ''
  const showDeepLinkBanner = Boolean(
    formattedTopicBannerName || (skillFilterParam && !isSkillTabAlias),
  )
  const pageParam = Number(params.get('page') || 1)
  const currentPage = Number.isSafeInteger(pageParam) && pageParam > 0 ? pageParam : 1
  const sessionId = params.get('session')
  const attemptId = params.get('attempt')
  const historyView = params.get('view') === 'history'

  const [historyTypeFilter, setHistoryTypeFilter] = useState<string>('all')
  const [historySortBy, setHistorySortBy] = useState<ReadingHistorySort>('recent')
  const [searchQuery, setSearchQuery] = useState('')
  const [isStarting, setIsStarting] = useState(false)
  const [error, setError] = useState('')
  const startRef = useRef<{ key: string; id: string } | null>(null)
  const startingRef = useRef(false)

  const navigate = (patch: Record<string, string | null>, options?: { scroll?: boolean }) => {
    const next = new URLSearchParams(params.toString())
    for (const [name, value] of Object.entries(patch)) {
      if (value === null) next.delete(name)
      else next.set(name, value)
    }
    const query = next.toString()
    const targetUrl = query ? `/reading?${query}` : '/reading'
    const isRouteViewChange = 'session' in patch || 'attempt' in patch || 'view' in patch
    if (isRouteViewChange) {
      window.history.pushState(null, '', targetUrl)
      if (options?.scroll !== false) {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    } else {
      window.history.replaceState(null, '', targetUrl)
    }
  }

  const login = () =>
    window.dispatchEvent(new CustomEvent('lingosphere:open-auth-modal'))

  const catalog = useQuery({
    queryKey: ['reading-passages', activeTab, selectedContextId, selectedGrammarId, cefrFilter, difficultyFilter, currentPage, ITEMS_PER_PAGE],
    queryFn: () =>
      readingPracticeService.getPassages({
        reading_type: activeTab,
        context_id: selectedContextId || undefined,
        grammar_knowledge_id: selectedGrammarId || undefined,
        cefr_level: cefrFilter === 'all' ? undefined : cefrFilter,
        difficulty_level: difficultyFilter === 'all' ? undefined : difficultyFilter,
        page: currentPage,
        limit: ITEMS_PER_PAGE,
      }),
    enabled: !sessionId && !attemptId && !historyView,
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  })

  const session = useQuery({
    queryKey: ['reading-session', userId, sessionId],
    queryFn: () => readingPracticeService.getSession(sessionId!),
    enabled: Boolean(userId && sessionId),
    retry: false,
    refetchOnWindowFocus: false,
  })

  const review = useQuery({
    queryKey: ['reading-review', userId, attemptId],
    queryFn: () => readingPracticeService.reviewAttempt(attemptId!),
    enabled: Boolean(userId && attemptId),
    retry: false,
  })

  const history = useQuery({
    queryKey: ['reading-history', userId, historyTypeFilter, historySortBy, currentPage, HISTORY_PAGE_SIZE],
    queryFn: () =>
      readingPracticeService.getAttemptHistoryPage({
        reading_type: historyTypeFilter === 'all' ? undefined : historyTypeFilter,
        sort: historySortBy,
        page: currentPage,
        limit: HISTORY_PAGE_SIZE,
      }),
    enabled: Boolean(userId && historyView),
    staleTime: 30_000,
  })

  const home = () => {
    void queryClient.invalidateQueries({ queryKey: ['reading-active'] })
    void queryClient.invalidateQueries({ queryKey: ['reading-history'] })
    navigate({ session: null, attempt: null })
  }

  const begin = async (mode: TimerPresetMode | 'UNTIMED', targetPassage: ReadingPassage) => {
    if (!targetPassage || startingRef.current) return
    if (!userId) {
      login()
      return
    }
    startingRef.current = true
    setIsStarting(true)
    setError('')
    const key = targetPassage._id + ':' + mode
    if (startRef.current?.key !== key)
      startRef.current = { key, id: crypto.randomUUID() }
    try {
      const result = await readingPracticeService.startSession({
        passage_id: targetPassage._id,
        time_mode: 'UNTIMED',
        session_key: startRef.current.id,
      })
      queryClient.setQueryData(
        ['reading-session', userId, result.session_id],
        result
      )
      void queryClient.invalidateQueries({ queryKey: ['reading-active'] })
      navigate({ session: result.session_id, attempt: null, view: null })
      startRef.current = null
    } catch (err) {
      const errMsg =
        err instanceof Error
          ? err.message
          : (isVi ? 'Chưa mở được phiên luyện. Hãy thử lại.' : 'Failed to start practice session. Please try again.')
      setError(errMsg)
      toast.error(errMsg)
    } finally {
      startingRef.current = false
      setIsStarting(false)
    }
  }

  if (sessionId || attemptId) {
    if (!userId)
      return (
        <main className="p-6">
          <p>{isVi ? 'Đăng nhập để mở bài Reading của bạn.' : 'Sign in to access your Reading passage.'}</p>
          <Button onClick={login}>{isVi ? 'Đăng nhập' : 'Sign In'}</Button>
        </main>
      )
    const query = sessionId ? session : review
    if (query.isPending)
      return (
        <p role="status" className="p-6">
          {isVi ? 'Đang tải bài Reading…' : 'Loading Reading passage…'}
        </p>
      )
    if (query.error)
      return (
        <main role="alert" className="p-6">
          <p>{query.error.message}</p>
          <Button onClick={() => void query.refetch()}>{isVi ? 'Thử lại' : 'Retry'}</Button>
          <Button onClick={home}>{isVi ? 'Về danh sách' : 'Back to list'}</Button>
        </main>
      )
    if (sessionId && session.data)
      return (
        <ReadingWorkspace
          key={userId + sessionId}
          passage={session.data.passage}
          session={session.data}
          timeLimitSeconds={session.data.time_limit_seconds}
          onBack={home}
          onComplete={home}
          onRetry={() => void begin('UNTIMED', session.data.passage)}
          isRetrying={isStarting}
        />
      )
    if (attemptId && review.data)
      return (
        <ReadingWorkspace
          key={userId + attemptId}
          passage={review.data.passage}
          initialResult={review.data.result}
          timeLimitSeconds={0}
          onBack={home}
          onComplete={home}
          onRetry={() => void begin('UNTIMED', review.data.passage)}
          isRetrying={isStarting}
        />
      )
  }

  return (
    <main className="w-full space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">
        {isVi ? 'Luyện đọc' : 'Reading'}
      </h1>
      <PracticeDailyLimitNotice skill="READING" />
      <nav role="tablist" aria-label={isVi ? 'Điều hướng Reading' : 'Reading navigation'} className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-border bg-surface p-1.5 shadow-2xs">
        <button
          type="button"
          role="tab"
          aria-selected={!historyView}
          onClick={() => navigate({ view: null, page: null })}
          className={`relative rounded-xl px-4 py-2 text-xs font-bold transition-colors duration-150 sm:text-sm cursor-pointer ${
            !historyView
              ? 'text-white'
              : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
          }`}
        >
          {!historyView && (
            <TabIndicator layoutId="reading-view-tab" className="bg-primary shadow-xs" />
          )}
          <span className="relative z-10">{isVi ? 'Danh sách bài đọc' : 'Reading Passages'}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={historyView}
          onClick={() => {
            if (!userId) login()
            else navigate({ view: 'history', page: null })
          }}
          className={`relative rounded-xl px-4 py-2 text-xs font-bold transition-colors duration-150 sm:text-sm cursor-pointer ${
            historyView
              ? 'text-white'
              : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
          }`}
        >
          {historyView && (
            <TabIndicator layoutId="reading-view-tab" className="bg-primary shadow-xs" />
          )}
          <span className="relative z-10">{isVi ? 'Lịch sử làm bài' : 'Attempt History'}</span>
        </button>
      </nav>
      <TabPanelContent activeKey={historyView ? 'history' : 'catalog'} className="space-y-6">
      {historyView ? (
        (() => {
          const pagedAttempts = history.data?.items || []
          const totalHistoryCount = history.data?.total ?? 0
          const totalHistoryPages = Math.max(1, history.data?.total_pages ?? 1)
          const safeHistoryPage = Math.min(currentPage, totalHistoryPages)

          return (
            <PracticeHistorySection
              skill="reading"
              title={isVi ? 'Lịch sử Reading' : 'Reading History'}
              totalCount={totalHistoryCount}
              countLabel={isVi ? 'bài đã hoàn thành' : 'completed attempts'}
              isVietnamese={isVi}
              isLoading={history.isPending}
              errorMessage={history.error?.message}
              onRetry={() => void history.refetch()}
              isEmpty={pagedAttempts.length === 0}
              emptyMessage={isVi ? 'Chưa có bài Reading đã hoàn tất.' : 'No completed reading attempts yet.'}
              emptyActionLabel={isVi ? 'Chọn bài đọc' : 'Choose a reading passage'}
              onEmptyAction={() => navigate({ view: null, page: null })}
              filters={
                <>
                  <AppSelect
                    ariaLabel={isVi ? 'Lọc dạng bài đọc' : 'Filter reading type'}
                    value={historyTypeFilter}
                    onChange={(val) => {
                      setHistoryTypeFilter(val)
                      navigate({ page: null })
                    }}
                    size="sm"
                    options={[
                      { value: 'all', label: isVi ? 'Tất cả dạng bài' : 'All types' },
                      { value: 'PART_6', label: 'TOEIC Part 6' },
                      { value: 'PART_7', label: 'TOEIC Part 7' },
                      { value: 'REAL_WORLD_TASK', label: 'Real-World Task' },
                      { value: 'INFO_MATCHING', label: 'Information Matching' },
                    ]}
                  />
                  <AppSelect
                    ariaLabel={isVi ? 'Sắp xếp lịch sử đọc' : 'Sort reading history'}
                    value={historySortBy}
                    onChange={(val) => {
                      setHistorySortBy(val as ReadingHistorySort)
                      navigate({ page: null })
                    }}
                    size="sm"
                    options={[
                      { value: 'recent', label: isVi ? 'Gần nhất' : 'Recent' },
                      { value: 'highest', label: isVi ? 'Điểm cao' : 'Highest score' },
                      { value: 'lowest', label: isVi ? 'Điểm thấp' : 'Lowest score' },
                    ]}
                  />
                </>
              }
              pagination={{
                currentPage: safeHistoryPage,
                totalPages: totalHistoryPages,
                totalItems: totalHistoryCount,
                itemsPerPage: HISTORY_PAGE_SIZE,
                onPageChange: (next) => navigate({ page: next > 1 ? String(next) : null }),
              }}
            >
              {pagedAttempts.map((attempt) => {
                const passageTitle = isVi
                  ? attempt.passage_title_vi || attempt.passage_title
                  : attempt.passage_title || attempt.passage_title_vi
                const cefrLevel = attempt.cefr_level || attempt.classification_snapshot?.cefr_level
                const readingType = attempt.reading_type

                return (
                  <PracticeHistoryItemCard
                    key={attempt._id}
                    skill="reading"
                    title={passageTitle || (isVi ? 'Bài luyện đọc Reading' : 'Reading practice')}
                    badges={[
                      ...(cefrLevel ? [{ label: cefrLevel }] : []),
                      ...(readingType ? [{ label: formatReadingTypeLabel(readingType, isVi) }] : []),
                    ]}
                    dateTime={attempt.completed_at}
                    durationSeconds={attempt.time_spent_seconds}
                    metaItems={[
                      {
                        icon: <CheckCircle2 className="h-3.5 w-3.5" />,
                        text: `${attempt.correct_count}/${attempt.total_questions} ${isVi ? 'câu đúng' : 'correct'}`,
                      },
                    ]}
                    scoreText={`${attempt.score_percent}%`}
                    scoreToneClass={resolveHistoryScoreTone(attempt.score_percent)}
                    actionLabel={isVi ? 'Xem kết quả' : 'View result'}
                    onAction={() => navigate({ attempt: attempt._id, session: null })}
                    onCardClick={() => navigate({ attempt: attempt._id, session: null })}
                    isVietnamese={isVi}
                  />
                )
              })}
            </PracticeHistorySection>
          )
        })()
      ) : (
        <>
          {error && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300">
              {error}
            </div>
          )}
          {showDeepLinkBanner && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-2.5 text-xs text-indigo-800 dark:border-indigo-800/60 dark:bg-indigo-950/40 dark:text-indigo-200">
              <div className="flex flex-wrap items-center gap-2">
                <Sparkles className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                <span>
                  {isVi ? 'Đang gợi ý bài đọc ôn tập:' : 'Recommended review focus:'}{' '}
                  {formattedTopicBannerName && <strong>{formattedTopicBannerName}</strong>}
                  {formattedTopicBannerName && skillFilterParam && !isSkillTabAlias ? ' · ' : ''}
                  {skillFilterParam && !isSkillTabAlias && (
                    <span>{formatReadingSkillLabel(skillFilterParam, isVi)}</span>
                  )}
                </span>
              </div>
              <button
                type="button"
                aria-label={isVi ? 'Xóa gợi ý lọc' : 'Dismiss filter notice'}
                onClick={() => navigate({ topic_name: null, exercise_type: null, context_id: null, grammar_knowledge_id: null, page: null })}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/50 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>{isVi ? 'Bỏ lọc' : 'Clear'}</span>
              </button>
            </div>
          )}
          <ReadingModeCards
            activeTab={activeTab}
            isVi={isVi}
            activeTotalCount={catalog.data?.pagination.total}
            onSelectTab={(tabId) => navigate({ tab: tabId, page: null })}
          />
          <PracticeFilterBar
            isVietnamese={isVi}
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder={isVi ? 'Tìm kiếm bài đọc...' : 'Search reading passages...'}
            contextId={selectedContextId || ''}
            onContextChange={(id) => navigate({ context_id: id || null, page: null })}
            contextDomain="READING"
            readingType={activeTab}
            grammarId={selectedGrammarId || ''}
            onGrammarChange={(id) => navigate({ grammar_knowledge_id: id || null, page: null })}
            difficulty={{
              value: difficultyFilter,
              allValue: 'all',
              onChange: (val) => navigate({ difficulty_level: val === 'all' ? null : val, page: null }),
            }}
            cefr={{
              value: cefrFilter,
              allValue: 'all',
              onChange: (val) => navigate({ cefr_level: val === 'all' ? null : val, page: null }),
            }}
            hasActiveFilters={Boolean(
              selectedContextId || selectedGrammarId || difficultyFilter !== 'all' || cefrFilter !== 'all' || searchQuery.trim(),
            )}
            onClearFilters={() => {
              setSearchQuery('')
              navigate({ context_id: null, grammar_knowledge_id: null, topic_name: null, exercise_type: null, difficulty_level: null, cefr_level: null, page: null })
            }}
          />
          {(() => {
            const q = searchQuery.trim().toLowerCase()
            const passages = (catalog.data?.passages || []).filter((p) => {
              if (!q) return true
              return `${p.title || ''} ${p.title_vi || ''}`.toLowerCase().includes(q)
            })
            const displayTotal = q ? passages.length : (catalog.data?.pagination.total ?? 0)
            return (
              <>
                <p className="text-[13px] font-medium text-text-secondary">
                  {isVi ? `Tổng cộng: ${displayTotal} bài tập` : `Total: ${displayTotal} exercises`}
                </p>
                {catalog.isPending ? (
                  <CardsGridSkeleton count={6} />
                ) : catalog.error ? (
                  <div role="alert" className="rounded-xl border border-red-300 p-4">
                    {isVi ? 'Không tải được danh sách: ' : 'Failed to load list: '}{catalog.error.message}
                    <Button onClick={() => void catalog.refetch()}>{isVi ? 'Thử lại' : 'Retry'}</Button>
                  </div>
                ) : !passages.length ? (
                  <p>{isVi ? 'Chưa có bài đọc nào phù hợp bộ lọc.' : 'No reading passages match the selected filter.'}</p>
                ) : (
                  <TabPanelContent
                    activeKey={activeTab}
                    className={`grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 transition-opacity duration-150 ${catalog.isPlaceholderData ? 'opacity-65' : 'opacity-100'}`}
                  >
                    {passages.map((passage) => (
                      <ReadingPassageCard
                        key={passage._id}
                        passage={passage}
                        isVi={isVi}
                        onStartPractice={(selected) => {
                          if (!userId) login()
                          else {
                            setError('')
                            void begin('UNTIMED', selected)
                          }
                        }}
                      />
                    ))}
                  </TabPanelContent>
                )}
              </>
            )
          })()}
          {!catalog.isPending && !catalog.error && catalog.data && catalog.data.pagination.total_pages > 1 && (
            <Pagination
              currentPage={currentPage}
              totalPages={catalog.data.pagination.total_pages}
              itemsPerPage={ITEMS_PER_PAGE}
              totalItems={catalog.data.pagination.total}
              itemLabel={isVi ? 'bài đọc' : 'passages'}
              ariaLabel={isVi ? 'Phân trang bài đọc' : 'Reading pagination'}
              onPageChange={(newPage) => {
                navigate({ page: String(newPage) }, { scroll: false })
                window.scrollTo({ top: 120, behavior: 'smooth' })
              }}
              className="mt-8"
            />
          )}
        </>
      )}
      </TabPanelContent>
    </main>
  )
}
