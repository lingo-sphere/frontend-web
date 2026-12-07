// Custom hook quản lý truy vấn tiến độ học tập và hồ sơ cá nhân bằng TanStack Query.
'use client'

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import {
  progressService,
  type UserCourseProgressItem,
  type SkillsSummary,
  type WeaknessAnalysis,
  type PracticeDashboardData,
  type TimePeriod,
  type AdaptiveRecommendationsResponse,
} from '@/features/progress/services/progress.service'
import { examService, type ToeicLearningProfile } from '@/features/toeic/services/exam.service'
import { userService, type GamificationProfile } from '@/features/user/services/user.service'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { progressKeys } from '@/features/progress/keys/progress.keys'
export { useMyEnrollmentsQuery as useEnrolledCoursesQuery } from '@/features/courses/hooks/use.courses.query'

export function useCoursesProgressQuery(enabled = true) {
  return useQuery<UserCourseProgressItem[]>({
    queryKey: progressKeys.courses(),
    queryFn: () => progressService.getMyCoursesProgress(),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useAdaptiveRecommendationsQuery(userId?: string, limit = 4, enabled = true) {
  return useQuery<AdaptiveRecommendationsResponse | null>({
    queryKey: ['progress', 'adaptive-recommendations', userId || '', limit],
    queryFn: () => progressService.getAdaptiveRecommendations(userId!, limit),
    enabled: Boolean(userId) && enabled,
    staleTime: 60 * 1000,
  })
}


export function useExamProfileQuery(enabled = true) {
  return useQuery<ToeicLearningProfile | null>({
    queryKey: progressKeys.examProfile(),
    queryFn: () => examService.getMyExamProfile(),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useGamificationProfileQuery(enabled = true) {
  return useQuery<GamificationProfile>({
    queryKey: progressKeys.gamification(),
    queryFn: () => userService.getGamificationProfile(),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useTestAttemptsQuery(enabled = true) {
  return useQuery<Array<{
    attempt_id: string
    test_type: string
    course_id: string
    module_id?: string
    order_index?: number
    score: number
    correct_count: number
    total_questions: number
    is_passed: boolean
    submitted_at: string
  }>>({
    queryKey: progressKeys.testAttempts(),
    queryFn: async () => {
      const res = await progressService.getMyTestAttempts()
      return Array.isArray(res) ? res : []
    },
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useExamHistoryQuery(enabled = true) {
  return useQuery({
    queryKey: progressKeys.examHistory(),
    queryFn: async () => {
      const res = await examService.getMyExamHistory()
      return Array.isArray(res) ? res : []
    },
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useVocabProgressQuery(enabled = true) {
  return useQuery<Record<string, unknown> | null>({
    queryKey: progressKeys.vocabProgress(),
    queryFn: async () => {
      try {
        return await vocabularyService.getMyVocabProgress()
      } catch {
        return null
      }
    },
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useGrowthChartQuery(courseId: string, enabled = true) {
  return useQuery({
    queryKey: progressKeys.growthChart(courseId),
    queryFn: () => progressService.getGrowthChart(courseId),
    enabled: Boolean(courseId) && courseId !== 'all' && enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function useSkillsSummaryQuery(userId?: string, period: string = '7d', enabled = true) {
  return useQuery<SkillsSummary | null>({
    queryKey: progressKeys.skillsSummary(userId || '', period),
    queryFn: () => progressService.getSkillsSummary(userId!, period as TimePeriod),
    enabled: Boolean(userId) && enabled,
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  })
}

export function useWeaknessesQuery(
  userId?: string,
  limit: number = 10,
  enabled = true,
  period: TimePeriod = '7d',
) {
  return useQuery<WeaknessAnalysis[]>({
    queryKey: progressKeys.weaknesses(userId || '', limit, period),
    queryFn: () => progressService.getAllWeaknesses(userId!, limit, period),
    enabled: Boolean(userId) && enabled,
    staleTime: 60 * 1000,
  })
}

export function usePracticeDashboardQuery(userId?: string, period: string = '7d', enabled = true) {
  const client = useQueryClient()
  const dashboard = useQuery<PracticeDashboardData | null>({
    queryKey: progressKeys.practiceDashboard(userId || '', period),
    queryFn: () => progressService.getPracticeDashboard(userId!, period),
    enabled: Boolean(userId) && enabled,
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  })
  const pending = dashboard.data?.ai_daily_summary?.diagnosis_status === 'PENDING'
  const status = useQuery({
    queryKey: [...progressKeys.practiceDashboard(userId || '',period),'analysis-status'],
    queryFn: () => progressService.getPracticeAnalysisStatus(userId!,period),
    enabled: Boolean(userId) && enabled && pending,
    refetchInterval: query => query.state.data?.status === 'PENDING' ? 2500 : false,
    refetchIntervalInBackground: false,
  })
  useEffect(() => {
    if (pending && status.data && status.data.status !== 'PENDING') {
      void client.invalidateQueries({queryKey:progressKeys.practiceDashboard(userId || '',period),exact:true})
    }
  },[pending,status.data,client,userId,period])
  return dashboard
}

export function useAnalyzePracticeDashboardMutation(userId?: string, period: string = '7d') {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => progressService.analyzePracticeDashboard(userId!, period),
    onSuccess: (data) => {
      if (data) {
        client.setQueryData(progressKeys.practiceDashboard(userId || '', period), data)
      }
      void client.invalidateQueries({ queryKey: progressKeys.practiceDashboard(userId || '', period), exact: true })
    },
  })
}


