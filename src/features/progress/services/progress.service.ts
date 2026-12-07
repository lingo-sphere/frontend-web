// Service xử lý API tiến độ học tập và bài thi của người dùng.

import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import type { UserCourseProgressItem } from '@/types/api.types'

export type { UserCourseProgressItem }

// ============================================================================
// ANALYTICS TYPES
// ============================================================================

export type TimePeriod = 'today' | '7d' | '30d' | '90d' | 'all'
export type SkillType = 'grammar' | 'reading' | 'listening' | 'speaking' | 'writing' | 'pronunciation'
export type EvidenceLevel = 'LOW' | 'MEDIUM' | 'HIGH'
export type TrendDirection = 'IMPROVING' | 'STABLE' | 'DECLINING' | 'INSUFFICIENT_DATA'

export interface EvidenceWeight {
  total_attempts: number
  total_questions: number
  level: EvidenceLevel
  confidence_percent: number
  attempts_7d: number
  attempts_30d: number
  questions_7d: number
  questions_30d: number
}

export interface SkillStats {
  dictation_accuracy?: number
  has_data?: boolean
  dictation_words?: number
  graded_attempts?: number
  skill: SkillType
  accuracy: number
  total_attempts: number
  total_questions: number
  evidence: EvidenceWeight
  trend: TrendDirection
  trend_score: number
  last_practiced_at?: string
  by_dimension?: Record<string, { accuracy: number; correct: number; total: number; name?: string }>
  by_context?: Record<string, {
    accuracy: number
    correct: number
    total: number
    context_name?: string
    cefr_level?: string
  }>
}

export interface WeaknessAnalysis {
  ai_insights?: { root_cause?: string; exam_trap?: string; context_hint?: string; suggested_fix?: string }
  skill: SkillType
  dimension_id: string
  dimension_name: string
  accuracy: number
  attempts: number
  questions: number
  evidence_level: EvidenceLevel
  trend: TrendDirection
  trend_score: number
  weakness_score: number
  recommended_actions: string[]
  grammar_knowledge?: {
    code: string
    name_vi: string
    name_en: string
    category: string
    cefr_level: string
    structure_pattern?: string
  }
}

export interface SkillsSummary {
  period: TimePeriod
  skills: Record<SkillType, SkillStats>
}

export interface VocabularyAnalytics {
  total_saved: number
  total_learning: number
  total_mastered: number
  avg_memory_strength: number
  retention_rate_7d: number
  retention_rate_30d: number
  high_decay_words: number
  overdue_words: number
  by_status: Record<string, number>
  by_level: Record<string, { total: number; mastered: number; accuracy: number }>
}

export interface FullSkillAnalysis {
  stats: SkillStats
  weaknesses: WeaknessAnalysis[]
  cefr: {
    estimated_level: string
    confidence: EvidenceLevel
    level_attempted_meet: boolean
    lower_level_meet: boolean
    attempts_at_level: number
    recommendation?: string
  }
}

export const progressService = {

  async getMyCoursesProgress(): Promise<UserCourseProgressItem[]> {
    try {
      const res = await api.get<UserCourseProgressItem[]>(API_CONFIG.ENDPOINTS.PROGRESS.COURSES)
      return Array.isArray(res) ? res : []
    } catch {
      return []
    }
  },

  async getCourseProgressDetail(courseId: string): Promise<{
    course_progress: UserCourseProgressItem | null
    modules_progress: Array<Record<string, unknown>>
    completed_lesson_ids: string[]
  } | null> {
    try {
      return await api.get(API_CONFIG.ENDPOINTS.PROGRESS.COURSE_DETAIL(courseId))
    } catch {
      return null
    }
  },

  async getGrowthChart(courseId: string): Promise<{
    course_id: string
    growth_chart_data: Array<{ stage: string; score: number; timestamp?: string }>
  } | null> {
    try {
      return await api.get(API_CONFIG.ENDPOINTS.PROGRESS.GROWTH_CHART(courseId))
    } catch {
      return null
    }
  },

  async getMyTestAttempts(): Promise<Array<{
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
  }>> {
    try {
      const res = await api.get<Array<{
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
      }>>(API_CONFIG.ENDPOINTS.PROGRESS.TEST_ATTEMPTS)
      return Array.isArray(res) ? res : []
    } catch {
      return []
    }
  },

  // ============================================================================
  // PRACTICE ANALYTICS APIs
  // ============================================================================

  async getSkillsSummary(userId: string, period: TimePeriod = '7d'): Promise<SkillsSummary | null> {
    try {
      return await api.get(`/practice/analytics/${userId}/summary`, { period })
    } catch {
      return null
    }
  },

  async getSkillStats(userId: string, skill: SkillType, period: TimePeriod = '7d'): Promise<SkillStats | null> {
    try {
      return await api.get(`/practice/analytics/${userId}/skill/${skill}`, { period })
    } catch {
      return null
    }
  },

  async getSkillWeaknesses(
    userId: string,
    skill: SkillType,
    period: TimePeriod = '7d'
  ): Promise<WeaknessAnalysis[]> {
    try {
      return await api.get(`/practice/analytics/${userId}/skill/${skill}/weaknesses`, { period })
    } catch {
      return []
    }
  },

  async getFullSkillAnalysis(userId: string, skill: SkillType): Promise<FullSkillAnalysis | null> {
    try {
      return await api.get(`/practice/analytics/${userId}/skill/${skill}/full`)
    } catch {
      return null
    }
  },

  async getAllWeaknesses(userId: string, limit: number = 10, period: TimePeriod = '7d'): Promise<WeaknessAnalysis[]> {
    try {
      return await api.get(`/practice/analytics/${userId}/weaknesses/all`, { limit, period })
    } catch {
      return []
    }
  },

  async getVocabularyAnalytics(userId: string): Promise<VocabularyAnalytics | null> {
    try {
      return await api.get(`/practice/vocabulary/analytics/${userId}`)
    } catch {
      return null
    }
  },

  async getWordsNeedingReview(userId: string, limit: number = 20): Promise<any[]> {
    try {
      return await api.get(`/practice/vocabulary/analytics/${userId}/due`, { limit })
    } catch {
      return []
    }
  },

  async getPracticeDashboard(userId: string, period?: string): Promise<PracticeDashboardData | null> {
    try {
      const url = period ? `/practice/dashboard/${userId}?period=${period}` : `/practice/dashboard/${userId}`
      return await api.get(url)
    } catch (error) {
      throw error
    }
  },
  getPracticeAnalysisStatus(userId: string, period = '7d'): Promise<{status: string}> {
    return api.get(`/practice/dashboard/${encodeURIComponent(userId)}/analysis-status`,{period})
  },
  analyzePracticeDashboard(userId: string, period = '7d'): Promise<PracticeDashboardData | null> {
    return api.post<PracticeDashboardData>(
      `/practice/dashboard/${encodeURIComponent(userId)}/analyze?period=${encodeURIComponent(period)}`,
      { period },
    )
  },

  async getDayDetail(userId: string, date: string): Promise<any> {
    try {
      return await api.get(`/practice/dashboard/${userId}/daily?date=${date}`)
    } catch {
      return null
    }
  },

  async getSkillCEFR(userId: string, skill: SkillType, period: TimePeriod = '7d') {
    try {
      return await api.get<{
        estimated_level: string
        confidence: EvidenceLevel
        level_attempted_meet: boolean
        lower_level_meet: boolean
        attempts_at_level: number
        recommendation?: string
      }>(`/practice/analytics/${userId}/skill/${skill}/cefr`, { period })
    } catch {
      return null
    }
  },

  async getGrammarContextBreakdown(userId: string, period: TimePeriod = '7d') {
    try {
      return await api.get<{
        by_grammar_topic: Record<
          string,
          {
            name_vi: string
            cefr_level: string
            total: number
            correct: number
            accuracy: number
            by_context: Record<
              string,
              {
                context_name: string
                total: number
                correct: number
                accuracy: number
              }
            >
          }
        >
        by_context: Record<
          string,
          {
            context_name: string
            cefr_level: string
            total: number
            correct: number
            accuracy: number
            grammar_topics: string[]
          }
        >
      }>(`/practice/analytics/${userId}/grammar/context-breakdown?period=${period}`)
    } catch {
      return null
    }
  },

  async getGrammarSessions(userId: string, limit: number = 10, page: number = 1, period?: TimePeriod) {
    try {
      return await api.get<{
        total: number
        page: number
        limit: number
        items: Array<{
          session_id: string
          practice_mode: string
          grammar_knowledge_id?: string
          topic_name_vi?: string
          topic_name_en?: string
          cefr_level?: string
          total_questions: number
          answered_questions: number
          correct_count?: number
          correct_answers?: number
          score_percent: number
          total_time_seconds?: number
          time_spent_seconds?: number
          status: string
          started_at?: string
          completed_at?: string
        }>
      }>(`/practice/grammar/sessions?userId=${userId}&limit=${limit}&page=${page}${period ? `&period=${period}` : ""}`)
    } catch {
      return null
    }
  },

  async getListeningSessions(userId: string, limit: number = 10, page: number = 1) {
    try {
      return await api.get<{
        total: number
        page: number
        limit: number
        items: Array<{
          session_id: string
          practice_mode: string
          context_id?: string
          context_name?: string
          cefr_level?: string
          exercise_type?: string
          total_questions: number
          answered_questions: number
          correct_count?: number
          correct_answers?: number
          score_percent: number
          total_time_seconds?: number
          time_spent_seconds?: number
          status: string
          started_at?: string
          completed_at?: string
        }>
      }>(`/practice/listening/sessions?userId=${userId}&limit=${limit}&page=${page}`)
    } catch {
      return null
    }
  },

  async getAdaptiveRecommendations(userId: string, limit: number = 6): Promise<AdaptiveRecommendationsResponse | null> {
    try {
      return await api.get<AdaptiveRecommendationsResponse>(
        `/practice/recommendations/${userId}?limit=${limit}`,
      )
    } catch {
      return null
    }
  },
}

export interface AdaptiveRecommendationAction {
  id: string
  skill: string
  topic_name: string
  accuracy: number
  total_attempts: number
  is_rubric: boolean
  priority: number
  reason: string
  action_url: string
}

export interface AdaptiveRecommendationsResponse {
  user_id: string
  generated_at: string
  recommended_actions: AdaptiveRecommendationAction[]
  recommended_questions?: Array<{
    _id: string
    domain: string
    question_text: string
    cefr_level?: string
    priority: number
    weakness_topic?: string
  }>
}

export interface RadarDataPoint {
  axis: string
  key: string
  value: number
  fullMark: number
}

export interface ActivityOverview {
  this_week_time_seconds: number
  this_week_time_formatted: string
  last_week_time_seconds: number
  time_growth_pct: number
  this_week_xp: number
  last_week_xp: number
  xp_growth_pct: number
  this_week_exercises: number
  this_week_questions: number
  this_week_correct: number
  this_week_accuracy: number
}

export interface SkillRecentStat {
  accuracy?: number
  avg_score?: number
  total?: number
  submissions?: number
  reviewed?: number
  has_data: boolean
}

export interface SparklineAttemptDetail {
  order: number
  is_correct: boolean
  score: number
  skill: string
  skill_label: string
  topic: string
  topic_vi?: string
  topic_en?: string
  context_name?: string
  cefr_level?: string
  time_spent_seconds?: number
  time_spent_formatted?: string
  created_at?: string
  time_ago?: string
  question_id?: string
}

export interface RollingPerformance {
  window_size: number
  recent_accuracy: number
  lifetime_accuracy: number
  momentum_delta: number
  momentum_status: 'ACCELERATING' | 'STABLE' | 'DECLINING'
  status_label: string
  writing_recent_avg: number
  speaking_recent_avg: number
  recent_attempts_count: number
  recent_scores_sparkline: number[]
  sparkline_details?: SparklineAttemptDetail[]
  skills_recent?: {
    reading: SkillRecentStat
    listening: SkillRecentStat
    grammar: SkillRecentStat
    writing: SkillRecentStat
    speaking: SkillRecentStat
    vocabulary: SkillRecentStat
    pronunciation?: SkillRecentStat
  }
}

export interface TimeGrowth {
  period_label: string
  this_week_total: number
  last_week_total: number
  activity_growth_pct: number
  study_velocity: number
  overall_delta_accuracy: number
  has_accuracy_comparison?: boolean
  trend_direction: 'UP' | 'STEADY' | 'DOWN'
  trend_label: string
  skills_delta: {
    grammar: number
    reading: number
    listening: number
    writing: number
    speaking: number
    vocabulary: number
    pronunciation?: number
  }
  daily_breakdown_7d: Array<{
    date: string
    day_name: string
    full_date_label?: string
    attempts: number
    correct: number
    accuracy: number
    time_spent_seconds?: number
    time_spent_formatted?: string
    exercises_count?: number
    questions_attempted?: number
    questions_correct?: number
    has_activity?: boolean
    skills_practiced?: Array<{
      skill: string
      skill_name: string
      icon: string
      is_rubric: boolean
      time_spent_seconds?: number
      questions_attempted?: number
      questions_correct?: number
      accuracy?: number
      exercises_completed?: number
      exercises_count?: number
      submissions?: number
      overall_score?: number
      avg_overall_score?: number
      avg_time_per_question?: number
      avg_word_count?: number
      recording_duration_seconds?: number
      phonemes_practiced?: number
      sub_scores?: Record<string, number>
      sub_skills?: Record<string, { label: string; accuracy: number }>
      listening_details?: {
        avg_replays?: number
        modes_breakdown?: Record<string, { label: string; accuracy: number }>
      }
    }>
    skill_breakdown?: {
      grammar?: { exercises: number; questions: number }
      vocabulary?: { exercises: number; questions: number }
      reading?: { exercises: number; questions: number }
      listening?: { exercises: number; questions: number }
      writing?: { exercises: number; questions: number }
      speaking?: { exercises: number; questions: number }
      pronunciation?: { exercises: number; questions: number }
    }
  }>
  daily_breakdown_14d?: Array<TimeGrowth['daily_breakdown_7d'][number]>
  daily_breakdown_30d?: Array<TimeGrowth['daily_breakdown_7d'][number]>
}

export interface ContextPerformanceItem {
  context_id: string
  context_name: string
  total_questions: number
  correct_count: number
  accuracy: number
  domains: string[]
}

export interface AdvancedInsights {
  confidence_accuracy: {
    high_confidence: { attempts: number; correct: number; accuracy: number }
    medium_confidence: { attempts: number; correct: number; accuracy: number }
    low_confidence: { attempts: number; correct: number; accuracy: number }
    blind_spots_count: number
  }
  hint_analysis: {
    total_with_hints: number
    total_without_hints: number
    accuracy_with_hints: number
    accuracy_without_hints: number
    hint_dependency_pct: number
  }
  behavioral_metrics: {
    writing: {
      avg_word_count: number
      avg_writing_time_minutes: number
      words_per_minute: number
      total_submissions: number
    }
    speaking: {
      avg_speaking_time_seconds: number
      total_recordings: number
    }
    listening: {
      avg_replays: number
      avg_time_seconds: number
      total_completed: number
    }
    reading?: {
      avg_reading_speed_wpm: number
      avg_time_per_question_seconds: number
      total_passages_completed: number
      total_questions_attempted: number
      total_reading_time_seconds?: number
    }
  }
}

export interface RecentHistoryItem {
  id: string
  skill: string
  skill_label: string
  title: string
  score_display: string
  is_passed: boolean
  time_spent_formatted: string
  created_at: string
  review_url: string
}

export interface AIDiagnosticWeakness {
  topic_id?: string
  weakness_type: string
  target_id: string
  target_aliases?: string[]
  skill?: string
  domain?: string
  topic_name?: string
  display_topic?: string
  dimension_id?: string
  dimension_name?: string
  total_attempts?: number
  total_mistakes: number
  accuracy_rate: number
  priority: number
  trend: string
  cefr_level?: string
  last_5_attempts?: boolean[]
  first_mistake_at?: string
  last_mistake_at?: string
  severity_score?: number
  severity_level?: 'CRITICAL' | 'BLIND_SPOT' | 'MODERATE'
  severity_label?: string
  evidence_reliability?: 'HIGH' | 'MEDIUM' | 'LOW' | string
  evidence_label?: string
  recovery_status?: {
    status: 'RECOVERING' | 'RECURRENT' | 'FLUCTUATING' | 'NEW' | string
    label: string
    desc?: string
  }
  practice_action_url?: string
  diagnosis_source?: 'AI' | 'RULES' | string
  is_rubric?: boolean
  is_dictation?: boolean
  avg_score?: number
  graded_attempts?: number
  weakest_criterion?: string
  weakest_criterion_score?: number
  context_hint?: string
  root_cause?: string
  exam_trap?: string
  next_morning_step?: string
  suggested_fix?: string
  ai_insights?: {
    root_cause?: string
    exam_trap?: string
    context_hint?: string
    suggested_fix?: string
  }
}

export interface AIDailySummary {
  is_stale?: boolean
  minimum_new_attempts?: number
  quota?: { plan: 'FREE' | 'PREMIUM'; limit: number; used: number; reserved: number; remaining: number; resets_at: string; timezone: string } | null
  source?: 'AI' | 'RULES'
  diagnosis_status?: 'PENDING' | 'COMPLETED' | 'UNAVAILABLE' | 'INSUFFICIENT_EVIDENCE' | 'DEFERRED' | 'LIMIT_REACHED' | 'AWAITING_MORE_DATA'
  generated_at?: string | null
  status_badge: string
  headline: string
  total_critical_count: number
  other_mistakes_count: number
  next_morning_plan: Array<{
    step: number
    duration: string
    title: string
    action_text: string
    action_url: string
  }>
}

export interface PracticeDashboardData {
  as_of?: string
  range?: { start: string; end: string; timezone: string }
  data_quality?: { invalid_units: number; ungraded_submissions: number; counter_mismatches?: number; unsupported_vocabulary_receipts?: number; source: string }
  analytics?: {
    skills: SkillsSummary['skills']
    weaknesses: WeaknessAnalysis[]
    grammar_context: NonNullable<Awaited<ReturnType<typeof progressService.getGrammarContextBreakdown>>>
  }
  skills: any
  weekly_comparison: any
  top_weaknesses: AIDiagnosticWeakness[]
  ai_daily_summary?: AIDailySummary
  today_stats: any
  growth_analytics?: {
    activity_overview?: ActivityOverview
    rolling_performance: RollingPerformance
    time_growth: TimeGrowth
    context_performance?: ContextPerformanceItem[]
    advanced_insights?: AdvancedInsights
  }
  recent_history?: RecentHistoryItem[]
  period?: string
}


