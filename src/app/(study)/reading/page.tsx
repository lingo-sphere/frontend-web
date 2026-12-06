// Màn hình chính phân hệ Reading Practice với 4 danh mục phụ và danh sách bài đọc hỗ trợ đa ngôn ngữ.
'use client'

import { Suspense, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { CheckCircle2 } from 'lucide-react'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/button'
import { AppSelect } from '@/components/select'
import { Pagination } from '@/components/pagination'
import { TabIndicator, TabPanelContent } from '@/components/motion/tab.transition'
import { CardsGridSkeleton, PageContentSkeleton } from '@/components/skeletons/page.skeleton'
import { ReadingPassageCard } from '@/features/practice/components/reading.passage.card'
import { ReadingModeCards, isReadingType } from '@/features/practice/components/reading.mode.cards'
import { ReadingContextNavigation } from '@/features/practice/components/reading.context.navigation'
import { ReadingWorkspace } from '@/features/practice/components/reading.workspace'
import {
  PracticeHistorySection,
  PracticeHistoryItemCard,
  resolveHistoryScoreTone,
} from '@/features/practice/components/practice.history.shared'
import { readingPracticeService } from '@/features/practice/services/reading-practice.service'
import { useLanguage } from '@/hooks/use.language'
import type {
  ReadingPassage,
  ReadingType,
  TimerPresetMode,
} from '@/features/practice/types/reading'

const ITEMS_PER_PAGE = 9
const HISTORY_PAGE_SIZE = 10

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
  const rawTab = params.get('tab')
  const activeTab: ReadingType = isReadingType(rawTab) ? rawTab : 'PART_7'
  const selectedContextId = params.get('context_id') || null
  const pageParam = Number(params.get('page') || 1)
  const currentPage = Number.isSafeInteger(pageParam) && pageParam > 0 ? pageParam : 1
  const sessionId = params.get('session')
  const attemptId = params.get('attempt')
  const historyView = params.get('view') === 'history'

  const [historyTypeFilters, setHistoryTypeFilters] = useState<string[]>([])
  const [historySortBy, setHistorySortBy] = useState<'recent' | 'highest' | 'lowest'>('recent')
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
    queryKey: ['reading-passages', activeTab, selectedContextId, currentPage, ITEMS_PER_PAGE],
    queryFn: () =>
      readingPracticeService.getPassages({
        reading_type: activeTab,
        context_id: selectedContextId || undefined,
        page: currentPage,
        limit: ITEMS_PER_PAGE,
      }),
    enabled: !sessionId && !attemptId && !historyView,
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  })

  const active = useQuery({
    queryKey: ['reading-active', userId],
    queryFn: () => readingPracticeService.activeSessions(),
    enabled: Boolean(userId) && !sessionId && !attemptId,
    staleTime: 0,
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
    queryKey: ['reading-history', userId],
    queryFn: () =>
      readingPracticeService.getAttemptHistory(undefined, {
        limit: 50,
        page: 1,
      }),
    enabled: Boolean(userId && historyView),
    staleTime: 30_000,
  })

  const home = () => {
    void queryClient.invalidateQueries({ queryKey: ['reading-active'] })
    void queryClient.invalidateQueries({ queryKey: ['reading-history'] })
    navigate({ session: null, attempt: null })
  }

  const begin = async (mode: TimerPresetMode, targetPassage: ReadingPassage) => {
    if (!targetPassage || startingRef.current) return
    if (!userId) {
      login()
      return
    }
    startingRef.current = true
    setError('')
    const key = targetPassage._id + ':' + mode
    if (startRef.current?.key !== key)
      startRef.current = { key, id: crypto.randomUUID() }
    try {
      const result = await readingPracticeService.startSession({
        passage_id: targetPassage._id,
        time_mode: mode,
        session_key: startRef.current.id,
      })
      queryClient.setQueryData(
        ['reading-session', userId, result.session_id],
        result
      )
      navigate({ session: result.session_id, attempt: null, view: null })
      startRef.current = null
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : (isVi ? 'Chưa mở được phiên luyện. Hãy thử lại.' : 'Failed to start practice session. Please try again.')
      )
    } finally {
      startingRef.current = false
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
        />
      )
  }

  return (
    <main className="w-full space-y-6 px-4 py-5 sm:px-6 sm:py-7">
      <header className="rounded-3xl bg-primary p-6 text-white">
        <h1 className="text-2xl font-bold">{isVi ? 'Luyện đọc Reading' : 'Reading Practice Studio'}</h1>
        <p className="mt-2 text-sm">
          {isVi
            ? 'Part 6, Part 7, nhiệm vụ thực tế và nối thông tin.'
            : 'Part 6, Part 7, real-world tasks, and information matching.'}
        </p>
      </header>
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
          const rawAttempts = history.data || []
          const filteredAttempts = rawAttempts.filter((attempt) => {
            if (historyTypeFilters.length === 0) return true
            return Boolean(attempt.reading_type) && historyTypeFilters.includes(attempt.reading_type!)
          })
          const sortedAttempts = [...filteredAttempts].sort((a, b) => {
            if (historySortBy === 'highest') return (b.score_percent || 0) - (a.score_percent || 0)
            if (historySortBy === 'lowest') return (a.score_percent || 0) - (b.score_percent || 0)
            return new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime()
          })
          const totalHistoryPages = Math.max(1, Math.ceil(sortedAttempts.length / HISTORY_PAGE_SIZE))
          const safeHistoryPage = Math.min(currentPage, totalHistoryPages)
          const pagedAttempts = sortedAttempts.slice(
            (safeHistoryPage - 1) * HISTORY_PAGE_SIZE,
            safeHistoryPage * HISTORY_PAGE_SIZE,
          )

          return (
            <PracticeHistorySection
              title={isVi ? 'Lịch sử Reading' : 'Reading History'}
              totalCount={sortedAttempts.length}
              countLabel={isVi ? 'bài đã hoàn thành' : 'completed attempts'}
              isVietnamese={isVi}
              isLoading={history.isPending}
              errorMessage={history.error?.message}
              onRetry={() => void history.refetch()}
              isEmpty={sortedAttempts.length === 0}
              emptyMessage={isVi ? 'Chưa có bài Reading đã hoàn tất.' : 'No completed reading attempts yet.'}
              emptyActionLabel={isVi ? 'Chọn bài đọc' : 'Choose a reading passage'}
              onEmptyAction={() => navigate({ view: null, page: null })}
              filters={
                <>
                  <AppSelect
                    multiple
                    allowClear
                    ariaLabel={isVi ? 'Lọc dạng bài đọc' : 'Filter reading type'}
                    placeholder={isVi ? 'Dạng bài đọc' : 'Reading types'}
                    values={historyTypeFilters}
                    onValuesChange={(vals) => {
                      setHistoryTypeFilters(vals)
                      navigate({ page: null })
                    }}
                    size="sm"
                    options={[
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
                      setHistorySortBy(val as 'recent' | 'highest' | 'lowest')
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
                totalItems: sortedAttempts.length,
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
                    title={passageTitle || (isVi ? 'Bài luyện đọc Reading' : 'Reading practice')}
                    badges={[
                      ...(cefrLevel ? [{ label: cefrLevel }] : []),
                      ...(readingType ? [{ label: readingType.replace(/_/g, ' ') }] : []),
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
          {active.data && active.data.length > 0 && (
            <section className="space-y-2 rounded-xl border border-primary/30 p-4">
              <h2 className="font-bold">{isVi ? 'Bài đang làm' : 'In Progress'}</h2>
              {active.data.map((row) => (
                <div
                  key={row.session_id}
                  className="flex items-center justify-between gap-3"
                >
                  <span>{row.passage_title}</span>
                  <Button
                    onClick={() =>
                      navigate({ session: row.session_id, attempt: null })
                    }
                  >
                    {isVi ? 'Tiếp tục' : 'Resume'}
                  </Button>
                </div>
              ))}
            </section>
          )}
          {error && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300">
              {error}
            </div>
          )}
          <ReadingModeCards
            activeTab={activeTab}
            isVi={isVi}
            activeTotalCount={catalog.data?.pagination.total}
            onSelectTab={(tabId) => navigate({ tab: tabId, context_id: null, page: null })}
          />
          <ReadingContextNavigation
            readingType={activeTab}
            selectedContextId={selectedContextId}
            onSelectContext={(id) => navigate({ context_id: id, page: null })}
          />
          <h2 className="font-bold">
            {isVi ? 'Danh sách bài đọc' : 'Reading Passages'} ({catalog.data?.pagination.total ?? 0})
          </h2>
          {catalog.isPending ? (
            <CardsGridSkeleton count={6} />
          ) : catalog.error ? (
            <div role="alert" className="rounded-xl border border-red-300 p-4">
              {isVi ? 'Không tải được danh sách: ' : 'Failed to load list: '}{catalog.error.message}
              <Button onClick={() => void catalog.refetch()}>{isVi ? 'Thử lại' : 'Retry'}</Button>
            </div>
          ) : !catalog.data?.passages.length ? (
            <p>{isVi ? 'Chưa có bài đọc nào phù hợp bộ lọc.' : 'No reading passages match the selected filter.'}</p>
          ) : (
            <TabPanelContent activeKey={activeTab} className={`grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 transition-opacity duration-150 ${catalog.isPlaceholderData ? 'opacity-65' : 'opacity-100'}`}>
              {catalog.data.passages.map((passage) => (
                <ReadingPassageCard
                  key={passage._id}
                  passage={passage}
                  onStartPractice={(selected) => {
                    if (!userId) login()
                    else {
                      setError('')
                      void begin('STANDARD', selected)
                    }
                  }}
                />
              ))}
            </TabPanelContent>
          )}
          {!catalog.isPending && !catalog.error && catalog.data && (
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
