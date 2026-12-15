// Zod Schemas định nghĩa cấu trúc dữ liệu cho dịch vụ đề thi TOEIC.

import { z } from 'zod'

export const ExamQuestionOptionSchema = z.object({
  key: z.string(),
  text: z.string(),
}).passthrough()

export const ExamPartQuestionSchema = z.object({
  question_number: z.number(),
  image_url: z.string().nullish().transform((v) => v ?? undefined),
  audio_url: z.string().nullish().transform((v) => v ?? undefined),
  question_text: z.string().nullish().transform((v) => v ?? undefined),
  options: z.array(ExamQuestionOptionSchema),
  correct_answer: z.string().nullish().transform((v) => v ?? undefined),
  explanation: z.string().nullish().transform((v) => v ?? undefined),
}).passthrough()

export const ExamPartSchema = z.object({
  part_number: z.number(),
  title: z.string(),
  question_count: z.number(),
  questions: z.array(ExamPartQuestionSchema),
}).passthrough()

export const BackendToeicExamSchema = z.object({
  _id: z.string(),
  title: z.string(),
  code: z.string().nullish().transform((v) => v ?? undefined),
  slug: z.string().nullish().transform((v) => v ?? ''),
  description: z.string().nullish().transform((v) => v ?? ''),
  exam_type: z.string().nullish().transform((v) => v ?? 'FULL_TEST'),
  duration_minutes: z.number().nullish().transform((v) => v ?? 120),
  total_questions: z.number().nullish().transform((v) => v ?? 200),
  audio_full_url: z.string().nullish().transform((v) => v ?? undefined),
  audio_url: z.string().nullish().transform((v) => v ?? undefined),
  is_published: z.boolean().nullish().transform((v) => v ?? true),
  is_system_placement: z.boolean().nullish().transform((v) => v ?? undefined),
  skills_enabled: z.string().nullish().transform((v) => v ?? undefined),
  placement_type: z.string().nullish().transform((v) => v ?? undefined),
  total_attempts: z.number().nullish().transform((v) => v ?? 0),
  total_participants: z.number().nullish().transform((v) => v ?? 0),
  avg_score: z.number().nullish().transform((v) => v ?? undefined),
  parts: z.array(ExamPartSchema).nullish().transform((v) => v ?? undefined),
  questions: z.array(z.record(z.string(), z.unknown())).nullish().transform((v) => v ?? undefined),
  is_being_edited: z.boolean().nullish().transform((v) => Boolean(v)),
  active_learner_count: z.number().nullish().transform((v) => v ?? 0),
  edit_lock: z.record(z.string(), z.unknown()).nullish().transform((v) => v ?? null),
}).passthrough()

export const BackendToeicExamListSchema = z.array(BackendToeicExamSchema)

export const ExamResultPartBreakdownItemSchema = z.object({
  correct: z.number().default(0),
  total: z.number().default(0),
  accuracy: z.number().default(0),
}).passthrough()

export const ExamResultSchema = z.object({
  attempt_id: z.string().nullish().transform((v) => v ?? undefined),
  submission_id: z.string().nullish().transform((v) => v ?? undefined),
  exam_id: z.string().nullish().transform((v) => v ?? undefined),
  total_score: z.number().nullish().transform((v) => v ?? undefined),
  total_scaled_score: z.number().nullish().transform((v) => v ?? undefined),
  listening_score: z.number().nullish().transform((v) => v ?? 0),
  listening_scaled_score: z.number().nullish().transform((v) => v ?? undefined),
  reading_score: z.number().nullish().transform((v) => v ?? 0),
  reading_scaled_score: z.number().nullish().transform((v) => v ?? undefined),
  speaking_raw_score: z.number().nullish().transform((v) => v ?? undefined),
  speaking_scaled_score: z.number().nullish().transform((v) => v ?? undefined),
  writing_raw_score: z.number().nullish().transform((v) => v ?? undefined),
  writing_scaled_score: z.number().nullish().transform((v) => v ?? undefined),
  sw_total_scaled_score: z.number().nullish().transform((v) => v ?? undefined),
  total_correct: z.number().nullish().transform((v) => v ?? 0),
  correct_questions: z.number().nullish().transform((v) => v ?? undefined),
  total_incorrect: z.number().nullish().transform((v) => v ?? 0),
  incorrect_questions: z.number().nullish().transform((v) => v ?? undefined),
  total_skipped: z.number().nullish().transform((v) => v ?? 0),
  skipped_questions: z.number().nullish().transform((v) => v ?? undefined),
  accuracy_percent: z.number().nullish().transform((v) => v ?? 0),
  part_breakdown: z.record(z.string(), ExamResultPartBreakdownItemSchema).nullish().transform((v) => v ?? {}),
  part_analysis: z.array(z.record(z.string(), z.unknown())).nullish().transform((v) => v ?? undefined),
  completed_at: z.string().nullish().transform((v) => v ?? new Date().toISOString()),
}).passthrough()

export type BackendToeicExam = z.infer<typeof BackendToeicExamSchema>
export type ExamResult = z.infer<typeof ExamResultSchema>

export const ToeicLearningProfileSchema = z.object({
  profile: z.object({
    user_id: z.string().nullish().transform((v) => v ?? undefined),
    total_tests_taken: z.number().nullish().transform((v) => v ?? 0),
    best_score: z.number().nullish().transform((v) => v ?? 0),
    best_listening_score: z.number().nullish().transform((v) => v ?? 0),
    best_reading_score: z.number().nullish().transform((v) => v ?? 0),
    latest_score: z.number().nullish().transform((v) => v ?? 0),
    latest_listening_score: z.number().nullish().transform((v) => v ?? undefined),
    latest_reading_score: z.number().nullish().transform((v) => v ?? undefined),
    avg_score: z.number().nullish().transform((v) => v ?? undefined),
    target_score: z.number().nullish().transform((v) => v ?? undefined),
  }).passthrough().nullish().transform((v) => v ?? null),
  part_statistics: z.array(z.record(z.string(), z.unknown())).nullish().transform((v) => v ?? undefined),
  recent_attempts: z.array(z.record(z.string(), z.unknown())).nullish().transform((v) => v ?? undefined),
}).passthrough()

export type ToeicLearningProfile = z.infer<typeof ToeicLearningProfileSchema>
