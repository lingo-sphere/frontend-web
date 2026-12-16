// Trang giao diện Sổ tay câu sai (Mistake Vault) và ôn tập lặp lại ngắt quãng SRS hỗ trợ đa ngôn ngữ.
'use client'

import { useState, useMemo, useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BookmarkCheck,
  RotateCcw,
  Flame,
  Award,
  Calendar,
  Filter,
  Loader2,
  CheckCircle2,
  BookOpen,
  Mic,
  PenTool,
  CheckSquare,
} from 'lucide-react'
import { useWritingSrsQuery } from '@/features/practice/hooks/use.writing.srs'
import { grammarPracticeService } from '@/features/practice/services/grammar-practice.service'
import {
  buildLockedGrammarUnlockMessage,
  resolveTargetGrammarTopic,
} from '@/features/practice/lib/grammar.helpers'
import { useMounted } from '@/hooks/use.mounted'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { Button } from '@/components/button'
import { AppSelect } from '@/components/select'
import { Pagination } from '@/components/pagination'
import { TabIndicator, TabPanelContent } from '@/components/motion/tab.transition'
import {
  useMyMistakesQuery,
  useDueMistakesQuery,
  useDeleteMistakeMutation,
  useSpeakingMistakesQuery,
} from '@/features/practice/hooks/use.mistake.query'
import { toast } from '@/store/toast.store'
import { MistakeVaultCard } from '@/features/practice/components/mistake.vault.card'
import { MistakeStatCards } from '@/features/practice/components/mistake.stat.cards'
import { MistakeReviewModal } from '@/features/practice/components/mistake.review.modal'
import { TopicDrillModal } from '@/features/practice/components/topic.drill.modal'
import { SpeakingMistakesView } from '@/features/practice/components/speaking.mistakes.view'
import { WritingMistakesView } from '@/features/practice/components/writing.mistakes.view'
import { useNavigate, useSearchParams } from '@/lib/navigation'
import { useLanguage } from '@/hooks/use.language'
import type { MistakeStatusFilter, UserMistakeItem } from '@/features/practice/types/mistake'
import { MistakeStatus } from '@/features/practice/types/mistake'
import { listeningPracticeTab } from '@/features/practice/utils/listening.catalog'

type MainMistakeSection = 'OBJECTIVE' | 'SPEAKING' | 'WRITING'

const MISTAKES_PAGE_SIZE = 9

export default function MistakeVaultPage() {
  const navigate = useNavigate()
  const mounted = useMounted()
  const { isVietnamese } = useLanguage()
  const isVi = isVietnamese
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const userId = useAuthStore((s) => s.user?.user_id)
  const grammarTopicsQuery = useQuery({
    queryKey: ['grammar-topics-all', userId, 'mistakes-lock-check'],
    queryFn: () => grammarPracticeService.getTopics(undefined, userId),
    enabled: Boolean(isAuthenticated && userId),
    staleTime: 60_000,
  })
  const grammarTopics = useMemo(() => grammarTopicsQuery.data || [], [grammarTopicsQuery.data])

  const resolveLockedGrammarTopicForMistake = (m: UserMistakeItem) => {
    const snapshot = m.classification_snapshot
    const grammarKnowledgeId = snapshot?.grammar_knowledge_id || ''
    const rawDomain = (snapshot?.domain || '').toUpperCase()
    const classifiedDomain =
      rawDomain && rawDomain !== 'GENERAL'
        ? rawDomain
        : m.question_data?.listening_review
          ? 'LISTENING'
          : grammarKnowledgeId
            ? 'GRAMMAR'
            : 'LISTENING'
    const data = m.question_data as { part_number?: number; course_review?: { part_number?: number } } | undefined
    const part = Number(data?.course_review?.part_number ?? data?.part_number ?? snapshot?.exercise_type?.match(/PART_([1-7])/)?.[1])
    const domain = classifiedDomain === 'READING' && part === 5 && grammarKnowledgeId ? 'GRAMMAR' : classifiedDomain
    if (domain !== 'GRAMMAR' || grammarTopics.length === 0) return undefined
    const rawTopic = m.topic_name_vi || m.topic_tags?.[0] || ''
    const topicName =
      rawTopic && !rawTopic.startsWith('Chương') && !rawTopic.startsWith('Chapter')
        ? rawTopic
        : ''
    const matched = resolveTargetGrammarTopic(grammarTopics, {
      grammarKnowledgeId,
      topicName,
    })
    return matched && matched.is_unlocked === false ? matched : undefined
  }
  const searchParams = useSearchParams()
  const urlTopic = searchParams.get('topic')
  const urlDomain = searchParams.get('domain')
  const urlSection = searchParams.get('section')?.toUpperCase()

  const [activeSection, setActiveSection] = useState<MainMistakeSection>(
    urlSection === 'SPEAKING' || urlSection === 'WRITING'
      ? (urlSection as MainMistakeSection)
      : 'OBJECTIVE'
  )

  const [selectedStatus, setSelectedStatus] = useState<MistakeStatusFilter>('ALL')
  const [selectedTopics, setSelectedTopics] = useState<string[]>(
    urlTopic && urlTopic !== 'ALL' ? [urlTopic] : [],
  )
  const [selectedDomain, setSelectedDomain] = useState<string>(
    urlDomain || 'ALL'
  )
  const [currentPage, setCurrentPage] = useState<number>(1)
  const listSectionRef = useRef<HTMLDivElement | null>(null)
  const [activeReviewMistake, setActiveReviewMistake] =
    useState<UserMistakeItem | null>(null)
  const [activeDrillTopic, setActiveDrillTopic] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const deleteMutation = useDeleteMistakeMutation()

  useEffect(() => {
    if (mounted && !isAuthLoading && !isAuthenticated) {
      if (useAuthStore.getState().isKickedOut) return
      toast.warning(isVi ? 'Vui lòng đăng nhập để xem sổ tay lỗi sai!' : 'Please sign in to view your Mistake Vault!')
      navigate('/login?returnUrl=/practice/mistakes')
    }
  }, [mounted, isAuthLoading, isAuthenticated, navigate, isVi])

  const [prevUrlParams, setPrevUrlParams] = useState({
    urlTopic,
    urlDomain,
    urlSection,
  })
  if (
    prevUrlParams.urlTopic !== urlTopic ||
    prevUrlParams.urlDomain !== urlDomain ||
    prevUrlParams.urlSection !== urlSection
  ) {
    setPrevUrlParams({ urlTopic, urlDomain, urlSection })
    if (urlTopic) {
      setSelectedTopics(urlTopic === 'ALL' ? [] : [urlTopic])
      setCurrentPage(1)
    }
    if (urlDomain) {
      setSelectedDomain(urlDomain)
      setCurrentPage(1)
    }
    if (urlSection === 'SPEAKING' || urlSection === 'WRITING' || urlSection === 'OBJECTIVE') {
      setActiveSection(urlSection as MainMistakeSection)
    }
  }

  const handleChangeStatus = (nextStatus: MistakeStatusFilter) => {
    setSelectedStatus(nextStatus)
    setCurrentPage(1)
  }

  const handleChangeDomain = (nextDomain: string) => {
    setSelectedDomain(nextDomain)
    setCurrentPage(1)
  }

  const handleChangeTopics = (nextTopics: string[]) => {
    setSelectedTopics(nextTopics)
    setCurrentPage(1)
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    listSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const queryParams = useMemo(() => {
    return {
      status:
        selectedStatus !== 'ALL' && selectedStatus !== 'DUE'
          ? selectedStatus
          : undefined,
      due_only: selectedStatus === 'DUE' ? true : undefined,
      topics: selectedTopics.length > 0 ? JSON.stringify(selectedTopics) : undefined,
      domain: selectedDomain !== 'ALL' ? selectedDomain : undefined,
      page: currentPage,
      limit: MISTAKES_PAGE_SIZE,
    }
  }, [selectedStatus, selectedTopics, selectedDomain, currentPage])

  const isQueryEnabled = Boolean(mounted && isAuthenticated)
  const { data, isLoading, isFetching, refetch } = useMyMistakesQuery(queryParams, isQueryEnabled && activeSection === 'OBJECTIVE')
  const { data: dueData, refetch: refetchDue } = useDueMistakesQuery(isQueryEnabled && activeSection === 'OBJECTIVE')
  const { data: speakingData } = useSpeakingMistakesQuery(isQueryEnabled)
  const { data: writingData } = useWritingSrsQuery({ status: 'DUE', kind: '', context_id: '', search: '', page: 1 }, isQueryEnabled && activeSection === 'WRITING')
  const changeSection = (section: MainMistakeSection) => {
    setActiveSection(section)
    const next = new URLSearchParams(searchParams.toString())
    next.set('section', section)
    navigate(`/practice/mistakes?${next}`)
  }

  const mistakes = data?.items || []
  const pagination = data?.pagination || {
    page: currentPage,
    limit: MISTAKES_PAGE_SIZE,
    total: 0,
    total_pages: 0,
  }
  const summary = data?.summary || {
    total_all: 0,
    total_due_today: 0,
    total_need_practice: 0,
    total_practicing: 0,
    total_mastered: 0,
  }
  const inPracticeCount = summary.total_practicing + summary.total_need_practice
  const topicGroups = data?.topic_groups || []

  const handleStartDueReview = () => {
    const dueItems = dueData?.items || []
    if (dueItems.length > 0) {
      setActiveReviewMistake(dueItems[0])
    }
  }

  const handleReviewSuccess = () => {
    refetch()
    refetchDue()
  }

  const handleDeleteMistake = (mistake: UserMistakeItem) => {
    setDeletingId(mistake._id)
    deleteMutation.mutate(mistake._id, {
      onSuccess: () => {
        if (mistakes.length === 1 && currentPage > 1) {
          setCurrentPage((prev) => Math.max(1, prev - 1))
        }
        toast.success(isVi ? 'Đã xóa câu hỏi khỏi sổ tay thành công!' : 'Removed question from mistake vault successfully!')
        setDeletingId(null)
      },
      onError: () => {
        toast.error(isVi ? 'Không thể xóa câu hỏi. Vui lòng thử lại sau!' : 'Failed to remove question. Please try again later!')
        setDeletingId(null)
      },
    })
  }

  return (
    <main className="w-full px-4 py-5 sm:px-6 sm:py-7 lg:px-8 space-y-6">
      <div role="tablist" aria-label={isVi ? 'Phân nhóm sổ tay lỗi sai' : 'Mistake vault sections'} className="flex max-w-fit items-center gap-2 rounded-2xl border border-border bg-surface p-1.5 shadow-xs">
        <button
          type="button"
          role="tab"
          aria-selected={activeSection === 'OBJECTIVE'}
          onClick={() => changeSection('OBJECTIVE')}
          className={`relative flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors duration-150 sm:text-sm cursor-pointer ${
            activeSection === 'OBJECTIVE'
              ? 'text-white'
              : 'text-text-secondary hover:bg-surface-secondary hover:text-text-primary'
          }`}
        >
          {activeSection === 'OBJECTIVE' && (
            <TabIndicator
              layoutId="mistakes-section-tab"
              className="bg-indigo-600 shadow-md shadow-indigo-600/25"
            />
          )}
          <span className="relative z-10 inline-flex items-center gap-2">
            <CheckSquare size={16} />
            <span>{isVi ? 'Câu hỏi & Trắc nghiệm' : 'Questions & Quizzes'}</span>
            {summary.total_due_today > 0 && (
              <span className="rounded-full bg-rose-500 px-1.5 py-0.2 text-[10px] font-black text-white">
                {summary.total_due_today}
              </span>
            )}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeSection === 'SPEAKING'}
          onClick={() => changeSection('SPEAKING')}
          className={`relative flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors duration-150 sm:text-sm cursor-pointer ${
            activeSection === 'SPEAKING'
              ? 'text-white'
              : 'text-text-secondary hover:bg-surface-secondary hover:text-text-primary'
          }`}
        >
          {activeSection === 'SPEAKING' && (
            <TabIndicator
              layoutId="mistakes-section-tab"
              className="bg-indigo-600 shadow-md shadow-indigo-600/25"
            />
          )}
          <span className="relative z-10 inline-flex items-center gap-2">
            <Mic size={16} />
            <span>{isVi ? 'Luyện nói (Speaking)' : 'Speaking Practice'}</span>
            {speakingData?.summary?.total_due_today ? (
              <span className="rounded-full bg-rose-500 px-1.5 py-0.2 text-[10px] font-black text-white">
                {speakingData.summary.total_due_today}
              </span>
            ) : null}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeSection === 'WRITING'}
          onClick={() => changeSection('WRITING')}
          className={`relative flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors duration-150 sm:text-sm cursor-pointer ${
            activeSection === 'WRITING'
              ? 'text-white'
              : 'text-text-secondary hover:bg-surface-secondary hover:text-text-primary'
          }`}
        >
          {activeSection === 'WRITING' && (
            <TabIndicator
              layoutId="mistakes-section-tab"
              className="bg-indigo-600 shadow-md shadow-indigo-600/25"
            />
          )}
          <span className="relative z-10 inline-flex items-center gap-2">
            <PenTool size={16} />
            <span>{isVi ? 'Luyện viết (Writing)' : 'Writing Practice'}</span>
            {!!writingData?.summary.due && (
              <span className="rounded-full bg-rose-500 px-1.5 py-0.2 text-[10px] font-black text-white">
                {writingData.summary.due}
              </span>
            )}
          </span>
        </button>
      </div>

      <TabPanelContent activeKey={activeSection}>
      {activeSection === 'OBJECTIVE' && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white shadow-xl border border-indigo-500/20">
            <div className="space-y-1.5 max-w-3xl">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-white/10 text-indigo-200">
                  <BookmarkCheck size={20} />
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                  Spaced Repetition System (SRS SM-2)
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                {isVi ? 'Sổ tay lỗi sai & Khắc phục kiến thức trắc nghiệm' : 'Mistake Vault & Quiz Remediation'}
              </h1>
              <p className="text-xs sm:text-sm text-indigo-100/90 leading-relaxed">
                {isVi
                  ? 'Mỗi câu bạn từng làm sai trong bài thi hoặc bài tập trắc nghiệm được lên lịch nhắc lại ngắt quãng vào ngày 1, ngày 3, ngày 7. Khi trả lời đúng 3 lần liên tiếp, câu hỏi sẽ được đánh dấu đã làm chủ vĩnh viễn.'
                  : 'Questions missed during tests or practice are scheduled for spaced reviews at Day 1, Day 3, and Day 7. Answering correctly 3 consecutive times marks the item as mastered.'}
              </p>
            </div>

            {summary.total_due_today > 0 && (
              <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
                <div className="px-3.5 py-1.5 rounded-2xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-bold flex items-center gap-1.5">
                  <Calendar size={14} className="text-rose-400" />
                  <span>
                    {isVi ? `Hôm nay có ${summary.total_due_today} câu đến hạn ôn tập!` : `You have ${summary.total_due_today} questions due today!`}
                  </span>
                </div>
                <Button
                  onClick={handleStartDueReview}
                  size="lg"
                  className="bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-2xl shadow-lg shadow-rose-500/30 gap-2 cursor-pointer"
                >
                  <RotateCcw size={16} />
                  <span>{isVi ? 'Bắt đầu ôn tập ngay' : 'Start Review Now'} ({summary.total_due_today})</span>
                </Button>
              </div>
            )}
          </div>

          <MistakeStatCards
            items={[
              {
                id: 'total',
                label: isVi ? 'Tổng câu đã ghi nhận' : 'Total Recorded',
                value: summary.total_all,
                subtitle: isVi
                  ? 'Tổng câu đang theo dõi trong sổ tay'
                  : 'Questions tracked in your vault',
                badge: '• SRS SM-2',
                badgeTone: 'neutral',
                icon: BookOpen,
                tone: 'indigo',
              },
              {
                id: 'due',
                label: isVi ? 'Cần ôn hôm nay' : 'Due Today',
                value: summary.total_due_today,
                subtitle: isVi
                  ? 'Đến hạn ôn tập lặp lại ngắt quãng'
                  : 'Due for spaced review today',
                badge:
                  summary.total_due_today > 0
                    ? isVi
                      ? '▲ Ưu tiên'
                      : '▲ Priority'
                    : isVi
                    ? '✓ Đã xong'
                    : '✓ Caught up',
                badgeTone: summary.total_due_today > 0 ? 'danger' : 'positive',
                icon: Calendar,
                tone: 'rose',
              },
              {
                id: 'practicing',
                label: isVi ? 'Đang rèn luyện' : 'In Practice',
                value: inPracticeCount,
                subtitle: isVi
                  ? 'Đang tích lũy chuỗi đúng 3 lần liên tiếp'
                  : 'Building a 3-streak of correct hits',
                badge:
                  summary.total_all > 0
                    ? `${Math.round((inPracticeCount / summary.total_all) * 100)}%`
                    : '0%',
                badgeTone: 'accent',
                icon: Flame,
                tone: 'amber',
              },
              {
                id: 'mastered',
                label: isVi ? 'Đã làm chủ hoàn toàn' : 'Mastered',
                value: summary.total_mastered,
                subtitle: isVi
                  ? 'Hoàn thành 3 lần trả lời đúng liên tiếp'
                  : 'Mastered with 3 consecutive hits',
                badge:
                  summary.total_all > 0
                    ? `${Math.round((summary.total_mastered / summary.total_all) * 100)}%`
                    : '0%',
                badgeTone: 'positive',
                icon: Award,
                tone: 'emerald',
              },
            ]}
          />

          <div
            ref={listSectionRef}
            className="scroll-mt-24 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-surface border border-border"
          >
            <div role="tablist" aria-label={isVi ? 'Trạng thái câu sai' : 'Mistake status'} className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                role="tab"
                aria-selected={selectedStatus === 'ALL'}
                onClick={() => handleChangeStatus('ALL')}
                className={`relative rounded-xl px-3 py-1.5 text-xs font-bold transition-colors duration-150 cursor-pointer ${
                  selectedStatus === 'ALL'
                    ? 'text-white'
                    : 'bg-surface-secondary text-text-secondary hover:bg-surface-hover'
                }`}
              >
                {selectedStatus === 'ALL' && (
                  <TabIndicator layoutId="mistakes-status-tab" className="bg-indigo-600 shadow-xs" />
                )}
                <span className="relative z-10">{isVi ? 'Tất cả' : 'All'} ({summary.total_all})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedStatus === 'DUE'}
                onClick={() => handleChangeStatus('DUE')}
                className={`relative rounded-xl px-3 py-1.5 text-xs font-bold transition-colors duration-150 cursor-pointer ${
                  selectedStatus === 'DUE'
                    ? 'text-white'
                    : 'bg-surface-secondary text-text-secondary hover:bg-surface-hover'
                }`}
              >
                {selectedStatus === 'DUE' && (
                  <TabIndicator layoutId="mistakes-status-tab" className="bg-rose-600 shadow-xs" />
                )}
                <span className="relative z-10">{isVi ? 'Đến hạn ôn' : 'Due Today'} ({summary.total_due_today})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedStatus === 'IN_PRACTICE'}
                onClick={() => handleChangeStatus('IN_PRACTICE')}
                className={`relative rounded-xl px-3 py-1.5 text-xs font-bold transition-colors duration-150 cursor-pointer ${
                  selectedStatus === 'IN_PRACTICE'
                    ? 'text-white'
                    : 'bg-surface-secondary text-text-secondary hover:bg-surface-hover'
                }`}
              >
                {selectedStatus === 'IN_PRACTICE' && (
                  <TabIndicator layoutId="mistakes-status-tab" className="bg-amber-600 shadow-xs" />
                )}
                <span className="relative z-10">{isVi ? 'Đang rèn luyện' : 'In Practice'} ({inPracticeCount})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedStatus === MistakeStatus.MASTERED}
                onClick={() => handleChangeStatus(MistakeStatus.MASTERED)}
                className={`relative rounded-xl px-3 py-1.5 text-xs font-bold transition-colors duration-150 cursor-pointer ${
                  selectedStatus === MistakeStatus.MASTERED
                    ? 'text-white'
                    : 'bg-surface-secondary text-text-secondary hover:bg-surface-hover'
                }`}
              >
                {selectedStatus === MistakeStatus.MASTERED && (
                  <TabIndicator layoutId="mistakes-status-tab" className="bg-emerald-600 shadow-xs" />
                )}
                <span className="relative z-10">{isVi ? 'Đã làm chủ' : 'Mastered'} ({summary.total_mastered})</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 border-l border-border pl-3 ml-1">
              <span className="text-[10px] text-text-tertiary font-medium">
                {isVi ? 'Kỹ năng:' : 'Skill:'}
              </span>
              <button
                type="button"
                onClick={() => handleChangeDomain('ALL')}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  selectedDomain === 'ALL'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-surface-secondary text-text-secondary hover:bg-surface-hover'
                }`}
              >
                {isVi ? 'Tất cả' : 'All'}
              </button>
              <button
                type="button"
                onClick={() => handleChangeDomain('LISTENING')}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  selectedDomain === 'LISTENING'
                    ? 'bg-blue-600 text-white'
                    : 'bg-surface-secondary text-text-secondary hover:bg-surface-hover'
                }`}
              >
                {isVi ? 'Nghe' : 'Listening'}
              </button>
              <button
                type="button"
                onClick={() => handleChangeDomain('READING')}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  selectedDomain === 'READING'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-surface-secondary text-text-secondary hover:bg-surface-hover'
                }`}
              >
                {isVi ? 'Đọc' : 'Reading'}
              </button>
              <button
                type="button"
                onClick={() => handleChangeDomain('GRAMMAR')}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  selectedDomain === 'GRAMMAR'
                    ? 'bg-orange-600 text-white'
                    : 'bg-surface-secondary text-text-secondary hover:bg-surface-hover'
                }`}
              >
                {isVi ? 'Ngữ pháp' : 'Grammar'}
              </button>
            </div>

            {topicGroups.length > 0 && (
              <div className="flex items-center gap-2">
                <Filter size={14} className="text-text-tertiary shrink-0" />
                <AppSelect
                  multiple
                  allowClear
                  values={selectedTopics}
                  onValuesChange={handleChangeTopics}
                  placeholder={
                    isVi
                      ? `Chủ điểm (${topicGroups.length})`
                      : `Topics (${topicGroups.length})`
                  }
                  options={topicGroups.map((g) => ({
                    value: g.topic,
                    label: `${g.topic} (${g.count})`,
                  }))}
                  size="sm"
                  ariaLabel={isVi ? 'Lọc theo chủ điểm' : 'Filter by topic'}
                />
              </div>
            )}
          </div>

          <div className="space-y-4">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20 space-y-3">
                <Loader2 size={32} className="animate-spin text-indigo-600" />
                <p className="text-xs text-text-secondary">
                  {isVi ? 'Đang tải danh sách câu hỏi trong sổ tay...' : 'Loading mistake vault items...'}
                </p>
              </div>
            ) : mistakes.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center space-y-3 p-8 rounded-3xl bg-surface border border-border">
                <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <CheckCircle2 size={32} />
                </div>
                <h3 className="text-base font-bold text-text-primary">
                  {selectedStatus === 'DUE'
                    ? (isVi ? 'Tuyệt vời! Bạn đã hoàn thành toàn bộ câu ôn tập của hôm nay!' : 'Great job! You completed all reviews due today!')
                    : selectedStatus === MistakeStatus.MASTERED
                      ? (isVi ? 'Chưa có câu hỏi nào đạt trạng thái Đã làm chủ' : 'No mastered questions yet')
                      : selectedStatus === 'IN_PRACTICE'
                        ? (isVi ? 'Không có câu hỏi nào đang rèn luyện' : 'No questions currently in practice')
                        : (isVi ? 'Sổ tay lỗi sai trắc nghiệm hiện đang trống' : 'Mistake vault is currently empty')}
                </h3>
                <p className="text-xs text-text-secondary max-w-md">
                  {selectedStatus === 'DUE'
                    ? (isVi ? 'Hãy quay lại vào ngày mai để tiếp tục chu kỳ ghi nhớ ngắt quãng nhé.' : 'Check back tomorrow to continue your spaced repetition cycle.')
                    : selectedStatus === MistakeStatus.MASTERED
                      ? (isVi ? 'Khi bạn trả lời đúng 3 lần liên tiếp trong các phiên ôn tập SRS, câu hỏi sẽ tự động chuyển vào mục Đã làm chủ.' : 'Answer correctly 3 times in a row during SRS reviews to mark a question as mastered.')
                      : (isVi ? 'Khi bạn làm bài kiểm tra hoặc bài tập trắc nghiệm trong khóa học, bất kỳ câu nào bạn làm chưa đúng sẽ tự động được thu thập tại đây kèm theo giải thích AI.' : 'When you make mistakes on quizzes or tests, items are automatically collected here with AI explanations.')}
                </p>
              </div>
            ) : (
              <>
                <div
                  className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 transition-opacity duration-200 ${
                    isFetching ? 'opacity-65' : 'opacity-100'
                  }`}
                >
                  {mistakes.map((item) => {
                    const lockedTopic = resolveLockedGrammarTopicForMistake(item)
                    return (
                    <MistakeVaultCard
                      key={item._id}
                      mistake={item}
                      lockedGrammarInfo={
                        lockedTopic
                          ? {
                              cefrLevel: lockedTopic.cefr_level,
                              topicName: isVi
                                ? lockedTopic.name_vi || lockedTopic.name_en
                                : lockedTopic.name_en || lockedTopic.name_vi,
                            }
                          : null
                      }
                      onReview={(m) => setActiveReviewMistake(m)}
                      onDrillTopic={(topic) => setActiveDrillTopic(topic)}
                      onPracticeTopic={(m) => {
                        const lockedGrammar = resolveLockedGrammarTopicForMistake(m)
                        if (lockedGrammar) {
                          toast.warning(buildLockedGrammarUnlockMessage(lockedGrammar, isVi))
                          return
                        }
                        const snapshot = m.classification_snapshot
                        const contextId = snapshot?.context_id || ''
                        const grammarKnowledgeId = snapshot?.grammar_knowledge_id || ''
                        const qData = (m.question_data || {}) as {
                          part_number?: number
                          course_review?: { part_number?: number }
                          listening_review?: { part?: number }
                        }
                        const rawPartNumber = Number(
                          qData?.course_review?.part_number ??
                          qData?.part_number ??
                          qData?.listening_review?.part,
                        )
                        const partExerciseType =
                          Number.isInteger(rawPartNumber) && rawPartNumber >= 1 && rawPartNumber <= 7
                            ? `PART_${rawPartNumber}`
                            : ''
                        let exerciseType = partExerciseType || snapshot?.exercise_type || ''
                        const rawDomain = (snapshot?.domain || '').toUpperCase()
                        const classifiedDomain =
                          rawDomain && rawDomain !== 'GENERAL'
                            ? rawDomain
                            : m.question_data?.listening_review || (rawPartNumber >= 1 && rawPartNumber <= 4)
                              ? 'LISTENING'
                              : rawPartNumber >= 5 && rawPartNumber <= 7
                                ? 'READING'
                                : grammarKnowledgeId
                                  ? 'GRAMMAR'
                                  : ''
                        const domain = classifiedDomain === 'READING' && (rawPartNumber === 5 || exerciseType === 'PART_5') && grammarKnowledgeId ? 'GRAMMAR' : classifiedDomain
                        if (domain === 'LISTENING') exerciseType = listeningPracticeTab(exerciseType, rawPartNumber) || 'PART_2'
                        const rawTopic = m.topic_name_vi || m.topic_tags?.[0] || ''
                        const topicName =
                          rawTopic &&
                          !rawTopic.startsWith('Chương') &&
                          !rawTopic.startsWith('Chapter')
                            ? rawTopic
                            : ''

                        const hasSpecificFilter = Boolean(
                          contextId || grammarKnowledgeId || (domain === 'GRAMMAR' && topicName),
                        )
                        const supportedDomains = ['LISTENING', 'READING', 'SPEAKING', 'WRITING', 'GRAMMAR', 'VOCABULARY']

                        if (!hasSpecificFilter && !supportedDomains.includes(domain)) {
                          toast.warning(
                            isVi ? 'Câu hỏi này chưa được gắn ngữ cảnh hoặc chủ điểm ngữ pháp cụ thể.' : 'This question is not linked to a specific practice context or grammar point.'
                          )
                          return
                        }

                        if (!hasSpecificFilter) {
                          toast.info(
                            isVi
                              ? 'Câu hỏi chưa gắn ngữ cảnh cụ thể, chuyển sang luyện tập theo kỹ năng tương ứng.'
                              : 'No specific context linked — opening practice for the matching skill.'
                          )
                        }

                        let targetUrl = '/listening'
                        if (domain === 'READING') {
                          targetUrl = '/reading'
                        } else if (domain === 'SPEAKING') {
                          targetUrl = '/speaking'
                        } else if (domain === 'WRITING') {
                          targetUrl = '/writing'
                        } else if (domain === 'GRAMMAR') {
                          targetUrl = '/grammar'
                        } else if (domain === 'VOCABULARY') {
                          targetUrl = '/vocabulary'
                        }

                        const params = new URLSearchParams()
                        if (contextId) params.set('context_id', contextId)
                        if (grammarKnowledgeId) params.set('grammar_knowledge_id', grammarKnowledgeId)
                        if (exerciseType) params.set('exercise_type', exerciseType)
                        if (topicName) params.set('topic_name', topicName)

                        const queryString = params.toString()
                        navigate(
                          queryString ? `${targetUrl}?${queryString}` : targetUrl
                        )
                      }}
                      onDelete={handleDeleteMistake}
                      isDeleting={deletingId === item._id}
                    />
                    )
                  })}
                </div>

                <Pagination
                  currentPage={currentPage}
                  totalPages={pagination.total_pages}
                  itemsPerPage={MISTAKES_PAGE_SIZE}
                  totalItems={pagination.total}
                  itemLabel={isVi ? 'câu' : 'items'}
                  onPageChange={handlePageChange}
                />
              </>
            )}
          </div>
        </div>
      )}

      {activeSection === 'SPEAKING' && <SpeakingMistakesView />}

      {activeSection === 'WRITING' && (
        <WritingMistakesView />
      )}
      </TabPanelContent>

      {activeReviewMistake && (
        <MistakeReviewModal
          open={Boolean(activeReviewMistake)}
          onClose={() => setActiveReviewMistake(null)}
          mistake={activeReviewMistake}
          onSuccess={handleReviewSuccess}
        />
      )}

      {activeDrillTopic && (
        <TopicDrillModal
          open={Boolean(activeDrillTopic)}
          onClose={() => setActiveDrillTopic(null)}
          topicTag={activeDrillTopic}
        />
      )}
    </main>
  )
}
