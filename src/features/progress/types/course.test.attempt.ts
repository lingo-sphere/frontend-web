// Contract của lịch sử bài kiểm tra khóa học từ progress-service.
import type { ToeicEstimate } from '@/types/toeic.estimate'

export interface CourseTestAttemptItem {
  toeic_estimate?: ToeicEstimate | null
  teacher_review?: import('@/features/progress/types/teacher-review').TeacherReviewSummary | null
  attempt_id: string
  test_type: string
  course_id: string
  module_id?: string
  order_index?: number
  score: number
  correct_count: number
  total_questions: number
  is_passed: boolean
  passing_score?: number
  submitted_at: string
  skill_scores?: Record<string, number>
}
