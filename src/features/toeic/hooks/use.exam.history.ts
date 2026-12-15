// Hook quản lý dữ liệu lịch sử thi và bài kiểm tra của học viên bằng TanStack Query.
'use client'

import { useState, useMemo, useCallback, useSyncExternalStore } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useToeicHistoryQuery, useCourseTestAttemptsQuery } from '@/features/toeic/hooks/use.toeic.query'
import { useAllCoursesQuery } from '@/features/courses/hooks/use.courses.query'
import { toeicKeys } from '@/features/toeic/keys/toeic.keys'
import { authService } from '@/features/auth/services/auth.service'
import { tUi, uiLocale, useUiLanguage } from '@/i18n/ui.text'

export interface ToeicHistoryItem {
  _id: string
  user_id?: string
  exam_id: string
  exam_title: string
  exam_code?: string
  exam_type: string
  attempt_type?: string
  is_system_placement?: boolean
  total_questions: number
  correct_questions: number
  incorrect_questions?: number
  total_scaled_score: number
  listening_score?: number
  reading_score?: number
  listening_scaled_score?: number
  reading_scaled_score?: number
  speaking_raw_score?: number
  speaking_scaled_score?: number
  writing_raw_score?: number
  writing_scaled_score?: number
  sw_total_scaled_score?: number
  skills_enabled?: string
  placement_type?: string
  total_time_seconds?: number
  is_best_attempt?: boolean
  status?: string
  submitted_at: string
}

export interface CourseTestAttemptItem {
  attempt_id: string
  test_type: string
  course_id: string
  module_id?: string
  order_index?: number
  score: number
  correct_count?: number
  total_questions?: number
  is_passed: boolean
  submitted_at: string
}

export interface UnifiedTestAttempt {
  teacher_review?: import('@/features/progress/types/teacher-review').TeacherReviewSummary | null
  id: string
  sourceType: 'TOEIC' | 'COURSE'
  testType: string
  title: string
  subtitle?: string
  examId?: string
  courseId?: string
  moduleId?: string
  orderIndex?: number
  totalQuestions: number
  correctCount: number | null
  incorrectCount: number | null
  scoreDisplay: string
  scoreValue: number | null
  isPassed: boolean | null
  submittedAt: string
  durationSeconds?: number
  listeningScore?: number
  readingScore?: number
  speakingScore?: number
  writingScore?: number
  swTotalScore?: number
  swScoreDisplay?: string
  is4Skills?: boolean
  isBestAttempt?: boolean
  status?: string
}

export type ExamHistoryTab = 'ALL' | 'PLACEMENT' | 'CHAPTER_TEST' | 'FINAL_TEST'

export function useExamHistory() {
  const { i18n } = useUiLanguage()
  const translateUi = useCallback(
    (source: string, values?: Record<string, unknown>) => {
      void i18n.language
      return tUi(source, values)
    },
    [i18n.language]
  )
  const queryClient = useQueryClient()
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
  const [activeTab, setActiveTab] = useState<ExamHistoryTab>('ALL')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [currentPage, setCurrentPage] = useState<number>(1)
  const pageSize = 10

  const handleTabChange = useCallback((tab: ExamHistoryTab) => {
    setActiveTab(tab)
    setCurrentPage(1)
  }, [])

  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query)
    setCurrentPage(1)
  }, [])

  const isEnabled = mounted && authService.isAuthenticated()

  const toeicHistoryQuery = useToeicHistoryQuery(isEnabled)
  const courseAttemptsQuery = useCourseTestAttemptsQuery(isEnabled)
  const allCoursesQuery = useAllCoursesQuery(undefined, isEnabled)

  const toeicAttempts = useMemo(() => toeicHistoryQuery.data ?? [], [toeicHistoryQuery.data])
  const courseAttempts = useMemo(() => courseAttemptsQuery.data ?? [], [courseAttemptsQuery.data])
  const allCourses = useMemo(() => allCoursesQuery.data ?? [], [allCoursesQuery.data])

  const courseTitleMap = useMemo(() => {
    const titleMap: Record<string, string> = {}
    allCourses.forEach((c) => {
      if (c.title) {
        if (c.id) titleMap[String(c.id)] = c.title
        if (c._id) titleMap[String(c._id)] = c.title
      }
    })
    return titleMap
  }, [allCourses])

  const unifiedList: UnifiedTestAttempt[] = useMemo(() => {
    const list: UnifiedTestAttempt[] = []

    toeicAttempts.forEach((t) => {
      const isPlacement = Boolean(
        t.is_system_placement ||
        t.attempt_type === 'PLACEMENT' ||
        t.exam_type === 'PLACEMENT' ||
        t.exam_type === 'DIAGNOSTIC_TEST' ||
        (t.exam_code && t.exam_code.includes('placement')) ||
        (t.exam_title && t.exam_title.toLowerCase().includes('đầu vào')) ||
        (t.exam_title && t.exam_title.toLowerCase().includes('placement'))
      )

      const is4Skills = Boolean(
        t.speaking_scaled_score != null ||
        t.writing_scaled_score != null ||
        t.sw_total_scaled_score != null ||
        t.skills_enabled === 'ALL' ||
        t.skills_enabled === 'LRSW' ||
        t.skills_enabled === '4SKILLS' ||
        t.placement_type === '4SKILLS' ||
        (t.exam_code && t.exam_code.toLowerCase().includes('4skills'))
      )
      const lrTotal = t.total_scaled_score || 0
      const swTotal =
        t.sw_total_scaled_score != null
          ? t.sw_total_scaled_score
          : t.speaking_scaled_score != null && t.writing_scaled_score != null
            ? t.speaking_scaled_score + t.writing_scaled_score
            : undefined

      list.push({
        id: t._id,
        sourceType: 'TOEIC',
        testType: isPlacement ? 'PLACEMENT' : t.exam_type,
        title: isPlacement
          ? (t.exam_title || translateUi('Bài thi đánh giá năng lực đầu vào (Placement Test)'))
          : t.exam_title,
        subtitle: isPlacement
          ? (is4Skills ? translateUi('Đánh giá năng lực TOEIC 4 kỹ năng') : translateUi('Đánh giá năng lực TOEIC 2 kỹ năng'))
          : undefined,
        examId: t.exam_id,
        totalQuestions: t.total_questions || 200,
        correctCount: t.correct_questions || 0,
        incorrectCount: (t.total_questions || 200) - (t.correct_questions || 0),
        scoreDisplay: is4Skills
          ? `L&R ${lrTotal}/990 • S&W ${swTotal ?? '—'}/400`
          : `${lrTotal}/990`,
        scoreValue: lrTotal,
        isPassed: lrTotal >= 450,
        submittedAt: t.submitted_at || new Date().toISOString(),
        durationSeconds: t.total_time_seconds || 0,
        listeningScore: t.listening_scaled_score,
        readingScore: t.reading_scaled_score,
        speakingScore: t.speaking_scaled_score,
        writingScore: t.writing_scaled_score,
        swTotalScore: is4Skills ? swTotal : undefined,
        swScoreDisplay: is4Skills ? `S&W ${swTotal ?? '—'}/400` : undefined,
        is4Skills,
        isBestAttempt: t.is_best_attempt,
        status: t.status,
        teacher_review: t.teacher_review,
      })
    })

    courseAttempts.forEach((c) => {
      const pending = c.score === null
      const testType = c.test_type
      let testName = translateUi('Kiểm tra')

      if (c.test_type === 'final-test') {
        testName = translateUi('Bài thi tốt nghiệp Exit Test')
      } else {
        testName = c.order_index != null ? translateUi('Kiểm tra chương {{v0}}', { v0: c.order_index }) : translateUi('Kiểm tra chương')
      }

      const courseTitle = courseTitleMap[c.course_id] || translateUi('Khóa học')

      list.push({
        id: c.attempt_id,
        sourceType: 'COURSE',
        testType,
        title: testName,
        subtitle: courseTitle,
        courseId: c.course_id,
        moduleId: c.module_id,
        orderIndex: c.order_index,
        totalQuestions: c.total_questions ?? 0,
        correctCount: pending ? null : c.correct_count ?? 0,
        incorrectCount: pending ? null : Math.max(0, (c.total_questions ?? 0) - (c.correct_count ?? 0)),
        scoreDisplay: c.score === null ? translateUi('Đang chờ chấm') : `${c.score}%`,
        scoreValue: c.score,
        isPassed: c.is_passed,
        submittedAt: c.submitted_at,
        durationSeconds: c.total_time_seconds,
        status: c.status,
        teacher_review: c.teacher_review,
      })
    })

    list.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
    return list
  }, [toeicAttempts, courseAttempts, courseTitleMap, translateUi])

  const filteredList = useMemo(() => {
    let result = [...unifiedList]

    if (activeTab === 'PLACEMENT') {
      result = result.filter((i) => i.testType === 'PLACEMENT')
    } else if (activeTab === 'CHAPTER_TEST') {
      result = result.filter(
        (i) => i.sourceType === 'COURSE' && (i.testType === 'challenge' || i.testType === 'post-mini')
      )
    } else if (activeTab === 'FINAL_TEST') {
      result = result.filter((i) => i.sourceType === 'COURSE' && i.testType === 'final-test')
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      result = result.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          (i.subtitle && i.subtitle.toLowerCase().includes(q))
      )
    }

    return result
  }, [unifiedList, activeTab, searchQuery])

  const stats = useMemo(() => {
    const total = unifiedList.length
    if (total === 0) {
      return { total: 0, passed: 0, passRate: 0, avgScore: 0, totalCorrect: 0 }
    }
    const graded = unifiedList.filter(item => item.scoreValue !== null)
    const passed = graded.filter((i) => i.isPassed).length
    const passRate = graded.length ? Math.round((passed / graded.length) * 100) : 0
    const totalCorrect = graded.reduce((acc, curr) => acc + (curr.correctCount ?? 0), 0)
    const avgScore = Math.round(
      graded.reduce((acc, curr) => acc + (curr.scoreValue ?? 0), 0) / Math.max(1, graded.length)
    )

    return { total, passed, passRate, avgScore, totalCorrect }
  }, [unifiedList])

  const formatDuration = (seconds?: number) => {
    if (seconds === undefined || !Number.isFinite(seconds) || seconds < 0) return tUi('Chưa có dữ liệu thời gian')
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}p ${secs > 0 ? `${secs}s` : ''}`
  }

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return tUi('Vừa xong')
    try {
      const d = new Date(dateStr)
      return d.toLocaleDateString(uiLocale(), {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    } catch {
      return dateStr
    }
  }

  const loadAllHistory = useCallback(async () => {
    queryClient.invalidateQueries({ queryKey: toeicKeys.all })
  }, [queryClient])

  const totalItems = filteredList.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const paginatedList = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize
    return filteredList.slice(startIndex, startIndex + pageSize)
  }, [filteredList, currentPage, pageSize])

  const isLoading =
    (toeicHistoryQuery.isLoading && toeicAttempts.length === 0) ||
    (courseAttemptsQuery.isLoading && courseAttempts.length === 0)

  return {
    isLoading,
    activeTab,
    setActiveTab: handleTabChange,
    searchQuery,
    setSearchQuery: handleSearchChange,
    currentPage,
    setCurrentPage,
    pageSize,
    totalPages,
    totalItems,
    paginatedList,
    stats,
    filteredList,
    unifiedList,
    courseAttempts,
    courseTitleMap,
    allCourses,
    loadAllHistory,
    formatDuration,
    formatDate,
  }
}
