import type { SpeakingSubmissionResponse } from '../services/course.service'
import { tUi } from '@/i18n/ui.text'

type SubmissionStatus = { status?: string; grading_error_code?: string }
type TeacherSubmission = Pick<SpeakingSubmissionResponse, 'status' | 'grading_error' | 'teacher_handoff_reason' | 'grading_error_code'>

const inputReviewRequired = (submission?: SubmissionStatus) =>
  submission?.grading_error_code === 'COURSE_INPUT_CONFLICT' &&
  ['REVIEW_REQUIRED', 'WAITING_TEACHER'].includes(submission.status || '')

export const isCourseAiGrading = (submission?: SubmissionStatus) =>
  !inputReviewRequired(submission) && ['PENDING', 'PROCESSING', 'GRADING_FAILED', 'REVIEW_REQUIRED', 'WAITING_TEACHER'].includes(submission?.status || '')

export const isCourseTeacherGrading = (submission?: SubmissionStatus) =>
  submission?.status === 'TEACHER_GRADING' || inputReviewRequired(submission)

export function courseTeacherGradingMessage(submission?: TeacherSubmission): string {
  if (inputReviewRequired(submission)) return submission?.grading_error || tUi('Bài nộp đã được giữ nguyên và đang chờ giáo viên kiểm tra dữ liệu chấm.')
  if (submission?.status === 'TEACHER_GRADING') {
    return tUi('Giáo viên đang chấm bài nộp. Kết quả sẽ được cập nhật khi chấm xong.')
  }
  return tUi('Điểm AI được dùng để cập nhật tiến độ khóa học. Giáo viên có thể xem lại và điều chỉnh điểm sau.')
}
