import type { SpeakingSubmissionResponse } from '../services/course.service'
import { tUi } from '@/i18n/ui.text'

type SubmissionStatus = { status?: string }
type TeacherSubmission = Pick<SpeakingSubmissionResponse, 'status' | 'grading_error' | 'teacher_handoff_reason'>

export const isCourseAiGrading = (submission?: SubmissionStatus) =>
  ['PENDING', 'PROCESSING', 'GRADING_FAILED', 'REVIEW_REQUIRED', 'WAITING_TEACHER'].includes(submission?.status || '')

export const isCourseTeacherGrading = (submission?: SubmissionStatus) =>
  submission?.status === 'TEACHER_GRADING'

export function courseTeacherGradingMessage(submission?: TeacherSubmission): string {
  if (submission?.status === 'TEACHER_GRADING') {
    return tUi('Giáo viên đang chấm bài nộp. Kết quả sẽ được cập nhật khi chấm xong.')
  }
  return tUi('Điểm AI được dùng để cập nhật tiến độ khóa học. Giáo viên có thể xem lại và điều chỉnh điểm sau.')
}
