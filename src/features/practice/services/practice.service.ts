import { waitForPracticeGrade, SPEAKING_FOREGROUND_GRADING_MS } from '../lib/wait-for-practice-grade'
/**
 * @file practice.service.ts
 * @description Service xử lý các logic nghiệp vụ chính cho dịch vụ practice
 */

import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import {
  BackendListeningExerciseSchema,
  BackendListeningExercisePaginatedSchema,
  BackendListeningPracticeItemPaginatedSchema,
  BackendSpeakingExerciseSchema,
  BackendSpeakingExerciseListSchema,
  BackendWritingExerciseSchema,
  BackendWritingExerciseListSchema,
  SpeechAssessmentResultSchema,
  type BackendListeningExercise,
  type BackendListeningPracticeItem,
  type BackendListeningPracticeItemPaginated,
  type BackendSpeakingExercise,
  type BackendWritingExercise,
  type SpeechAssessmentResult,
} from '@/features/practice/schemas/practice.schema'

export type {
  BackendListeningExercise,
  BackendListeningPracticeItem,
  BackendListeningPracticeItemPaginated,
  BackendSpeakingExercise,
  BackendWritingExercise,
  SpeechAssessmentResult,
}

export interface PracticeGradingJob {
  completed_turns?: number[]; pending_turns?: number[];
  next_retry_at?: string; failure_category?: string; retryable?: boolean;
  id: string; request_id: string; exercise_id: string; status: string; error?: string;
  submitted_at: string; result_id?: string; title: string; support_status?: string;
}
export const practiceService = {
  getGradingJobs(skill: 'SPEAKING' | 'WRITING'): Promise<PracticeGradingJob[]> { return api.get(`/practice/grading-jobs/${skill}`) },
  gradingJobAction(skill: 'SPEAKING' | 'WRITING', id: string, action: 'retry' | 'support') { return api.post(`/practice/grading-jobs/${skill}/${encodeURIComponent(id)}/${action}`, {}) },
  async getListeningExercises(params?: { part?: number; level?: string; page?: number; limit?: number }): Promise<BackendListeningExercise[]> {
    const response = await api.get<{ items: BackendListeningExercise[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>(
      API_CONFIG.ENDPOINTS.PRACTICE.LISTENING,
      params as Record<string, unknown>,
      BackendListeningExercisePaginatedSchema
    )
    return response?.items || []
  },

  async getListeningPracticeItems(params?: { difficulty?: string; contextId?: string; cefrLevel?: string; page?: number; limit?: number }): Promise<BackendListeningPracticeItemPaginated> {
    return api.get<BackendListeningPracticeItemPaginated>(
      API_CONFIG.ENDPOINTS.PRACTICE.LISTENING_PRACTICE_ITEMS,
      params as Record<string, unknown>,
      BackendListeningPracticeItemPaginatedSchema
    )
  },

  async getListeningExerciseById(id: string): Promise<BackendListeningExercise> {
    return api.get<BackendListeningExercise>(
      API_CONFIG.ENDPOINTS.PRACTICE.LISTENING_BY_ID(id),
      undefined,
      BackendListeningExerciseSchema
    )
  },

  async submitListeningDictation(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    return api.post(API_CONFIG.ENDPOINTS.PRACTICE.LISTENING_DICTATION_SUBMIT, payload)
  },

  async getSpeakingExercises(params?: { part?: number }): Promise<BackendSpeakingExercise[]> {
    return api.get<BackendSpeakingExercise[]>(
      API_CONFIG.ENDPOINTS.PRACTICE.SPEAKING,
      params as Record<string, unknown>,
      BackendSpeakingExerciseListSchema
    )
  },

  async getSpeakingExerciseById(id: string): Promise<BackendSpeakingExercise> {
    return api.get<BackendSpeakingExercise>(
      API_CONFIG.ENDPOINTS.PRACTICE.SPEAKING_BY_ID(id),
      undefined,
      BackendSpeakingExerciseSchema
    )
  },

  async evaluateSpeakingAudio(audioBlob: Blob, exerciseId?: string, topic?: string): Promise<SpeechAssessmentResult> {
    const params: Record<string, string> = {}
    if (exerciseId) params.exercise_id = exerciseId
    if (topic) params.topic = topic

    return api.upload<SpeechAssessmentResult>(
      API_CONFIG.ENDPOINTS.PRACTICE.SPEAKING_EVALUATE,
      audioBlob,
      params,
      undefined,
      SpeechAssessmentResultSchema
    )
  },

  async submitSpeakingAttempt(payload: Record<string, unknown>, onProgress?: (value: Record<string, unknown>) => void): Promise<Record<string, unknown>> {
    const saved = await api.post<Record<string, unknown>>(API_CONFIG.ENDPOINTS.PRACTICE.SPEAKING_SUBMIT, { ...payload, async_grading: true })
    if (!saved.request_id) return saved
    return waitForPracticeGrade(saved, () => api.get<Record<string, unknown>>(`/practice/speaking/grading/${encodeURIComponent(String(saved.request_id))}`), SPEAKING_FOREGROUND_GRADING_MS, { intervalMs: 3000, onProgress })
  },

  async startSpeakingSession(payload: Record<string, unknown>): Promise<{ recording_session_id: string; counts: Record<string, number>; policy: { preparation_time_seconds: number; response_time_seconds: number; show_hints: boolean; max_record_attempts: number } }> {
    return api.post('/practice/speaking/sessions', payload)
  },

  async reserveSpeakingTake(sessionId: string, payload: Record<string, unknown>): Promise<{ count: number }> {
    return api.post(`/practice/speaking/sessions/${encodeURIComponent(sessionId)}/takes`, payload)
  },

  async submitSpeakingAudioFile(formData: FormData, onProgress?: (value: Record<string, unknown>) => void): Promise<any> {
    formData.set('async_grading', 'true')
    const saved = await api.postForm<Record<string, unknown>>(API_CONFIG.ENDPOINTS.PRACTICE.SPEAKING_SUBMIT_AUDIO, formData)
    if (!saved.request_id) return saved
    return waitForPracticeGrade(saved, () => api.get<Record<string, unknown>>(`/practice/speaking/grading/${encodeURIComponent(String(saved.request_id))}`), SPEAKING_FOREGROUND_GRADING_MS, { intervalMs: 3000, onProgress })
  },

  async getSpeakingAnalysis(attemptId: string): Promise<any> {
    return api.get(API_CONFIG.ENDPOINTS.PRACTICE.SPEAKING_ANALYSIS(attemptId))
  },

  async getMySpeakingAttempts(limit = 20): Promise<any[]> {
    return api.get<any[]>(`${API_CONFIG.ENDPOINTS.PRACTICE.SPEAKING_MY_ATTEMPTS}?limit=${limit}`)
  },

  async getMySpeakingProfile(): Promise<any> {
    return api.get(API_CONFIG.ENDPOINTS.PRACTICE.SPEAKING_PROFILE_MY)
  },

  async getSpeakingProfile(userId: string): Promise<any> {
    return api.get(API_CONFIG.ENDPOINTS.PRACTICE.SPEAKING_PROFILE(userId))
  },

  async getWritingExercises(): Promise<BackendWritingExercise[]> {
    return api.get<BackendWritingExercise[]>(
      API_CONFIG.ENDPOINTS.PRACTICE.WRITING,
      undefined,
      BackendWritingExerciseListSchema
    )
  },

  async getWritingExerciseById(id: string): Promise<BackendWritingExercise> {
    return api.get<BackendWritingExercise>(
      API_CONFIG.ENDPOINTS.PRACTICE.WRITING_BY_ID(id),
      undefined,
      BackendWritingExerciseSchema
    )
  },

  async submitWritingSubmission(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    const saved = await api.post<Record<string, unknown>>(API_CONFIG.ENDPOINTS.PRACTICE.WRITING_SUBMIT, { ...payload, async_grading: true })
    if (!saved.request_id) return saved
    return waitForPracticeGrade(saved, () => api.get<Record<string, unknown>>(`/practice/writing/grading/${encodeURIComponent(String(saved.request_id))}`))
  },

  async getMyWritingSubmissions(exerciseId?: string, pagination?: { page: number; limit: number }): Promise<any> {
    return api.get<any>(API_CONFIG.ENDPOINTS.PRACTICE.WRITING_MY_SUBMISSIONS, {
      ...(exerciseId ? { exercise_id: exerciseId } : {}),
      ...pagination,
    });
  },

  async getWritingSubmissionById(id: string): Promise<any> {
    return api.get<any>(`/practice/review-results/WRITING/${id}/submission`);
  },

  async getSubmissionComparison(id: string): Promise<any> {
    return api.get<any>(API_CONFIG.ENDPOINTS.PRACTICE.WRITING_SUBMISSION_COMPARISON(id));
  },

  async getWritingRecommendations(userId: string, limit = 4): Promise<any> {
    return api.get<any>(`${API_CONFIG.ENDPOINTS.PRACTICE.WRITING_RECOMMENDATIONS(userId)}?limit=${limit}`);
  },

  async getOrGeneratePracticeAudio(text: string): Promise<{ url: string; duration_seconds?: number }> {
    return api.post<{ url: string; duration_seconds?: number }>(
      API_CONFIG.ENDPOINTS.MEDIA.PRACTICE_AUDIO_GENERATE,
      { text }
    );
  },
};
