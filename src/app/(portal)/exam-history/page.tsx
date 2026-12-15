// Trang hiển thị lịch sử làm bài kiểm tra của học viên hỗ trợ đa ngôn ngữ.
'use client'

import { useEffect } from 'react'
import { BookOpen } from 'lucide-react'
import { Button } from '@/components/button'
import { useNavigate } from '@/lib/navigation'
import { useExamHistory, UnifiedTestAttempt } from '@/features/toeic/hooks/use.exam.history'
import { ExamHistoryKpi } from '@/features/toeic/components/exam.history.kpi'
import { ExamHistoryFilters } from '@/features/toeic/components/exam.history.filters'
import { ExamHistoryTable } from '@/features/toeic/components/exam.history.table'
import { Pagination } from '@/components/pagination'
import { TabPanelContent } from '@/components/motion/tab.transition'
import { TableListSkeleton } from '@/components/skeletons/page.skeleton'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useLanguage } from '@/hooks/use.language'
import { toast } from '@/store/toast.store'

export default function ExamHistoryPage() {
  const navigate = useNavigate()
  const { isVietnamese } = useLanguage()
  const isVi = isVietnamese
  const { isAuthenticated, isLoading: isAuthLoading } = useAuthStore()

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      if (useAuthStore.getState().isKickedOut) return
      toast.warning(isVi ? 'Vui lòng đăng nhập để xem lịch sử thi!' : 'Please sign in to view test history!')
      navigate('/login?returnUrl=/exam-history')
    }
  }, [isAuthLoading, isAuthenticated, navigate, isVi])

  const {
    isLoading,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    stats,
    filteredList,
    paginatedList,
    currentPage,
    setCurrentPage,
    pageSize,
    totalPages,
    unifiedList,
    courseAttempts,
    loadAllHistory,
    formatDate,
    formatDuration,
  } = useExamHistory()

  const handleNavigateDetail = (item: UnifiedTestAttempt) => {
    const query = new URLSearchParams()
    if (item.sourceType) query.set('sourceType', item.sourceType)
    if (item.testType) query.set('testType', item.testType)
    if (item.courseId) query.set('courseId', item.courseId)
    if (item.moduleId) query.set('moduleId', item.moduleId)
    if (item.examId) query.set('examId', item.examId)
    if (item.title) query.set('title', item.title)
    if (item.scoreDisplay) query.set('score', item.scoreDisplay)
    if (item.scoreValue != null) query.set('scoreVal', String(item.scoreValue))
    if (item.correctCount != null) query.set('correct', String(item.correctCount))
    if (item.totalQuestions !== undefined) query.set('total', String(item.totalQuestions))
    if (item.isPassed != null) query.set('isPassed', String(item.isPassed))
    if (item.submittedAt) query.set('submittedAt', item.submittedAt)
    if (item.durationSeconds !== undefined) query.set('duration', String(item.durationSeconds))

    navigate(`/exam-history/${item.id}?${query.toString()}`)
  }

  const handleRetake = (item: UnifiedTestAttempt) => {
    if (item.sourceType === 'TOEIC') {
      navigate(item.examId ? `/toeic/exam/${item.examId}` : '/toeic/exam/placement_2skills')
    } else {
      navigate(
        `/course/${item.courseId}/exam?type=${item.testType}${
          item.moduleId ? `&chapterId=${item.moduleId}` : ''
        }&retry=true`
      )
    }
  }

  const counts = {
    all: unifiedList.length,
    placement: unifiedList.filter((i) => i.testType === 'PLACEMENT').length,
    chapterTest: courseAttempts.filter((c) => c.test_type === 'challenge' || c.test_type === 'post-mini').length,
    finalTest: courseAttempts.filter((c) => c.test_type === 'final-test').length,
  }

  if (isAuthLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-text-primary">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <main className="w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">
          {isVi ? 'Lịch sử làm bài' : 'Test History'}
        </h1>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            variant="outline"
            onClick={() => loadAllHistory()}
            className="text-xs font-semibold rounded-xl cursor-pointer"
            title={isVi ? 'Tải lại dữ liệu' : 'Reload Data'}
          >
            {isVi ? 'Làm mới' : 'Refresh'}
          </Button>
        </div>
      </div>

      <ExamHistoryKpi stats={stats} />

      {!isAuthenticated && (
        <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-8 text-center flex flex-col items-center justify-center gap-3">
          <BookOpen size={40} className="text-text-tertiary" />
          <h3 className="text-base font-bold text-text-primary">
            {isVi ? 'Đăng nhập để theo dõi lịch sử làm bài thi' : 'Sign in to track exam history'}
          </h3>
          <p className="text-xs text-text-secondary max-w-md">
            {isVi
              ? 'Lưu lại toàn bộ kết quả thi thử, điểm Listening/Reading, và biểu đồ phát triển năng lực chuẩn xác nhất.'
              : 'Save all practice exam results, Listening/Reading scores, and accurate competency growth charts.'}
          </p>
          <Button
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('lingosphere:open-auth-modal'))
              }
            }}
            className="mt-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-xs cursor-pointer"
          >
            {isVi ? 'Đăng nhập ngay' : 'Sign in now'}
          </Button>
        </div>
      )}

      <div className="space-y-4">
        <ExamHistoryFilters
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          counts={counts}
        />

        {isLoading ? (
          <TableListSkeleton rows={5} />
        ) : (
          <TabPanelContent activeKey={activeTab} className="space-y-4">
            <ExamHistoryTable
              filteredList={paginatedList}
              activeTab={activeTab}
              onNavigateDetail={handleNavigateDetail}
              onRetake={handleRetake}
              onNavigatePlacement={() => navigate('/placement-test')}
              formatDate={formatDate}
              formatDuration={formatDuration}
            />
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              itemsPerPage={pageSize}
              totalItems={filteredList.length}
              itemLabel={isVi ? 'bài thi' : 'exams'}
            />
          </TabPanelContent>
        )}
      </div>
    </main>
  )
}
