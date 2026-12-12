// Contract của lịch sử bài kiểm tra khóa học từ progress-service.
export interface CourseTestAttemptItem {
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
